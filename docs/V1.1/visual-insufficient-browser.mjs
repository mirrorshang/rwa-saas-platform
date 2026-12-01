import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.env.RWA_VISUAL_BASE || 'http://127.0.0.1:8766';
const output = new URL('./evidence/visual-insufficient-20261201/', import.meta.url);
fs.mkdirSync(output, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rwa-insufficient-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9448', `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
let nextId = 0;
const pending = new Map();
const errors = [];
async function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.text || 'browser evaluation failed');
  return result.result.value;
}
async function navigate(url) {
  await send('Page.navigate', { url: base + url });
  for (let i = 0; i < 50; i++) {
    const ready = await evaluate('document.readyState === "complete" && !!document.querySelector("#root")');
    if (ready) return;
    await sleep(100);
  }
  throw Error('page did not load: ' + JSON.stringify(await evaluate('({url:location.href,text:document.body?.innerText.slice(0,300),ready:document.readyState})')));
}
async function capture(name, expected) {
  for (let i = 0; i < 50; i++) {
    if ((await evaluate('document.body.innerText')).includes(expected)) break;
    await sleep(100);
  }
  const text = await evaluate('document.body.innerText');
  if (!text.includes(expected)) throw Error(`missing text: ${expected}; page=${text.slice(0, 800)}; storage=${JSON.stringify(await evaluate('({local:Object.keys(localStorage),session:Object.entries(sessionStorage)})'))}`);
  const width = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(new URL(name + '.png', output), Buffer.from(shot.data, 'base64'));
  return { page: name, expected, found: true, horizontalOverflow: Math.max(0, width) };
}

try {
  let endpoint;
  for (let i = 0; i < 80; i++) {
    try { endpoint = await (await fetch('http://127.0.0.1:9448/json/version')).json(); break; } catch { await sleep(100); }
  }
  if (!endpoint) throw Error('Chrome DevTools endpoint unavailable');
  const target = await (await fetch('http://127.0.0.1:9448/json/new?about:blank', { method: 'PUT' })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id); pending.delete(message.id);
      message.error ? reject(Error(JSON.stringify(message.error))) : resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown' || message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      errors.push(message.params.exceptionDetails?.text || JSON.stringify(message.params.args || []));
    }
  };
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  await send('Page.enable'); await send('Runtime.enable');
  await navigate('/v/harbor');
  const account = { id: '/v/harbor:alice@example.test', email: 'alice@example.test', createdAt: '2026-12-01T00:00:00Z',
    kyc: 'approved', mpc: 'ready', mpcOperationId: 'visual-only', ownVerified: false, defaultWallet: 'mpc', walletVersion: 0 };
  const order = { id: 'mock-visual-insufficient', requestId: 'visual-insufficient', accountId: account.id, channelPath: '/v/harbor', issuerId: 'harbor', offeringId: 'residence-01',
    units: 10, priceCents: 10000, amountCents: 100000, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T01:00:00Z', expiresAt: '2026-12-01T00:15:00Z',
    documents: [{ name: '认购协议', version: 'Mock v1.0' }], mockConfirmedAt: '2026-12-01T00:00:00Z', legalSignatureValid: false,
    payment: 'failed', paymentFailureReason: '余额不足', paymentWallet: 'visual-only', tokenReceiver: '0x1111111111111111111111111111111111111111', paymentReference: 'Mock-TX-visual-insufficient',
    allocation: 'pending', registration: 'pending', delivery: 'pending', exception: 'none', refund: 'none' };
  await evaluate(`localStorage.setItem(${JSON.stringify('rwa-mock-account:%2Fv%2Fharbor:alice%40example.test')}, ${JSON.stringify(JSON.stringify(account))}); sessionStorage.setItem(${JSON.stringify('rwa-mock-active:%2Fv%2Fharbor')}, 'alice@example.test'); sessionStorage.setItem(${JSON.stringify('rwa-dev01-draft:%2Fv%2Fharbor:harbor:residence-01:order-id:' + account.id)}, 'mock-visual-insufficient'); localStorage.setItem(${JSON.stringify('rwa-mock-order:mock-visual-insufficient')}, ${JSON.stringify(JSON.stringify(order))});`);
  await navigate('/v/harbor/investments/orders/mock-visual-insufficient');
  const detail = await capture('01-order-detail', '付款失败：余额不足');
  await navigate('/v/harbor/subscribe/residence-01/progress?demo=1');
  const progress = await capture('02-subscription-progress', '付款失败：余额不足');
  fs.writeFileSync(new URL('result.json', output), JSON.stringify({ kind: 'isolated synthetic UI fixture', account: account.id, order: order.id, pages: [detail, progress], consoleErrors: errors, notVerified: ['cross application payment sequence'] }, null, 2));
  const oldFailure = new URL('failure.txt', output);
  if (fs.existsSync(oldFailure)) fs.unlinkSync(oldFailure);
  if (errors.length || detail.horizontalOverflow || progress.horizontalOverflow) process.exitCode = 1;
} catch (error) {
  fs.writeFileSync(new URL('failure.txt', output), String(error));
  process.exitCode = 1;
} finally {
  socket?.close(); chrome.kill();
}
