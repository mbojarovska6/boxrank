// Turns the JSON output of Snyk Agent Scan into a PR comment (agent-scan-comment.md)
// and exits with 1 when a risk or a scan failure is found.
import { readFileSync, writeFileSync } from 'node:fs';

const MARKER = '<!-- agent-scan -->';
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
  for (const res of report.scan_path_responses) {
    const risks = [...(res.server_risks ?? []), ...(res.skill_risks ?? [])];
    const error = res.error?.is_failure ? res.error.message : null;
    if (risks.length || error) failed = true;
    rows.push(`| \`${res.path}\` | ${risks.length} | ${error ? `❌ ${error.split('\n')[0]}` : '✅'} |`);
    for (const r of risks) {
      const name = r.risk_name ?? r.name ?? r.risk ?? r.code ?? 'risk';
      const where = r.entity_name ?? r.skill_name ?? r.server_name ?? r.entity ?? '';
      const detail = r.description ?? r.message ?? r.explanation ?? '';
      const score = r.score ?? r.severity ?? '';
      findings.push(`- **${name}** ${score !== '' ? `(${score})` : ''} in \`${res.path}\`${where ? ` → ${where}` : ''}${detail ? `: ${detail}` : ''}`);
      findings.push(`  <details><summary>details</summary>\n\n  \`\`\`json\n  ${JSON.stringify(r).slice(0, 1500)}\n  \`\`\`\n  </details>`);
    }
  }
  lines.push(failed ? '❌ **Risks or scan failures found.**' : '✅ **No risks found.**', '');
  lines.push('| Scanned path | Risks | Scan status |', '|---|---|---|', ...rows);
  if (findings.length) lines.push('', '**Findings**', ...findings);
  lines.push('', 'MCP servers were **not started** (no `--dangerously-run-mcp-servers`); configurations and skills were analysed as files.');
}

writeFileSync(outputFile, `${lines.join('\n')}\n`);
console.log(lines.join('\n'));
process.exit(failed ? 1 : 0);
