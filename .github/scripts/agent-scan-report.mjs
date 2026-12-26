// Turns the JSON output of Snyk Agent Scan into a PR comment (agent-scan-comment.md).
// Every scanned entity (MCP server, skill) has a list of risk_indexes; an empty list means
// no risk. Risks with a score >= FAIL_SCORE fail the check, lower ones are reported as warnings.
import { readFileSync, writeFileSync } from 'node:fs';

const MARKER = '<!-- agent-scan -->';
const FAIL_SCORE = Number(process.env.AGENT_SCAN_FAIL_SCORE ?? 500);
const [, , inputFile = 'agent-scan.json', outputFile = 'agent-scan-comment.md'] = process.argv;

let report;
try {
  report = JSON.parse(readFileSync(inputFile, 'utf8'));
} catch {
  report = null;
}

const lines = [MARKER, '### Agent configuration security scan (Snyk Agent Scan)', ''];
let failed = false;

if (!report?.scan_path_responses) {
  failed = true;
  lines.push('❌ The scanner produced no report. Is the `SNYK_TOKEN` secret set? See the workflow log.');
} else {
  const rows = [];
  const findings = [];
  let serious = 0;
  for (const res of report.scan_path_responses) {
    const entities = [...(res.server_risks ?? []), ...(res.skill_risks ?? [])];
    const error = res.error?.is_failure ? res.error.message : null;
    let count = 0;
    for (const entity of entities) {
      for (const [risk, info] of Object.entries(entity.risk_indexes ?? {})) {
        count++;
        const score = Number(info.score ?? 0);
        const isSerious = score >= FAIL_SCORE;
        if (isSerious) serious++;
        const where = (info.locations ?? [])
          .map((l) => `${l.start?.path ?? ''}:${l.start?.line ?? ''}`)
          .join(', ');
        findings.push(`- ${isSerious ? '❌' : '⚠️'} **${risk}** (score ${score}) in \`${res.path}\` → **${entity.name}**`
          + `${where ? ` (${where})` : ''}: ${info.evidence ?? ''}`);
      }
    }
    if (error) failed = true;
    rows.push(`| \`${res.path}\` | ${entities.length} | ${count} | ${error ? `❌ ${error.split('\n')[0]}` : '✅'} |`);
  }
  if (serious) failed = true;
  lines.push(failed
    ? `❌ **${serious} serious risk(s) (score ≥ ${FAIL_SCORE}) or scan failures found.**`
    : `✅ **No serious risks** (score ≥ ${FAIL_SCORE}).${findings.length ? ` ${findings.length} lower risk(s) listed as warnings.` : ''}`, '');
  lines.push('| Scanned path | Scanned entities | Risks | Scan status |', '|---|---|---|---|', ...rows);
  if (findings.length) lines.push('', '**Findings**', ...findings);
  lines.push('', 'MCP servers were **not started** (no `--dangerously-run-mcp-servers`); configurations and skills were analysed as files.');
}

writeFileSync(outputFile, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
process.exit(failed ? 1 : 0);
