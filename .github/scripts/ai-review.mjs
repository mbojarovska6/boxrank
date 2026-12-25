// AI reviewer: a separate agent (Claude Code, different model than the implementer) reviews
// the pull request and approves it or requests changes. After MAX_FIX_ATTEMPTS rounds of
// requested changes it stops, adds the `needs-human` label and hands the PR to a human.

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gh, ghAll, linkedIssue, addLabel, REPO, REVIEWER_LOGIN } from './lib.mjs';

const prNumber = Number(process.env.PR_NUMBER);
const baseSha = process.env.BASE_SHA;
const model = process.env.REVIEW_MODEL;
const maxFixAttempts = Number(process.env.MAX_FIX_ATTEMPTS ?? 2);
const PR_DIR = 'pr';
const MAX_DIFF_CHARS = 150_000;

const pr = await gh(`/repos/${REPO}/pulls/${prNumber}`);
const issue = await linkedIssue(prNumber);
const reviews = await ghAll(`/repos/${REPO}/pulls/${prNumber}/reviews`);
const fixRequests = reviews.filter((r) => r.user.login === REVIEWER_LOGIN && r.state === 'CHANGES_REQUESTED').length;

// Everything the reviewer needs in one file inside the checked-out PR.
execFileSync('git', ['-C', PR_DIR, 'fetch', '--quiet', 'origin', baseSha]);
let diff = execFileSync('git', ['-C', PR_DIR, 'diff', `${baseSha}...HEAD`], { maxBuffer: 64 * 1024 * 1024 }).toString();
if (diff.length > MAX_DIFF_CHARS) diff = `${diff.slice(0, MAX_DIFF_CHARS)}\n… (diff truncated)`;

const issueText = issue
  ? `#${issue.number} ${issue.title}\nType: ${issue.type ?? 'none'}\nLabels: ${issue.labels.join(', ') || 'none'}\n\n${issue.body}`
  : 'No linked issue (the PR description has no "Closes #<n>").';

mkdirSync(`${PR_DIR}/.ai-review`, { recursive: true });
writeFileSync(`${PR_DIR}/.ai-review/input.md`, [
  '# Linked issue', issueText,
  '# Pull request', `${pr.title}\n\n${pr.body ?? ''}`,
  '# Diff', '```diff', diff, '```',
].join('\n\n'));

const prompt = `You are the code reviewer of the BoxRank repository. You did NOT write this pull request:
another agent did, and your job is to check its work before it can be merged.

1. Read AGENTS.md (project rules, conventions, protected files, issue workflow).
2. Read .ai-review/input.md: the linked issue (type, size label, text), the PR description and the diff.
3. Open any repository file you need to understand the change.

Check:
- Does the change do what the issue asks, and only that?
- Feature: are docs/specs/<nnn>-<name>/spec.md, plan.md and tasks.md present and followed?
  Bug/Task with size:large: does the PR description contain a plan and what was checked?
- Is the code correct (edge cases, error handling, user-facing messages in Slovenian)?
- Does new or changed behaviour have tests in backend/tests or frontend/tests?
- Does it follow the conventions in AGENTS.md and leave protected files alone?
  A departure from a rule in AGENTS.md (for example user-facing messages not in Slovenian)
  is always a problem that must be fixed, even if the issue asks for it or the PR explains
  it: only a human can decide an exception, so never approve such a change.
You cannot run commands; CI runs lint, build and tests separately.

Report only real problems that must be fixed before merging. Do not invent problems and
do not list style preferences. Write the review in English as a short markdown list:
"- path:line – problem – how to fix". If there is nothing to fix, write "No problems found."

The very last line of your answer must be exactly one of:
VERDICT: APPROVE
VERDICT: REQUEST_CHANGES`;

const run = spawnSync('claude', [
  '-p', prompt,
  '--model', model,
  '--allowedTools', 'Read,Grep,Glob',
  '--disallowedTools', 'Bash,Edit,Write,MultiEdit,NotebookEdit,WebFetch,WebSearch',
], { cwd: PR_DIR, encoding: 'utf8', timeout: 15 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 });

const output = (run.stdout ?? '').trim();
const match = output.match(/VERDICT:\s*(APPROVE|REQUEST_CHANGES)\s*$/);
if (run.status !== 0 || !match) {
  console.error(run.stderr);
  await gh(`/repos/${REPO}/pulls/${prNumber}/reviews`, {
    method: 'POST',
    body: { commit_id: pr.head.sha, event: 'COMMENT', body: '🤖 AI review could not finish. A human has to review this PR.' },
  });
  process.exit(1);
}

const verdict = match[1];
const findings = output.slice(0, match.index).trim();
const header = `🤖 **AI review** (${model}, separate from the implementing agent)`;

if (verdict === 'APPROVE') {
  await gh(`/repos/${REPO}/pulls/${prNumber}/reviews`, {
    method: 'POST',
    body: { commit_id: pr.head.sha, event: 'APPROVE', body: `${header}\n\n${findings}` },
  });
  console.log('Approved.');
} else if (fixRequests >= maxFixAttempts) {
  await addLabel(prNumber, 'needs-human');
  await gh(`/repos/${REPO}/pulls/${prNumber}/reviews`, {
    method: 'POST',
    body: {
      commit_id: pr.head.sha,
      event: 'COMMENT',
      body: `${header}\n\n${findings}\n\n**Correction limit reached** (${maxFixAttempts} fix attempts). ` +
        'Label `needs-human` added: the agent stops here and a human takes over.',
    },
  });
  console.log('Correction limit reached, handed over to a human.');
} else {
  await gh(`/repos/${REPO}/pulls/${prNumber}/reviews`, {
    method: 'POST',
    body: {
      commit_id: pr.head.sha,
      event: 'REQUEST_CHANGES',
      body: `${header}\n\n${findings}\n\nFix attempt ${fixRequests + 1} of ${maxFixAttempts}.`,
    },
  });
  console.log(`Changes requested (fix attempt ${fixRequests + 1} of ${maxFixAttempts}).`);
}
