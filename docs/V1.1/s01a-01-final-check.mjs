// Test-only verification runner. Does not install, commit, push or modify application sources.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
const app = path.join(root, 'apps/issuer');
const require = createRequire(path.join(app, 'package.json'));
const evidence = path.join(root, 'docs/V1.1/evidence/S01-A-01-FINAL-20261202');
const dist = path.resolve(root, '../s01a-01-final-build-issuer-20261202');
fs.mkdirSync(evidence, { recursive: true });
const tests = fs.readdirSync(path.join(app, 'src')).filter(name => name.endsWith('.test.mjs')).map(name => `src/${name}`);
const commands = [
  ['issuer-tests', app, ['--test', ...tests]],
  ['issuer-gate', root, ['docs/V1.1/s01a-01-gate-check.mjs']],
  ['issuer-console', root, ['--test', 'docs/V1.1/joint-test-console.test.mjs']],
  ['issuer-typecheck', app, [require.resolve('typescript/bin/tsc'), '--noEmit']],
  ['issuer-build', app, [path.resolve(path.dirname(require.resolve('vite/package.json')), 'bin/vite.js'), 'build', '--outDir', dist]],
];
const results = [];
for (const [name, cwd, args] of commands) {
  const startedAt = new Date().toISOString();
  const result = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', windowsHide: true, timeout: 120000 });
  const output = (result.stdout || '') + (result.stderr || '') + (result.error ? String(result.error) : '');
  fs.writeFileSync(path.join(evidence, `${name}.txt`), output);
  const record = { name, cwd, executable: process.execPath, args, startedAt, endedAt: new Date().toISOString(), exitCode: result.status, signal: result.signal };
  results.push(record);
  console.log(JSON.stringify(record));
  console.log(output);
}
fs.writeFileSync(path.join(evidence, 'commands.json'), JSON.stringify(results, null, 2) + '\n');
process.exitCode = results.every(item => item.exitCode === 0) ? 0 : 1;
