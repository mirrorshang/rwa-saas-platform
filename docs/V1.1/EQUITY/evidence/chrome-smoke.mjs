import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const chromeExe = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = path.join('D:\\CodexDeps\\rwa-saas-v11-direct-equity', 'chrome-cdp-smoke');
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/, ''));
fs.mkdirSync(profile, { recursive: true });
const chrome = spawn(chromeExe, ['--headless=new', '--disable-gpu', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', '--remote-allow-origins=*',
  `--user-data-dir=${profile}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await pause(200);
  if (!fs.existsSync(portFile)) throw Error('Chrome DevTools port unavailable');
  const port = Number(fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0]);
  const tabs = await fetch(`http://127.0.0.1:${port}/json`).then(response => response.json());
  const tab = tabs.find(row => row.type === 'page');
  if (!tab) throw Error('Chrome page unavailable');
  socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    message.error ? request.reject(Error(message.error.message)) : request.resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:8767/issuer' });
  await pause(1500);
  const loginButtons = await evaluate('[...document.querySelectorAll("button")].map(b=>b.textContent.trim()).filter(Boolean)');
  if (!loginButtons.some(text => text.includes('体验演示企业'))) throw Error('演示登录入口未出现：' + loginButtons.join(', '));
  await evaluate('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("体验演示企业")).click()');
  await pause(1600);
  const body = await evaluate('document.body.innerText.slice(0,1200)');
  if (!body.includes('工作台首页')) throw Error('演示工作台未出现：' + body);
  for (const width of [1280, 1440, 1920]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await pause(250);
    const result = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(here, `issuer-dashboard-${width}.png`), Buffer.from(result.data, 'base64'));
  }
  console.log(JSON.stringify({ chrome: true, page: 'issuer dashboard', widths: [1280, 1440, 1920], body: body.slice(0, 400) }, null, 2));
} finally {
  socket?.close();
  chrome.kill();
}
