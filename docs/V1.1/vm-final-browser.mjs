import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/v11-vm';
const SHOTS = path.join(ROOT, "docs", "V1.1", "evidence", process.env.EVIDENCE_DIR || "vm-final");
const PROFILE = path.join(os.tmpdir(), 'vm-final-profile-v11');
const BASE = process.env.VM_BASE || 'http://127.0.0.1:5194';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(SHOTS, { recursive: true });

const log = [];
const pages = [];
const note = (entry) => { log.push(entry); console.log(JSON.stringify(entry)); };
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--remote-debugging-port=9457', `--user-data-dir=${PROFILE}`, '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });

async function endpoint() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:9457/json/version');
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch { }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

await endpoint();
const target = await (await fetch('http://127.0.0.1:9457/json/new?about:blank', { method: 'PUT' })).json();

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });

let sequence = 0;
const pending = new Map();
let consoleErrors = [];
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error))); else resolve(message.result);
    return;
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    consoleErrors.push(message.params.args.map(arg => arg.value ?? arg.description ?? '').join(' '));
  }
  if (message.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(message.params.exceptionDetails?.exception?.description ?? 'exception');
  }
};

const send = (method, params = {}) => new Promise((resolve, reject) => {
  sequence += 1;
  pending.set(sequence, { resolve, reject });
  socket.send(JSON.stringify({ id: sequence, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? 'evaluate failed');
  return result.result.value;
}

async function goto(url) {
  await send('Page.navigate', { url });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const ready = await evaluate('document.readyState');
    if (ready === 'complete') break;
    await sleep(100);
  }
  await sleep(350);
}

async function waitFor(selector, timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return;
    await sleep(100);
  }
  throw new Error('Missing element ' + selector);
}

async function text(selector) {
  return evaluate(`(document.querySelector(${JSON.stringify(selector)})?.innerText ?? null)`);
}

async function click(selector) {
  await waitFor(selector);
  await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}); el.scrollIntoView({block:'center'}); el.click(); return true; })()`);
  await sleep(250);
}

async function clickText(label) {
  const found = await evaluate(`(() => {
    const el = Array.from(document.querySelectorAll('button, a')).find(item => item.innerText.trim() === ${JSON.stringify(label)});
    if (!el) return false;
    el.scrollIntoView({block:'center'});
    el.click();
    return true;
  })()`);
  if (!found) throw new Error('Missing element with text ' + label);
  await sleep(250);
}

async function setOrderScenario(orderId, scenario) {
  const found = await evaluate(`(() => {
    const selects = Array.from(document.querySelectorAll('select'));
    const orderSelect = selects.find(item => Array.from(item.options).some(option => option.value === ${JSON.stringify(orderId)}));
    const scenarioSelect = selects.find(item => Array.from(item.options).some(option => option.value === ${JSON.stringify(scenario)}));
    if (!orderSelect || !scenarioSelect) return false;
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    set.call(orderSelect, ${JSON.stringify(orderId)});
    orderSelect.dispatchEvent(new Event('change', { bubbles: true }));
    set.call(scenarioSelect, ${JSON.stringify(scenario)});
    scenarioSelect.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  if (!found) throw new Error('Missing order mock controls');
  await sleep(300);
  await clickText('应用订单 Mock 结果');
  await sleep(300);
}

async function setSelect(selector, value) {
  await waitFor(selector);
  await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return el.value;
  })()`);
  await sleep(180);
}

async function setInput(selector, value) {
  await waitFor(selector);
  await evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return el.value;
  })()`);
  await sleep(180);
}

async function shot(name, fullPage = false) {
  let params = { format: 'png' };
  if (fullPage) {
    const metrics = await send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize ?? metrics.contentSize;
    params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 } };
  }
  const result = await send('Page.captureScreenshot', params);
  const file = path.join(SHOTS, name + '.png');
  fs.writeFileSync(file, Buffer.from(result.data, 'base64'));
  note({ shot: name, file });
  return file;
}

async function checkPage(name, fullPage = true) {
  const before = consoleErrors;
  consoleErrors = [];
  const report = await evaluate(`(() => {
    const body = document.body.innerText || '';
    const mock = [];
    for (const word of ['Mock', 'MOCK', 'requestId', 'request ID', 'DEV-', '控制台']) if (body.includes(word)) mock.push(word);
    return { title: document.title, overflow: document.documentElement.scrollWidth - window.innerWidth, mock, text: body.slice(0, 300) };
  })()`);
  const file = await shot(name, fullPage);
  pages.push({ name, url: await evaluate('location.pathname + location.search'), ...report, consoleErrors: [...before, ...consoleErrors], file });
  consoleErrors = [];
}

async function setWidth(width, height = 900) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}



try {
  for (const width of [1280, 1440, 1920]) {
    await setWidth(width, 1000);
    await goto(BASE + '/v/galaxy-return');
    const home = await evaluate(`({ project: document.body.innerText.includes('朝阳住宅租金收益参与权首期'), expected: document.body.innerText.includes('4–6%'), overflow: document.documentElement.scrollWidth - innerWidth })`);
    note({ stage: 'return-home', width, ...home });
    await checkPage(`01-return-home-${width}`, true);
    if (!home.project || !home.expected || home.overflow > 0) throw new Error('return card mismatch');
    await goto(BASE + '/v/galaxy-return/opportunities/galaxy-return--OFF-3001');
    const detail = await evaluate(`({ expected: document.body.innerText.includes('4–6%'), period: document.body.innerText.includes('2027-09-30'), frequency: document.body.innerText.includes('每月'), mapping: document.body.innerText.includes('对应 1 份收益参与权益单位'), basis: document.body.innerText.includes('住宅租约与估值报告示例版本'), warning: document.body.innerText.includes('非承诺'), overflow: document.documentElement.scrollWidth - innerWidth })`);
    note({ stage: 'return-detail', width, ...detail });
    await checkPage(`02-return-detail-${width}`, true);
    if (Object.values(detail).some(value => value === false) || detail.overflow > 0) throw new Error('return detail mismatch');
  }
  await setWidth(1440, 1000);
  for (const [returnCase, slug, value] of [
    ['zero','galaxy-return-zero','收益率 0%'],
    ['negative','galaxy-return-negative','收益率 -4–-2%'],
    ['unprovided','galaxy-assets','未提供预期年化'],
  ]) {
    await goto(BASE + `/v/${slug}`);
    const home = await evaluate(`({ value: document.body.innerText.includes(${JSON.stringify(value)}), overflow: document.documentElement.scrollWidth - innerWidth })`);
    note({ stage: 'return-variant-home', returnCase, ...home });
    await checkPage(`09-${returnCase}-home-1440`, true);
    if (!home.value || home.overflow > 0) throw new Error('return variant home mismatch: '+returnCase);
    await goto(BASE + `/v/${slug}/opportunities/${slug}--OFF-3001`);
    const detail = await evaluate(`({ value: document.body.innerText.includes(${JSON.stringify(value)}), warning: document.body.innerText.includes('非承诺') || ${JSON.stringify(returnCase)} === 'unprovided', overflow: document.documentElement.scrollWidth - innerWidth })`);
    note({ stage: 'return-variant-detail', returnCase, ...detail });
    await checkPage(`09-${returnCase}-detail-1440`, true);
    if (!detail.value || !detail.warning || detail.overflow > 0) throw new Error('return variant detail mismatch: '+returnCase);
  }
  await goto(BASE + '/v/galaxy-return/opportunities/galaxy-return--OFF-3001');
  const links = await evaluate(`Array.from(document.querySelectorAll('a')).filter(a => a.href.includes('/disclosures/')).map(a => ({ text: a.innerText, href: a.pathname }))`);
  note({ stage: 'rights-links', links });
  const core = links.find(link => link.text.includes('完整权益文件'));
  if (!core) throw new Error('direct rights document link missing');
  await goto(BASE + core.href);
  const file = await evaluate(`({ sample: document.body.innerText.includes('示例权益说明正文'), version: document.body.innerText.includes('v1'), download: !!Array.from(document.querySelectorAll('a')).find(a => a.innerText.includes('下载示例说明文本') && a.href.startsWith('data:text/plain')), overflow: document.documentElement.scrollWidth - innerWidth })`);
  note({ stage: 'sample-rights', ...file });
  await checkPage('03-sample-rights-1440', true);
  if (Object.values(file).some(value => value === false) || file.overflow > 0) throw new Error('sample rights file mismatch');
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: SHOTS });
  const downloadStart = Date.now();
  await click('a[download]');
  await sleep(450);
  const downloaded = fs.readdirSync(SHOTS).filter(name => name.endsWith('.txt') && fs.statSync(path.join(SHOTS, name)).mtimeMs >= downloadStart);
  note({ stage: 'sample-rights-download', downloaded });
  if (!downloaded.length || !fs.readFileSync(path.join(SHOTS, downloaded[0]), 'utf8').includes('非正式法律文件')) throw new Error('sample rights download missing');
  await goto(BASE + '/m/opportunities/galaxy-return--OFF-3001');
  const m = await evaluate(`({ exposed: document.body.innerText.includes('朝阳住宅租金收益参与权首期') })`);
  note({ stage: 'm-unapproved-direct', ...m });
  await checkPage('04-m-unapproved-direct-1440', true);
  if (m.exposed) throw new Error('M direct route exposed unapproved return');
  await goto(BASE + '/m/disclosures/galaxy-return--OFF-3001/0');
  const denied = await evaluate(`({ denied: document.body.innerText.includes('文件不可访问'), leaked: document.body.innerText.includes('示例权益文件正文') })`);
  note({ stage: 'm-file-guard', ...denied });
  await checkPage('05-m-file-guard-1440', true);
  if (!denied.denied || denied.leaked) throw new Error('M unapproved file leaked');
  const historicalSeed = await evaluate(`(async () => {
    const { newAccount, saveAccount } = await import('/src/account.ts');
    const { saveOrder } = await import('/src/subscription.ts');
    const { offerings } = await import('/src/data.ts');
    const item = offerings.find(row => row.id === 'galaxy-return--OFF-3001');
    const now = new Date().toISOString();
    const account = newAccount({kind:'m'},'history.audit@example.test',now,'history-op');
    saveAccount({kind:'m'},account);
    saveOrder({ id:'history-order', requestId:'history-request', accountId:account.id, channelPath:'/m', issuerId:item.issuerId, offeringId:item.id,
      units:100, priceCents:item.priceCents, amountCents:100*item.priceCents, createdAt:now, updatedAt:now, expiresAt:now,
      documents:item.documents.map(doc=>({...doc})), mockConfirmedAt:now, legalSignatureValid:false,
      payment:'matched', allocation:'confirmed', registration:'confirmed', delivery:'confirmed', exception:'none', refund:'none' });
    return { accountId: account.id, orderId:'history-order', offeringId:item.id, documentVersion:item.documents[0].version };
  })()`);
  note({ stage: 'historical-order-seeded', ...historicalSeed, source: 'isolated browser Mock fixture, not an actual subscription' });
  await goto(BASE + '/m/disclosures/galaxy-return--OFF-3001/0');
  const historic = await evaluate(`({ version: document.body.innerText.includes('v1'), sample: document.body.innerText.includes('示例权益说明正文'), overflow: document.documentElement.scrollWidth-innerWidth })`);
  note({ stage: 'historical-file-reference', ...historic });
  await checkPage('05-m-historical-file-1440', true);
  if (!historic.version || !historic.sample || historic.overflow>0) throw new Error('historical file reference missing');
  await evaluate(`sessionStorage.removeItem('rwa-mock-active:'+encodeURIComponent('/m'))`);
  await goto(BASE + '/m/disclosures/galaxy-return--OFF-3001/0');
  const afterSignOut = await evaluate(`({ denied: document.body.innerText.includes('文件不可访问'), sample: document.body.innerText.includes('示例权益说明正文') })`);
  note({ stage: 'historical-file-after-signout', ...afterSignOut });
  await checkPage('05-m-historical-file-signed-out-1440', true);
  if (!afterSignOut.denied || afterSignOut.sample) throw new Error('historical file access persisted after signout');
  const listingStates = await evaluate(`(async () => {
    const { loadPublishedDisclosures } = await import('/src/publishedDisclosure.ts');
    const { visibleOfferings } = await import('/src/domain.ts');
    const rows = await (await fetch('/src/generated/published-offerings.json')).json();
    const source = structuredClone(rows.find(row => row.issuer.slug === 'galaxy-return'));
    source.channels.mListingApproved = true;
    const id = 'galaxy-return--OFF-3001';
    return [['待审核','未上架'],['未批准','未上架'],['已批准','上架失败'],['已批准','已上架'],['已批准','已暂停'],['已批准','已下架']].map(([review,publication]) => {
      const [offering] = loadPublishedDisclosures([source], { residence:'r', debt:'d' }, [], [{ offeringId:id, channel:'M', review, publication }]);
      return { review, publication, m:visibleOfferings([offering],{kind:'m'}).length, v:visibleOfferings([offering],{kind:'v',issuerSlug:'galaxy-return'}).length };
    });
  })()`);
  note({ stage: 'local-listing-states', listingStates });
  if (listingStates.length !== 6 || listingStates.some(row => row.v !== 1 || row.m !== (row.review === '已批准' && row.publication === '已上架' ? 1 : 0))) throw new Error('local Listing state mismatch');
  for (const [slug, id, field] of [
    ['harbor','office-01','出租率'], ['harbor','shop-01','经营'],
    ['harbor','industrial-01','运营'], ['cedar','private-01','股权'],
  ]) {
    await goto(BASE + `/v/${slug}/opportunities/${id}`);
    const preview = await evaluate(`({ field: document.body.innerText.includes(${JSON.stringify(field)}), noSubscription: !Array.from(document.querySelectorAll('a,button')).some(el => el.innerText.trim() === '开始认购' && !el.disabled), overflow: document.documentElement.scrollWidth - innerWidth })`);
    note({ stage: 'isolated-asset-preview', id, ...preview });
    await checkPage(`06-${id}-1440`, true);
    if (!preview.field || !preview.noSubscription || preview.overflow > 0) throw new Error('isolated asset preview mismatch: ' + id);
  }
  for (const width of [1280,1440,1920]) {
    await setWidth(width,1000);
    for (const [slug, id, marker] of [
      ['galaxy-assets','galaxy-assets--OFF-3002','12%（非保证兑付）'],
      ['galaxy-spv','galaxy-spv--OFF-3001','星河住宅持有有限公司'],
      ['galaxy-debt-spv','galaxy-debt-spv--OFF-3001','星河债权偿付有限公司'],
      ['cedar','private-01','股权'],
    ]) {
      await goto(BASE + `/v/${slug}/opportunities/${id}`);
      const state = await evaluate(`({ visible: document.body.innerText.includes(${JSON.stringify(marker)}), overflow: document.documentElement.scrollWidth - innerWidth })`);
      note({ stage: 'rights-detail-regression', id, width, ...state });
      await checkPage(`07-${slug}-${width}`, true);
      if (!state.visible || state.overflow > 0) throw new Error('rights detail regression: '+id);
    }
  }
  for (const width of [1280,1440,1920]) {
    await setWidth(width,1000);
    await goto(BASE+'/m');
    const state = await evaluate(`({ overflow: document.documentElement.scrollWidth - innerWidth, leaked: document.body.innerText.includes('朝阳住宅租金收益参与权首期') })`);
    note({ stage: 'm-listing-visual', width, ...state });
    await checkPage(`08-m-home-${width}`, true);
    if (state.overflow>0 || state.leaked) throw new Error('M listing visual or channel gate');
  }
} catch (error) {
  note({ error: String(error), text: await evaluate('document.body.innerText.slice(0,1200)').catch(()=>'') });
  await shot('failure', true).catch(()=>{});
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(SHOTS, 'run-log.json'), JSON.stringify({ log, pages }, null, 2));
  socket.close();
  chrome.kill();
}
