import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Reuse the approved residential setup through its confirmed distribution batch.
const original = fs.readFileSync(new URL('./joint-dubai-browser.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const stop = original.indexOf("  await demo();\n  await demoStep('模拟收益 / 本金支付');", original.indexOf("checkPage('34-rent-batch-confirmed'"));
const catchAt = original.lastIndexOf('} catch (error) {');
if (stop < 0 || catchAt < 0) throw new Error('Residential browser script layout changed');
const tail = fs.readFileSync(new URL('./joint-claim-browser-tail.txt', import.meta.url), 'utf8');
let script = original.slice(0, stop) + tail + original.slice(catchAt);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
script = script.replace(/^const ROOT = .*$/m, `const ROOT = ${JSON.stringify(root)};`)
  .replace('"joint-dubai-20261130"', '"joint-claim-residential-20261201"')
  .replace(/^const F02 = .*$/m, "const F02 = path.join(os.tmpdir(), 'rwa-claim-unused');")
  .replace("  await press('创建分配批次');", "  await field('本批支付安排', 'claim');\n  await press('创建分配批次');");
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-claim-browser-'));
const generated = path.join(work, 'run.mjs');
fs.writeFileSync(generated, script);
const result = spawnSync(process.execPath, [generated], { stdio: 'inherit', env: process.env, timeout: 240000 });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
