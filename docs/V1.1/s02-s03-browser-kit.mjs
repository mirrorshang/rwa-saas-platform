// Local evidence helper; no real external service or user profile.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const issuerRoot = fileURLToPath(new URL('../../', import.meta.url));
export const vmRoot = path.resolve(issuerRoot, '../s02-s03-vm');
export const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function openBrowser(output, options = {}) {
  fs.mkdirSync(output, { recursive: true });
  const issuer = path.resolve(issuerRoot, '../s02-s03-build-issuer'), investor = path.resolve(issuerRoot, '../s02-s03-build-vm');
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const host = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname.startsWith('/api/')) { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end('{"error":"service_unavailable"}'); }
    const root = /^\/(m|v|demo)(\/|$)/.test(pathname) || pathname.startsWith('/investor/') ? investor : issuer;
    let file = path.resolve(root, pathname.replace(/^\/(issuer|investor)\//, '').replace(/^\/+/, '') || 'index.html');
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => host.listen(0, '127.0.0.1', resolve));
  const base = options.base || `http://127.0.0.1:${host.address().port}`;
  const profile = path.resolve(issuerRoot, `../s02-s03-chrome-${Date.now()}`);
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run',
    '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore', windowsHide: true });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  const pending = new Map(), errors = [], requests = [], pages = [], steps = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const promise = pending.get(message.id); pending.delete(message.id);
      return message.error ? promise.reject(Error(JSON.stringify(message.error))) : promise.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args);
    if (message.method === 'Network.requestWillBeSent') requests.push(message.params.request.url);
    if (message.method === 'Fetch.requestPaused') {
      const { requestId, request } = message.params;
      const allowed = [base,...(options.allowedOrigins||[])].some(origin=>request.url.startsWith(origin+'/')) || /^(data|blob):/.test(request.url);
      void send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', allowed ? { requestId } : { requestId, errorReason: 'BlockedByClient' });
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(Error('CDP timeout ' + method)); }, 15000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const value = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (value.exceptionDetails) throw Error(value.exceptionDetails.exception?.description || JSON.stringify(value.exceptionDetails));
    return value.result.value;
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  // Never permit the fixture browser to reach production or unrelated external services.
  await send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
  const goto = async route => {
    const url = route.startsWith('http') ? route : base + route;
    await send('Page.navigate', { url });
    for (let i = 0; i < 100; i++) { await sleep(50); if (await evaluate(`location.href===${JSON.stringify(url)}&&document.readyState==='complete'&&!!document.body.innerText`)) break; }
    await sleep(100); steps.push({ action: 'goto', url });
  };
  const press = async text => {
    await evaluate(`(() => { const el=[...document.querySelectorAll('button,a')].find(x=>x.textContent.replace(/\\s+/g,'')===${JSON.stringify(text.replace(/\s+/g, ''))}&&!x.disabled);if(!el)throw Error('Missing enabled control '+${JSON.stringify(text)});el.click();})()`);
    await sleep(100); steps.push({ action: 'click', text, route: await evaluate('location.href') });
  };
  const capture = async name => {
    const snapshot = await evaluate(`({url:location.href,title:document.title,text:document.body.innerText,width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...document.querySelectorAll('button,a')].map(x=>({text:x.textContent.trim(),href:x.getAttribute('href'),disabled:x.disabled}))})`);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(shot.data, 'base64'));
    pages.push({ name, ...snapshot }); return snapshot;
  };
  const width = value => send('Emulation.setDeviceMetricsOverride', { width: value, height: 1000, deviceScaleFactor: 1, mobile: false });
  const close = async () => { try { await send('Browser.close'); } catch {} socket.close(); chrome.kill(); host.close(); };
  return { base, evaluate, send, goto, press, capture, width, close, pages, errors, requests, steps };
}
