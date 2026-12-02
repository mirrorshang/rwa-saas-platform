import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const base = process.env.JOINT_BASE || 'http://127.0.0.1:8765';
const out = new URL('./evidence/joint-smoke-20261130/', import.meta.url);
fs.mkdirSync(out, { recursive: true });
const port = 9476;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(os.tmpdir(), `rwa-joint-smoke-${Date.now()}`)}`,
  '--window-size=1440,1000', 'about:blank',
], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  let endpoint;
  for (let i = 0; i < 80 && !endpoint; i++) {
    try { endpoint = (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await sleep(250); }
  }
  if (!endpoint) throw new Error('Chrome CDP did not start');
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let seq = 0;
  const pending = new Map();
  const consoleErrors = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id); pending.delete(message.id);
      message.error ? reject(new Error(JSON.stringify(message.error))) : resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') consoleErrors.push(message.params.exceptionDetails.text);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') consoleErrors.push(message.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const evalJs = async expression => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send('Page.enable'); await send('Runtime.enable');
  const results = [];
  for (const [name, route] of [['console', '/test-console'], ['issuer', '/issuer'], ['v', '/v/harbor'], ['m', '/m']]) {
    await send('Page.navigate', { url: base + route });
    for (let i = 0; i < 40; i++) {
      if (await evalJs('document.body?.innerText?.length || 0') > 100) break;
      await sleep(200);
    }
    if (name === 'console') await evalJs("document.querySelector('#enable').click()");
    const state = await evalJs("({url:location.href,title:document.title,body:document.body.innerText.slice(0,700),width:document.documentElement.scrollWidth,viewport:innerWidth,enabled:localStorage.getItem('rwa-v11-joint-enabled')})");
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(new URL(`${name}.png`, out), Buffer.from(shot.data, 'base64'));
    results.push({ name, ...state, screenshot: `${name}.png` });
  }
  socket.close();
  const report = { at: new Date().toISOString(), base, viewport: 1440, results, consoleErrors };
  fs.writeFileSync(new URL('result.json', out), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report));
  if (consoleErrors.length || results.some(item => item.width > item.viewport || item.enabled !== '1')) process.exitCode = 1;
} finally { chrome.kill(); }
