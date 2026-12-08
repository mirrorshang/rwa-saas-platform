import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const BASE = process.env.S05_BASE || 'http://127.0.0.1:5265';
const ROOT = process.env.S05_ROOT || 'C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS';
const OUT = path.join(ROOT, 'evidence', 'S05-VM');
const PROFILE = path.join(os.tmpdir(), 's05-vm-audit-profile-20261203');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--remote-debugging-port=9465', `--user-data-dir=${PROFILE}`,
  '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
async function endpoint() {
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch('http://127.0.0.1:9465/json/version'); if (r.ok) return (await r.json()).webSocketDebuggerUrl; } catch {}
    await sleep(100);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}
const browserWs = await endpoint();
const targetInfo = await (await fetch('http://127.0.0.1:9465/json/new?about:blank', { method: 'PUT' })).json();
const socket = new WebSocket(targetInfo.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let seq = 0;
const pending = new Map();
const consoleErrors = [];
const networkErrors = [];
socket.onmessage = event => {
  const m = JSON.parse(event.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); }
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
  if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails?.exception?.description ?? 'exception');
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) networkErrors.push({requestId:m.params.requestId,error:m.params.errorText});
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) networkErrors.push({url:m.params.response.url,status:m.params.response.status});
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'evaluate failed'); return r.result?.value; };
async function goto(url) {
  await send('Page.navigate', { url });
  for (let i = 0; i < 120; i += 1) { try { if (await evaluate('document.readyState') === 'complete') break; } catch {} await sleep(75); }
  await sleep(250);
}
async function setViewport(width, height = 900) { await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); }
async function screenshot(name, full = true) {
  let params = { format: 'png' };
  if (full) { const m = await send('Page.getLayoutMetrics'); const s = m.cssContentSize ?? m.contentSize; params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(s.width), height: Math.ceil(s.height), scale: 1 } }; }
  const r = await send('Page.captureScreenshot', params); const file = path.join(OUT, `${name}.png`); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); return file;
}
async function pageRecord(name, route, viewport = 1440) {
  await setViewport(viewport, viewport === 1920 ? 1080 : viewport === 1280 ? 800 : 900); await goto(BASE + route);
  const record = await evaluate(`(() => ({
    route: location.pathname + location.search, title: document.title,
    text: (document.body.innerText || '').slice(0, 2000),
    links: [...document.querySelectorAll('a')].map(a => ({text:(a.innerText||'').trim(),href:a.getAttribute('href')})).filter(x=>x.href),
    controls: [...document.querySelectorAll('button,input,select,textarea')].map(e=>({tag:e.tagName.toLowerCase(),type:e.type||'',id:e.id||'',text:(e.innerText||'').trim(),disabled:!!e.disabled,placeholder:e.placeholder||''})),
    overflow: document.documentElement.scrollWidth - innerWidth,
    mockMarkers: ['Mock','DEV-01','DEMO ONLY','requestId','test-console'].filter(x => (document.body.innerText||'').includes(x))
  }))()`);
  const file = await screenshot(name, true); return { name, viewport, screenshot: file, consoleErrors: consoleErrors.splice(0), networkErrors: networkErrors.splice(0), ...record };
}
async function clickText(text) { return evaluate(`(() => { const e=[...document.querySelectorAll('button,a')].find(x=>(x.innerText||'').trim()===${JSON.stringify(text)}); if(!e)return false; e.click(); return true; })()`); }
async function setInput(id, value) { return evaluate(`(() => { const e=document.getElementById(${JSON.stringify(id)}); if(!e)return false; const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`); }
async function clickSelector(selector) { return evaluate(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e)return false; e.click(); return true; })()`); }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
const pages = [];
try {
  const routes = [
    ['/m','m-home'], ['/m/opportunities','m-opportunities'], ['/m/opportunities/residence-01','m-residence-detail'], ['/m/opportunities/debt-01','m-debt-detail'], ['/m/issuers/harbor','m-harbor-company'], ['/m/issuers/cedar','m-cedar-company'],
    ['/m/account','m-account'], ['/m/account/profile','m-profile'], ['/m/account/kyc','m-kyc'], ['/m/account/wallets','m-wallets'], ['/m/account/security','m-security'], ['/m/account/tickets','m-tickets'], ['/m/investments','m-investments'], ['/m/messages','m-messages'], ['/m/disclosures','m-disclosures'], ['/m/support','m-support'], ['/m/terms','m-terms'], ['/m/privacy','m-privacy'],
    ['/v/harbor','v-harbor-home'], ['/v/harbor/opportunities','v-harbor-opportunities'], ['/v/harbor/opportunities/residence-01','v-residence-detail'], ['/v/harbor/opportunities/office-01','v-office-detail'], ['/v/harbor/opportunities/shop-01','v-shop-detail'], ['/v/harbor/opportunities/industrial-01','v-industrial-detail'], ['/v/harbor/issuers/harbor','v-harbor-company'],
    ['/v/cedar','v-cedar-home'], ['/v/cedar/opportunities','v-cedar-opportunities'], ['/v/cedar/opportunities/debt-01','v-debt-detail'], ['/v/cedar/opportunities/private-01','v-private-detail'], ['/v/cedar/issuers/cedar','v-cedar-company'],
    ['/v/harbor/account','v-account'], ['/v/harbor/account/profile','v-profile'], ['/v/harbor/account/kyc','v-kyc'], ['/v/harbor/account/wallets','v-wallets'], ['/v/harbor/account/security','v-security'], ['/v/harbor/account/tickets','v-tickets'], ['/v/harbor/investments','v-investments'], ['/v/harbor/messages','v-messages'], ['/v/harbor/disclosures','v-disclosures'], ['/v/harbor/support','v-support'], ['/v/harbor/terms','v-terms'], ['/v/harbor/privacy','v-privacy'],
    ['/m/subscribe/residence-01/quote','m-residence-quote'], ['/m/subscribe/residence-01/documents','m-residence-documents'], ['/m/subscribe/residence-01/payment','m-residence-payment'], ['/m/subscribe/residence-01/progress','m-residence-progress'],
    ['/v/harbor/subscribe/residence-01/quote','v-residence-quote'], ['/v/cedar/subscribe/debt-01/quote','v-debt-quote'],
  ];
  for (const [route, name] of routes) pages.push(await pageRecord(name, route));
  const visualRoutes = [
    ['/m','m-home'], ['/m/opportunities','m-opportunities'], ['/m/opportunities/residence-01','m-residence-detail'], ['/m/opportunities/debt-01','m-debt-detail'],
    ['/v/harbor','v-harbor-home'], ['/v/harbor/opportunities','v-harbor-opportunities'], ['/v/harbor/opportunities/residence-01','v-residence-detail'],
    ['/v/cedar','v-cedar-home'], ['/v/cedar/opportunities','v-cedar-opportunities'], ['/v/cedar/opportunities/debt-01','v-debt-detail']
  ];
  for (const [route, name] of visualRoutes) for (const [width,height] of [[1280,800],[1440,900],[1920,1080]]) {
    const record = await pageRecord(`${name}-${width}`, route, width);
    record.viewportHeight = height;
    pages.push(record);
  }
  for(const [route,name] of [['/m/opportunities','m'],['/v/harbor/opportunities','v']]){
    await setViewport(1440,900);await goto(BASE+route);
    const searched=await evaluate(`(() => {const e=document.querySelector('.search-field input');if(!e)return false;const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(e,'S05-NO-MATCH');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
    await sleep(250);
    pages.push({name:name+'-search-empty',route:await evaluate('location.pathname+location.search'),searched,empty:await evaluate(`document.body.innerText.includes('没有符合条件的投资机会')`),screenshot:await screenshot(name+'-search-empty'),consoleErrors:consoleErrors.splice(0),overflow:await evaluate('document.documentElement.scrollWidth-innerWidth')});
    const cleared=await clickText('清空筛选');await sleep(250);
    pages.push({name:name+'-search-reset',route:await evaluate('location.pathname+location.search'),cleared,cards:await evaluate(`document.querySelectorAll('.offering-card').length`),screenshot:await screenshot(name+'-search-reset'),consoleErrors:consoleErrors.splice(0),overflow:await evaluate('document.documentElement.scrollWidth-innerWidth')});
  }

  await setViewport(1440, 900); await goto(BASE + '/m/subscribe/residence-01/quote');
  const invalidInput = await setInput('quantity', '0'); await sleep(100);
  const invalid = await evaluate(`({invalidInput:${invalidInput ? 'true' : 'false'}, error: document.body.innerText.includes('������������ Token ����'), nextDisabled: [...document.querySelectorAll('a,button')].some(e=>(e.innerText||'').includes('��һ��')&&e.tagName==='BUTTON'&&e.disabled)})`);
  pages.push({name:'m-quote-invalid-quantity', route:'/m/subscribe/residence-01/quote', screenshot:await screenshot('m-quote-invalid-quantity'), consoleErrors:consoleErrors.splice(0), interaction:invalid});
  await setInput('quantity', '10'); await sleep(100);
  const valid = await evaluate(`({total: document.querySelector('.calculation strong:last-child')?.innerText||null, nextHref:[...document.querySelectorAll('a')].find(e=>(e.innerText||'').includes('��һ��'))?.getAttribute('href')||null})`);
  pages.push({name:'m-quote-valid-quantity',route:'/m/subscribe/residence-01/quote',screenshot:await screenshot('m-quote-valid-quantity'),consoleErrors:consoleErrors.splice(0),interaction:valid});
  await goto(BASE + '/m/subscribe/residence-01/documents'); await clickSelector('input[type="checkbox"]'); await sleep(100);
  pages.push({name:'m-documents-acknowledged',route:'/m/subscribe/residence-01/documents',screenshot:await screenshot('m-documents-acknowledged'),consoleErrors:consoleErrors.splice(0),interaction:await evaluate(`({checked:!!document.querySelector('input[type="checkbox"]:checked'),next:[...document.querySelectorAll('a')].find(e=>(e.innerText||'').includes('��һ��'))?.getAttribute('href')||null})`)});
  await goto(BASE + '/m/subscribe/residence-01/payment');
  pages.push({name:'m-payment-disabled',route:'/m/subscribe/residence-01/payment',screenshot:await screenshot('m-payment-disabled'),consoleErrors:consoleErrors.splice(0),interaction:await evaluate(`({disabled:[...document.querySelectorAll('button')].filter(e=>e.disabled).map(e=>e.innerText.trim()),hasOP:document.body.innerText.includes('OP Mainnet'),hasUSDT:document.body.innerText.includes('USDT')})`)});
  await goto(BASE + '/m/subscribe/residence-01/progress');
  pages.push({name:'m-progress-mock',route:'/m/subscribe/residence-01/progress',screenshot:await screenshot('m-progress-mock'),consoleErrors:consoleErrors.splice(0),interaction:await evaluate(`({hasPayment:document.body.innerText.includes('����۲�'),hasRegistration:document.body.innerText.includes('�����Ǽ�'),hasToken:document.body.innerText.includes('Token ����')})`)});
  const summary = { generatedAt: new Date().toISOString(), base: BASE, chrome: 'Google Chrome headless=new via CDP; Playwright package unavailable in baseline', pages, counts: { pages: pages.length, consoleErrors: pages.filter(p => p.consoleErrors?.length).length, overflow: pages.filter(p => (p.overflow ?? 0) > 1).length, mockMarkers: pages.filter(p => p.mockMarkers?.length).length } };
  fs.writeFileSync(path.join(OUT,'browser-run.json'), JSON.stringify(summary,null,2));
  console.log(JSON.stringify(summary.counts));
} catch (error) {
  fs.writeFileSync(path.join(OUT,'browser-run.json'), JSON.stringify({pages,error:String(error?.stack??error)},null,2));
  console.error(error); process.exitCode=1;
} finally { try { socket.close(); } catch {} chrome.kill(); }
