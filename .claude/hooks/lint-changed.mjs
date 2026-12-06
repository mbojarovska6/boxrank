// PostToolUse hook: runs ESLint (--fix) on a .ts/.tsx file the agent just edited.
// Exit code 2 sends the remaining lint errors back to the agent so it fixes them.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  let filePath;
  try {
    filePath = JSON.parse(input)?.tool_input?.file_path;
  } catch {
    process.exit(0);
  }
  if (!filePath || !/\.(ts|tsx)$/.test(filePath) || !existsSync(filePath)) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const rel = path.relative(root, path.resolve(filePath)).split(path.sep).join('/');
  const pkg = ['backend', 'frontend'].find((p) => rel.startsWith(`${p}/`));
  if (!pkg) process.exit(0);

  const fileInPkg = rel.slice(pkg.length + 1);
  const result = spawnSync('npx', ['--no-install', 'eslint', '--fix', fileInPkg], {
    cwd: path.join(root, pkg),
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    process.stderr.write(`ESLint found problems in ${rel}:\n${result.stdout}${result.stderr}`);
    process.exit(2);
  }
  process.exit(0);
});
