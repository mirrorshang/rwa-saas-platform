import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const evidence = path.join(here, 'evidence', 'S01-A-20261202');
const issuerEvidence = path.resolve(here, '../../../s01a-issuer/docs/V1.1/evidence');
const dualRoleDto = JSON.parse(fs.readFileSync(path.join(issuerEvidence, 'FINAL-FIX-SPV/published-spv-income-v1.1.json'), 'utf8'));
const profile = path.join(os.tmpdir(), `rwa-s01a-chrome-${process.pid}`);
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9465;
fs.mkdirSync(evidence, { recursive: true });
const chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
const results = { browser: 'Google Chrome headless 1440x1000', routes: [], checks: [], consoleErrors: [] };
try {
  let ready = false;
  for (let n = 0; n < 80; n++) {
    try { if ((await fetch(`http://127.0.0.1:${port}/json/version`)).ok) { ready = true; break; } } catch { /* starting */ }
    await sleep(150);
  }
  assert.ok(ready, 'Chrome debugging endpoint unavailable');
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const entry = pending.get(message.id); pending.delete(message.id);
      message.error ? entry.reject(new Error(JSON.stringify(message.error))) : entry.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') results.consoleErrors.push(message.params.exceptionDetails?.exception?.description || 'exception');
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') results.consoleErrors.push(message.params.args.map(item => item.value || item.description || '').join(' '));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => { const row = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (row.exceptionDetails) throw new Error(row.exceptionDetails.exception?.description || 'browser evaluation failed'); return row.result.value; };
  const waitFor = async expression => { for (let n = 0; n < 80; n++) { if (await evaluate(expression)) return; await sleep(100); } throw new Error(`Timed out: ${expression}; page=${await evaluate('document.body.innerText.slice(0, 800)')}`); };
  const navigate = async url => { results.routes.push(url); await send('Page.navigate', { url }); await waitFor('document.readyState === "complete" && !!document.querySelector("main")'); };
  const shot = async name => { const row = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(evidence, name), Buffer.from(row.data, 'base64')); };
  await send('Page.enable'); await send('Runtime.enable');

  await navigate('http://127.0.0.1:5277/v/galaxy-assets/disclosures/galaxy-assets--OFF-3001/0');
  await waitFor('document.body.innerText.includes("文件暂不可查看")');
  assert.equal(await evaluate('document.body.innerText.includes("DEMO_Rental_Revenue_Participation_Agreement.pdf")'), false);
  assert.equal(await evaluate('[...document.querySelectorAll("a")].filter(item => item.hasAttribute("download") || item.href.startsWith("data:text/plain")).length'), 0);
  await evaluate('[...document.querySelectorAll("button")].find(item => item.textContent.includes("核验文件访问")).click()');
  await waitFor('document.querySelector("[role=alert]")?.textContent.includes("文件暂不可查看")');
  assert.equal(await evaluate('document.querySelectorAll("a[download]").length'), 0);
  results.checks.push('published file: missing service shows unavailable and no download');
  await shot('01-published-file-unavailable.png');

  await navigate('http://127.0.0.1:5277/v/harbor/disclosures/residence-01/0');
  assert.equal(await evaluate('document.body.innerText.includes("文件暂不可查看")'), true);
  assert.equal(await evaluate('document.querySelector("h1")?.textContent'), '文件原件尚未提供');
  assert.equal(await evaluate('[...document.querySelectorAll("button")].some(item => item.textContent.includes("核验文件访问"))'), false);
  assert.equal(await evaluate('document.querySelectorAll("a[download]").length'), 0);
  results.checks.push('legacy example: no publication source, no file access action');
  await shot('02-unpublished-example-unavailable.png');

  await navigate('http://127.0.0.1:5278/v/galaxy-assets/opportunities');
  await waitFor('document.body.innerText.includes("第 3 条") && document.body.innerText.includes("第 4 条")');
  assert.equal(await evaluate('document.body.innerText.includes("朝阳住宅租金收益参与权首期")'), true);
  const dtoCheck = await evaluate(`(async () => {
    const { loadPublishedDisclosures } = await import('/src/publishedDisclosure.ts');
    const list = await (await fetch('/src/generated/published-offerings.json')).json();
    const plain = structuredClone(list.find(item => item.spv === null));
    const dual = ${JSON.stringify(dualRoleDto)};
    const images = { residence: '', debt: '' };
    const check = item => { try { loadPublishedDisclosures([item], images); return 'ACCEPTED'; } catch (error) { return String(error.message); } };
    const valid = [check(plain), check(dual)];
    plain.right.legalIssuer = '未知主体';
    dual.right.responsibleParty = '未知主体';
    return { valid, invalid: [check(plain), check(dual)] };
  })()`);
  assert.deepEqual(dtoCheck.valid, ['ACCEPTED', 'ACCEPTED']);
  assert.match(dtoCheck.invalid[0], /权益法律发行主体/);
  assert.match(dtoCheck.invalid[1], /权益责任主体/);
  results.checks.push({ dtoBrowser: dtoCheck });
  await shot('03-dto-browser-route.png');
  assert.deepEqual(results.consoleErrors, []);
  fs.writeFileSync(path.join(evidence, 'browser-result.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify({ result: 'PASS', ...results }));
} catch (error) {
  results.error = String(error?.stack || error);
  fs.writeFileSync(path.join(evidence, 'browser-result.json'), JSON.stringify(results, null, 2));
  console.error(results.error);
  process.exitCode = 1;
} finally {
  socket?.close();
  chrome.kill();
}
