// Test-only Chrome flow. Only initial empty business fixture is seeded.
// Save, Ready, confirmation, declaration and submission use rendered UI.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initialPageState, residentialAssetFields, debtAssetFields, residentialRightFields, debtRightFields } from '../../apps/issuer/src/issuerPage.fixture.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = path.resolve(root, '../s01a-01-final-build-issuer-20261202');
const evidence = path.join(root, 'docs/V1.1/evidence/S01-A-01-FINAL-20261202');
const run = path.join(evidence, `chrome-${new Date().toISOString().replace(/[:.]/g, '-')}`);
fs.mkdirSync(run, { recursive: true });
const profile = path.resolve(root, `../s01a-01-chrome-${Date.now()}`);
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const filePath = path.join(root, 'docs/V1.1/evidence/sample-validation.pdf');
assert.ok(fs.readFileSync(filePath).subarray(0, 5).toString() === '%PDF-');
assert.ok(fs.existsSync(path.join(dist, 'index.html')), 'Run final-check before Chrome');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const host = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
  const isConsole = pathname === '/test-console';
  const relative = pathname.replace(/^\/+/, '');
  let target = isConsole ? path.join(root, 'docs/V1.1/joint-test-console.html') : path.resolve(dist, relative || 'index.html');
  if (!isConsole && !target.startsWith(dist + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) target = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(target));
});
await new Promise(resolve => host.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${host.address().port}`;
const chrome = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1440,1000', 'about:blank'],
{ stdio: 'ignore', windowsHide: true });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const steps = [], pages = [], errors = [], results = [];
let socket, seq = 0, status = 'FAIL', failure;
const pending = new Map();
const note = item => { steps.push({ at: new Date().toISOString(), ...item }); };
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15000);
  pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || JSON.stringify(response.exceptionDetails));
  return response.result.value;
};
const state = () => evaluate("JSON.parse(localStorage.getItem('rwa-issuer-state-v4'))");
async function goto(url) {
  await send('Page.navigate', { url });
  for (let i = 0; i < 100; i++) {
    await sleep(60);
    if (await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === 'complete' && !!document.body.innerText`)) break;
  }
  await sleep(150);
  note({ action: 'navigate', url });
}
async function press(label) {
  const result = await evaluate(`(() => {
    const el=[...document.querySelectorAll('button,a')].find(el=>el.textContent.replace(/\\s+/g,'')===${JSON.stringify(label.replace(/\s+/g, ''))} && !el.disabled);
    if(!el) throw Error('Missing enabled control: '+${JSON.stringify(label)});
    el.scrollIntoView({block:'center'}); el.click(); return location.href;
  })()`);
  await sleep(80); note({ action: 'click', label, route: result });
}
async function field(label, value) {
  await evaluate(`(() => {
    const label=[...document.querySelectorAll('label')].find(el=>el.querySelector('span')?.textContent.replace(/\\s+/g,'').includes(${JSON.stringify(label.replace(/\s+/g, ''))}));
    const el=label?.querySelector('input,select,textarea'); if(!el) throw Error('Missing field '+${JSON.stringify(label)});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,${JSON.stringify(value)});
    el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  })()`);
  await sleep(25); note({ action: 'field', label, value });
}
async function fill(fields) { for (const [label, value] of fields) await field(label, value); }
async function files(count) {
  assert.equal(await evaluate("document.querySelectorAll('.create-form input[type=file]').length"), count);
  for (let index = 0; index < count; index++) {
    const object = await send('Runtime.evaluate', { expression: `document.querySelectorAll('.create-form input[type=file]')[${index}]` });
    await send('DOM.setFileInputFiles', { files: [filePath], objectId: object.result.objectId });
    await sleep(50); note({ action: 'file-picker', index, file: filePath });
  }
}
async function permission(label) {
  await evaluate(`(() => { const el=document.querySelector('select[aria-label="${label}"]'); if(!el) throw Error('Missing permission');
    el.value='公开'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
  await sleep(50); note({ action: 'public-permission', label });
}
async function mapping() {
  await field('是否涉及已有 SPV', '不涉及');
  await evaluate(`(() => { const el=[...document.querySelectorAll('label.field')].find(el=>el.textContent.includes('企业已依据核心权益文件'))?.querySelector('input[type=checkbox]');
    if(!el) throw Error('Missing mapping confirmation'); if(!el.checked) el.click(); })()`);
  await sleep(50); note({ action: 'mapping-confirmation' });
}
async function row(name) {
  await evaluate(`(() => { const el=[...document.querySelectorAll('table tbody tr')].find(el=>el.textContent.includes(${JSON.stringify(name)}));
    if(!el) throw Error('Missing row '+${JSON.stringify(name)}); el.click(); })()`);
  await sleep(80); note({ action: 'open-row', name });
}
async function capture(name) {
  const page = await evaluate(`({url:location.href,text:document.body.innerText,width:innerWidth,height:innerHeight,
    overflow:document.documentElement.scrollWidth>innerWidth,
    developerEntry:[...document.querySelectorAll('button')].some(el=>el.textContent.includes('演示控制台')) || !!document.querySelector('.demo-console,a[href*="test-console"]')})`);
  if (!page.url.endsWith('/test-console')) assert.equal(page.developerEntry, false);
  assert.equal(page.overflow, false);
  pages.push({ name, ...page });
  const image = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(run, `${name}.png`), Buffer.from(image.data, 'base64'));
  note({ action: 'screenshot', name, route: page.url });
}
async function external(label, count = 1) {
  const url = await evaluate('location.href');
  await goto(base + '/test-console');
  for (let i = 0; i < count; i++) await press(label);
  note({ action: 'original-object-external-result', label, count });
  await goto(url);
}
try {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const promise = pending.get(message.id); pending.delete(message.id);
      return message.error ? promise.reject(new Error(JSON.stringify(message.error))) : promise.resolve(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args);
  };
  await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await goto(base + '/');
  await evaluate(`localStorage.setItem('rwa-issuer-state-v4',${JSON.stringify(initialPageState())});`);
  note({ action: 'fixture', purpose: '虚构企业原 KYB 申请；资产、权益、Offering、任务、发布均为空', counts: [0, 0, 0, 0, 0] });
  await goto(base + '/test-console'); await press('启用联合测试'); await capture('00-independent-console');
  await goto(base + '/');
  await external('KYB 审核通过'); await external('Standard 已开通'); await external('钱包已验证');
  assert.equal((await state()).kybStatus, '已通过');
  assert.deepEqual([(await state()).assets.length, (await state()).offerings.length], [0, 0]);
  await press('投资者门户');
  await field('网站展示名称', '星河资产投资者门户'); await field('企业专属 URL 前缀', 'galaxy-assets'); await press('保存配置');
  for (const kind of ['residential', 'debt']) {
    const debt = kind === 'debt';
    const assetName = debt ? '华北物流企业借款债权' : '北京朝阳住宅租金收益项目';
    const offeringName = debt ? '华北物流投资者债权首期' : '朝阳住宅租金收益参与权首期';
    await press(debt ? '资产管理' : '资产与发行'); await press('创建资产');
    if (debt) await field('资产类别', '债权与应收款');
    await press('保存资产草稿');
    assert.equal((await state()).assets.length, debt ? 1 : 0);
    await fill(debt ? debtAssetFields : residentialAssetFields); await files(4);
    await capture(`${kind}-01-asset-form`); await press('保存资产草稿');
    await row(assetName); await press('完成资料检查');
    assert.notEqual((await state()).assets.find(x => x.name === assetName).status, 'Ready');
    await capture(`${kind}-02-pending-files`);
    await external('扫描可引用', 4); await press('完成资料检查');
    const asset = (await state()).assets.find(x => x.name === assetName);
    assert.equal(asset.status, 'Ready'); assert.equal(asset.value, debt ? 400000 : 0);
    if (!debt) {
      assert.equal(asset.details.agreedPriceAmount, '2000000'); assert.equal(asset.details.agreedPriceCurrency, 'CNY');
      assert.equal(asset.details.appraisalAmount, '1900000');
    }
    await capture(`${kind}-03-asset-ready`);
    await press('配置该资产的权益结构'); await fill(debt ? debtRightFields : residentialRightFields);
    await files(1); await permission('权益文件公开权限'); await mapping();
    await field('Token 最大份数', debt ? '3999' : '24999'); await press('保存权益草稿');
    assert.equal((await state()).instruments.length, debt ? 1 : 0);
    assert.match(await evaluate('document.body.innerText'), /权益总量必须能被 Token 份数精确整除/);
    await field('Token 最大份数', debt ? '4000' : '25000'); await mapping();
    await capture(`${kind}-04-right-form`); await press('保存权益草稿');
    await press('权益结构'); await row(assetName); await press('完成权益检查');
    assert.notEqual((await state()).instruments.find(x => x.assetId === asset.id).status, 'Ready');
    await external('扫描可引用'); await press('完成权益检查');
    let instrument = (await state()).instruments.find(x => x.assetId === asset.id);
    assert.equal(instrument.status, 'Ready');
    if (debt) assert.equal(instrument.terms.interestMethod, 'Actual/365 Fixed');
    await capture(`${kind}-05-right-ready`);
    await press('资产管理'); await row(assetName); await press('新建该资产的 Offering');
    await fill([['Offering 名称', offeringName], ['投资者展示摘要', '虚构隔离测试：依法披露本期权益'],
      ['主要发行风险', debt ? '债务人可能违约，本息可能无法按时收回。' : '租金可能波动，投资可能损失，不承诺收益。'],
      ['发行 Token 份数', debt ? '4000' : '25000'], ['每 Token 价格 U', debt ? '100' : '10'], ['单笔最低认购金额 U', '1000']]);
    await files(1); await permission('发行文件公开权限'); await press('保存 Offering 草稿');
    await press('发行管理'); await row(offeringName); await press('确认发行并运行准入检查'); await press('运行检查并确认');
    let offering = (await state()).offerings.find(x => x.name === offeringName);
    assert.equal(offering.confirmed, false);
    assert.equal((await state()).instruments.find(x => x.id === instrument.id).used, 0);
    await capture(`${kind}-06-confirmation-blocked`);
    await external('扫描可引用'); await press('确认发行并运行准入检查'); await press('运行检查并确认');
    offering = (await state()).offerings.find(x => x.name === offeringName);
    assert.equal(offering.confirmed, true); assert.ok(offering.confirmationSnapshot);
    assert.equal(offering.tokens * offering.price, debt ? 400000 : 250000);
    assert.equal((await state()).instruments.find(x => x.id === instrument.id).used, debt ? 4000 : 25000);
    await capture(`${kind}-07-confirmed`);
    await press('进入发行准备'); await press('重新检查七组条件');
    const report = (await state()).readinessReports.find(x => x.offeringId === offering.id);
    assert.equal(report.groups.length, 7); assert.ok(report.groups.every(x => x.passed), JSON.stringify(report));
    assert.equal(await evaluate("[...document.querySelectorAll('button')].find(x=>x.textContent==='确认并发起发行').disabled"), true);
    await evaluate(`(() => { const el=[...document.querySelectorAll('label.field')].find(x=>x.textContent.includes('我已阅读并确认本期发行资料'))?.querySelector('input'); if(!el) throw Error('Missing declaration'); el.click(); })()`);
    note({ action: 'responsibility-declaration', offeringId: offering.id });
    await press('确认并发起发行'); await capture(`${kind}-08-submitted`);
    const task = (await state()).issuanceTasks.find(x => x.offeringId === offering.id);
    assert.equal(task.status, '已提交'); assert.ok(task.readinessFingerprint);
    assert.equal((await state()).publications.some(x => x.offeringId === offering.id), false);
    await external('任务执行中');
    assert.equal((await state()).issuanceTasks.find(x => x.id === task.id).status, '执行中');
    await external('核验成功');
    const final = await state();
    const finalTask = final.issuanceTasks.find(x => x.id === task.id);
    assert.equal(finalTask.status, '已核验');
    assert.equal(final.issuanceTasks.filter(x => x.offeringId === offering.id).length, 1);
    assert.equal(final.publications.filter(x => x.offeringId === offering.id).length, 1);
    assert.equal(final.offerings.find(x => x.id === offering.id).publicationStatus, 'Sandbox 已发布');
    await capture(`${kind}-09-local-published`);
    await goto(await evaluate('location.href'));
    assert.equal((await state()).publications.filter(x => x.offeringId === offering.id).length, 1);
    results.push({ kind, assetId: asset.id, instrumentId: instrument.id, offeringId: offering.id, taskId: task.id,
      groups: report.groups, taskStatus: finalTask.status, publication: final.publications.find(x => x.offeringId === offering.id),
      result: 'PASS — local Sandbox only' });
  }
  const final = await state();
  assert.deepEqual([final.assets.length, final.instruments.length, final.projects.length, final.offerings.length, final.issuanceTasks.length, final.publications.length], [2, 2, 2, 2, 2, 2]);
  assert.ok(final.offerings.every(x => x.confirmed && x.confirmationSnapshot));
  assert.equal(errors.length, 0, JSON.stringify(errors));
  fs.writeFileSync(path.join(run, 'final-state.json'), JSON.stringify(final, null, 2));
  status = 'PASS';
} catch (error) {
  failure = error.stack;
  console.error(failure);
  if (socket?.readyState === 1) {
    try { await capture('failure'); } catch {}
    try { fs.writeFileSync(path.join(run, 'failure-state.json'), JSON.stringify(await state(), null, 2)); } catch {}
  }
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(run, 'result.json'), JSON.stringify({
    status, failure, commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
    chrome: chromePath, base, viewport: '1440x1000', results, errors, pages, steps,
    notVerified: ['真实发布、链上执行、资金、身份、法律文件服务', 'V/M 本轮未复测', '两条历史 SPV 记录继续隔离'],
  }, null, 2));
  console.log(JSON.stringify({ status, run, flows: results.length, pages: pages.length, errors: errors.length }));
  if (socket?.readyState === 1) { try { await send('Browser.close'); } catch {} socket.close(); }
  if (!chrome.killed) chrome.kill();
  host.close();
}
