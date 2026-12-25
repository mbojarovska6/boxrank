// merge-gate: the required status check that decides whether a PR may be merged.
//
// Auto-merge is allowed only when ALL of these hold:
//   - the linked issue has type Bug or Task and the label size:small
//   - the PR has no `needs-human` label
//   - the PR changes no sensitive files (pipeline, agent settings, secrets, database, deps)
//   - the AI reviewer approved the latest commit (it found nothing to fix)
// Every other PR (size:large, Feature, needs-human, sensitive files, no linked issue)
// needs a human approval of the latest commit. A human approval always passes the gate.

import { appendFileSync } from 'node:fs';
import { gh, ghAll, graphql, linkedIssue, REPO, REVIEWER_LOGIN } from './lib.mjs';

const SENSITIVE = [
  /^\.github\//,                          // CI/CD pipeline, Pullfrog workflow, these scripts
  /^\.claude\//, /^\.mcp\.json$/,         // agent settings
  /^AGENTS\.md$/, /^CLAUDE\.md$/,         // agent instructions
  /^backend\/prisma\/(schema\.prisma|seed\.ts|migrations\/)/,
  /(^|\/)\.env(\.|$)/,
  /(^|\/)Dockerfile[^/]*$/, /^docker-compose[^/]*\.ya?ml$/,
  /(^|\/)package(-lock)?\.json$/,
  /^frontend\/public\/_redirects$/,
];
const AUTO_TYPES = ['Bug', 'Task'];
const MARKER = '<!-- merge-gate -->';

const prNumber = Number(process.env.PR_NUMBER);
const pr = await gh(`/repos/${REPO}/pulls/${prNumber}`);
const head = pr.head.sha;
const issue = await linkedIssue(prNumber);
const files = (await ghAll(`/repos/${REPO}/pulls/${prNumber}/files`)).map((f) => f.filename);
const reviews = await ghAll(`/repos/${REPO}/pulls/${prNumber}/reviews`);

// Latest decisive review (approve / request changes) of every reviewer.
const latest = new Map();
for (const r of reviews) {
  if (r.state === 'APPROVED' || r.state === 'CHANGES_REQUESTED' || r.state === 'DISMISSED') latest.set(r.user.login, r);
}
const approvedHead = (r) => r?.state === 'APPROVED' && r.commit_id === head;

const aiApproved = approvedHead(latest.get(REVIEWER_LOGIN));
const humanApprovers = [...latest.values()]
  .filter((r) => r.user.type === 'User' && r.user.login !== pr.user.login && approvedHead(r))
  .map((r) => r.user.login);

const type = issue?.type ?? null;
const size = issue?.labels.find((l) => l.startsWith('size:')) ?? null;
const needsHuman = pr.labels.some((l) => l.name === 'needs-human');
const sensitive = files.filter((f) => SENSITIVE.some((re) => re.test(f)));

const reasons = [];
if (!issue) reasons.push('no linked issue (`Closes #<n>`)');
if (issue && !AUTO_TYPES.includes(type)) reasons.push(`issue type is ${type ?? 'not set'}`);
if (issue && size !== 'size:small') reasons.push(`size is ${size ?? 'not set'}`);
if (needsHuman) reasons.push('PR has the `needs-human` label');
if (sensitive.length) reasons.push(`sensitive files changed: ${sensitive.map((f) => `\`${f}\``).join(', ')}`);
const autoAllowed = reasons.length === 0;

let pass;
let verdict;
if (humanApprovers.length) {
  pass = true;
  verdict = `✅ Approved by a human (${humanApprovers.join(', ')}) on the latest commit.`;
} else if (autoAllowed && aiApproved) {
  pass = true;
  verdict = '✅ Auto-merge allowed: small Bug/Task, no sensitive files, AI reviewer approved the latest commit.';
} else if (autoAllowed) {
  pass = false;
  verdict = '⏳ Auto-merge allowed once the AI reviewer approves the latest commit (no problems found).';
} else {
  pass = false;
  verdict = `🧑 Human approval of the latest commit required: ${reasons.join('; ')}.`;
}

const summary = [
  MARKER,
  '### merge-gate',
  verdict,
  '',
  '| Check | Value |',
  '|---|---|',
  `| Linked issue | ${issue ? `#${issue.number}` : '–'} |`,
  `| Issue type / size | ${type ?? '–'} / ${size ?? '–'} |`,
  `| \`needs-human\` label | ${needsHuman ? 'yes' : 'no'} |`,
  `| Sensitive files | ${sensitive.length ? sensitive.join('<br>') : 'none'} |`,
  `| AI reviewer approved latest commit | ${aiApproved ? 'yes' : 'no'} |`,
  `| Human approval on latest commit | ${humanApprovers.join(', ') || 'no'} |`,
].join('\n');

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
console.log(summary);

// Keep one up-to-date gate comment on the PR.
const comments = await ghAll(`/repos/${REPO}/issues/${prNumber}/comments`);
const own = comments.find((c) => c.user.login === REVIEWER_LOGIN && c.body.startsWith(MARKER));
if (own) {
  await gh(`/repos/${REPO}/issues/comments/${own.id}`, { method: 'PATCH', body: { body: summary } });
} else {
  await gh(`/repos/${REPO}/issues/${prNumber}/comments`, { method: 'POST', body: { body: summary } });
}

// When the gate passes, turn on auto-merge: GitHub merges (or queues) the PR as soon as
// all required checks are green. A human can still turn it off or merge by hand at any time.
// AUTOMERGE_TOKEN (a personal token) makes the merge count as a normal push, so the deploy
// job of ci-cd.yml runs afterwards; merges done with GITHUB_TOKEN do not start workflows.
const mergeToken = process.env.AUTOMERGE_TOKEN || process.env.GH_TOKEN;
if (pass && !pr.auto_merge && !pr.draft) {
  try {
    await graphql(
      'mutation($id: ID!) { enablePullRequestAutoMerge(input: { pullRequestId: $id, mergeMethod: SQUASH }) { clientMutationId } }',
      { id: pr.node_id },
      mergeToken,
    );
    console.log('Auto-merge enabled.');
  } catch (e) {
    // GitHub refuses auto-merge when nothing is pending any more ("clean"/"unstable" status):
    // then merge now. The branch rules (required checks, approvals) are still enforced.
    if (/clean status|unstable status/i.test(e.message)) {
      try {
        await gh(`/repos/${REPO}/pulls/${prNumber}/merge`, {
          method: 'PUT',
          body: { merge_method: 'squash', sha: head },
          token: mergeToken,
        });
        console.log('All checks already passed: pull request merged.');
      } catch (err) {
        console.log(`Could not merge: ${err.message}`);
      }
    } else {
      console.log(`Could not enable auto-merge: ${e.message}`);
    }
  }
}

if (!pass) process.exit(1);
