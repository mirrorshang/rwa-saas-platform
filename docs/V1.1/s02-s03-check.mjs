import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

const issuerRoot = fileURLToPath(new URL('../../', import.meta.url));
const vmRoot = path.resolve(issuerRoot, '../s02-s03-vm');
const stage = process.argv[2] || 'S02';
if (!['S02', 'S03', 'JOINT'].includes(stage)) throw Error('Unknown verification stage');
const output = path.join(issuerRoot, `docs/V1.1/evidence/${stage}-20261202`);
fs.mkdirSync(output, { recursive: true });
function run(name, cwd, args) {
  return new Promise(resolve => {
    const startedAt = new Date().toISOString();
    const child = spawn(process.execPath, args, { cwd, windowsHide: true });
    let text = '';
    child.stdout.on('data', data => text += data);
    child.stderr.on('data', data => text += data);
    child.on('close', exitCode => {
      fs.writeFileSync(path.join(output, name + '.txt'), text);
      const result = { name, cwd, args, startedAt, endedAt: new Date().toISOString(), exitCode };
      console.log(JSON.stringify(result)); console.log(text.slice(-1200));
      resolve(result);
    });
  });
}
const results = await Promise.allSettled([['issuer', issuerRoot, 'issuer'], ['vm', vmRoot, 'investor-portal']].map(async ([name, root, app]) => {
  const cwd = path.join(root, 'apps', app);
  const require = createRequire(path.join(cwd, 'package.json'));
  const tests = fs.readdirSync(path.join(cwd, 'src')).filter(name => name.endsWith('.test.mjs')).map(name => 'src/' + name);
  const records = [];
  records.push(await run(name + '-tests', cwd, ['--test', ...tests]));
  records.push(await run(name + '-typecheck', cwd, [require.resolve('typescript/bin/tsc'), '--noEmit']));
  records.push(await run(name + '-build', cwd, [path.join(path.dirname(require.resolve('vite/package.json')), 'bin/vite.js'), 'build',
    '--base', name === 'issuer' ? '/issuer/' : '/investor/', '--outDir', path.resolve(root, '../s02-s03-build-' + name)]));
  return records;
}));
fs.writeFileSync(path.join(output, 'commands.json'), JSON.stringify(results, null, 2));
process.exitCode = results.every(result => result.status === 'fulfilled' && result.value.every(item => item.exitCode === 0)) ? 0 : 1;
