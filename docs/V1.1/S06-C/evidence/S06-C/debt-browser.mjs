import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sourceRoot = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/s06c-unified-distribution-safety/docs/V1.1';
const original = fs.readFileSync(path.join(sourceRoot, 'joint-dubai-browser.mjs'), 'utf8').replace(/\r\n/g, '\n');
const helpersEnd = original.indexOf('\ntry {\n  await setWidth(1440, 1000);');
const debtStart = original.indexOf('  SHOTS = F02;');
const debtEnd = original.indexOf("  await demo(); await demoStep('模拟收益 / 本金支付');", original.indexOf('const interestBatch ='));
if (helpersEnd < 0 || debtStart < 0 || debtEnd < 0) throw new Error('Debt browser script layout changed');
const tail = fs.readFileSync(path.join(sourceRoot, 'joint-debt-claim-browser-tail.txt'), 'utf8');
let script = original.slice(0, helpersEnd) + '\ntry {\n  await setWidth(1440, 1000);\n'
  + original.slice(debtStart, debtEnd) + tail
  + `} catch (error) {
  note({ error: String(error), pageText: await evaluate('document.body.innerText.slice(-1600)').catch(() => '') });
  await shot('failure', true).catch(() => {});
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(SHOTS, 'run-log.json'), JSON.stringify({ log, pages }, null, 2));
  socket.close();
  chrome.kill();
}
`;
const root = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/s06c-unified-distribution-safety';
script = script.replace(/^const ROOT = .*$/m, `const ROOT = ${JSON.stringify(root)};`)
  .replace(/^const F01 = .*$/m, `const F01 = ${JSON.stringify(path.join(root, 'docs/V1.1/S06-C/evidence/S06-C/debt-browser'))};`)
  .replace(/^const F02 = .*$/m, `const F02 = ${JSON.stringify(path.join(root, 'docs/V1.1/S06-C/evidence/S06-C/debt-browser'))};`)
  .replace('"joint-debt-20261130"', '"joint-debt-claim-20261201"')
  .replace("  await click('.drawer .create-form button');\n  const interestBatch", "  await field('本批支付安排', 'claim');\n  await click('.drawer .create-form button');\n  const interestBatch");
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-debt-claim-'));
const generated = path.join(work, 'run.mjs');
fs.writeFileSync(generated, script);
const result = spawnSync(process.execPath, [generated], { stdio: 'inherit', env: process.env, timeout: 240000 });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
