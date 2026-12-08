import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/v11-issuer';
const PAYMENT_EXCEPTION = process.env.RWA_PAYMENT_EXCEPTION === 'insufficient';
const KYB_EXCEPTION = process.env.RWA_KYB_EXCEPTION === 'needsMore';
const TARGETED = PAYMENT_EXCEPTION || KYB_EXCEPTION;
const F01 = path.join(ROOT, "docs", "V1.1", "evidence", PAYMENT_EXCEPTION ? "joint-payment-insufficient-20261201" : KYB_EXCEPTION ? "joint-kyb-needs-more-20261201" : "joint-dubai-20261130");
const F02 = path.join(ROOT, "docs", "V1.1", "evidence", "joint-debt-20261130");
let SHOTS = F01;
const PROFILE = path.join(os.tmpdir(), `issuer-joint-dubai-${Date.now()}`);
const BASE = process.env.ISSUER_BASE || 'http://127.0.0.1:8765';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(F02, { recursive: true });

const log = [];
const pages = [];
let f02LogStart = null;
let f02PageStart = null;
const note = (entry) => { log.push(entry); console.log(JSON.stringify(entry)); };
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--remote-debugging-port=9446', `--user-data-dir=${PROFILE}`, '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });

async function endpoint() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch('http://127.0.0.1:9446/json/version');
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch { }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

await endpoint();
const target = await (await fetch('http://127.0.0.1:9446/json/new?about:blank', { method: 'PUT' })).json();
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

async function resolveOrderViaConsole(orderId, progressUrl) {
  await goto(BASE + '/test-console');
  for (const action of ['matched', 'allocation', 'registration', 'delivery']) {
    const selector = `button[data-order-id=${JSON.stringify(orderId)}][data-action=${JSON.stringify(action)}]`;
    const ready = await evaluate(`(() => { const button=document.querySelector(${JSON.stringify(selector)}); return !!button && !button.disabled; })()`);
    if (!ready) throw new Error(`External ${action} result unavailable for ${orderId}`);
    await click(selector);
  }
  await goto(progressUrl);
  if (await evaluate("document.body.innerText.includes('模拟确认配售') || document.body.innerText.includes('模拟核实付款结果')"))
    throw new Error('Investor progress still exposes external result controls');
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
  const file = TARGETED ? null : await shot(name, fullPage);
  pages.push({ name, url: await evaluate('location.pathname + location.search'), ...report, consoleErrors: [...before, ...consoleErrors], file });
  consoleErrors = [];
}

async function setWidth(width, height = 900) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}

const norm = (value) => value.replace(/\s+/g, '');
async function press(label) {
  const ok = await evaluate(`(() => { const el=Array.from(document.querySelectorAll('button')).find(b => b.innerText.replace(/\\s+/g,'') === ${JSON.stringify(norm(label))}); if(!el) return false; el.scrollIntoView({block:'center'}); el.click(); return true; })()`);
  if (!ok) throw new Error('Button missing: ' + label);
  await sleep(220);
}
async function field(label, value) {
  const ok = await evaluate(`(() => { const el=Array.from(document.querySelectorAll('label')).find(l => (l.querySelector('span')?.textContent || '').replace(/\\s+/g,'').includes(${JSON.stringify(norm(label))})); const input=el?.querySelector('input,select,textarea'); if(!input) return false; const set=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),'value')?.set; set.call(input,${JSON.stringify(value)}); input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input',{bubbles:true})); return true; })()`);
  if (!ok) throw new Error('Field missing: ' + label);
  await sleep(150);
}
async function uploadFiles(all = false) {
  const count = await evaluate(`document.querySelectorAll('.file-upload-field input[type="file"]').length`);
  if (!count) throw new Error('No business file input found');
  for (let index = 0; index < (all ? count : 1); index += 1) {
    const selected = await evaluate(`(() => {
      const input = document.querySelectorAll('.file-upload-field input[type="file"]')[${index}];
      if (!input) return false;
      const extension = input.accept.includes('.pdf') ? 'pdf' : 'png';
      const files = new DataTransfer();
      files.items.add(new File(['Joint browser test evidence'], 'TEST-EVIDENCE-' + Date.now() + '-' + ${index} + '.' + extension, { type: extension === 'pdf' ? 'application/pdf' : 'image/png' }));
      input.files = files.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    if (!selected) throw new Error('Business file selection failed: ' + index);
    await sleep(100);
  }
}
async function fillFields(entries) {
  for (const [label, value] of entries) await field(label, value);
}
async function residentialAssetFacts() {
  await fillFields([
    ['户型', '两室一厅一卫'], ['建筑面积', '80'], ['住宅用途', '普通住宅'],
    ['当前使用状态', '已出租'], ['权利性质', '所有权'], ['评估日期', '2026-11-28'],
    ['租金频率', '按月'], ['租约开始', '2026-10-01'], ['租约结束', '2027-09-30'],
  ]);
}
async function debtAssetFacts() {
  await fillFields([
    ['合同签订日', '2026-10-01'], ['合同本金 U', '400000'], ['未偿本金 U', '400000'],
    ['未偿余额核对时点', '2026-11-28'], ['起息日', '2026-12-01'],
    ['还本方式', '到期一次还本'], ['履约状态', '正常履约'],
    ['债权估值 U', '400000'], ['估值基准日', '2026-11-28'],
  ]);
}
async function residentialRightTerms() {
  await fillFields([
    ['权益结构名称', 'Dubai Marina 住宅租金收益参与权'],
    ['法律责任 / 偿付主体', 'Dubai Property A LLC'],
    ['投资者取得的权利描述', '住宅实际可分配租金收益参与权，不转移房产产权'],
    ['收益来源', '该住宅租赁合同下实际收到的可分配租金'],
    ['收益参与比例', '100'], ['分配频率', '每月'],
    ['可分配收益计算口径', '实际收入扣除约定成本和税费后核实'],
    ['到期安排', '权益期限终止，待合法清算；不承诺返还本金'],
    ['投资者权益起始日', '2026-10-01'], ['投资者权益到期日', '2027-09-30'],
    ['法定权益总量', '25000'], ['Token 最大份数', '25000'],
  ]);
}
async function debtRightTerms() {
  await fillFields([
    ['权益结构名称', 'Dubai Business Bay 固定利率债权'],
    ['法律责任 / 偿付主体', 'Dubai Debt B LLC'],
    ['投资者取得的权利描述', '发行企业对投资者承担独立的固定利率债权偿付义务'],
    ['投资者本金总额 U', '400000'], ['计息方式', 'Actual/365 Fixed'],
    ['本金偿还方式', '到期一次还本金'], ['债务人', 'Dubai Borrower C LLC（虚构）'],
    ['投资者权益起始日', '2026-12-01'],
    ['法定权益总量', '400000'], ['Token 最大份数', '4000'],
  ]);
}
async function publicFile(label) { await setSelect(`select[aria-label="${label}"]`, '公开'); }
async function publicAssetFact(label) {
  const ok = await evaluate(`(() => { const el=Array.from(document.querySelectorAll('label.field')).find(l => (l.querySelector('span')?.innerText || '').includes(${JSON.stringify(label + ' ·')})); const input=el?.querySelector('input[type="checkbox"]'); if(!input || input.disabled)return false; input.click(); return true; })()`);
  if (!ok) throw new Error('Asset public fact missing: ' + label);
  await sleep(100);
}
async function demo() {
  const ok = await evaluate(`(() => { window.dispatchEvent(new Event('rwa-v11-open-test-assist')); return true; })()`);
  if (!ok) throw new Error('Test assist event failed');
  await sleep(200);
}
async function demoStep(label) {
  const ok = await evaluate(`(() => { const el=Array.from(document.querySelectorAll('.demo-console .mock-step-list button')).find(b=>b.querySelector('b')?.textContent === ${JSON.stringify(label)}); if(!el)return false; el.click(); return true; })()`);
  if (!ok) throw new Error('Demo step missing: ' + label);
  await sleep(200);
}
async function closeDemo() { await click('.demo-head button'); }
async function row(fragment) {
  const ok = await evaluate(`(() => { const el=Array.from(document.querySelectorAll('table tbody tr')).find(r=>r.innerText.includes(${JSON.stringify(fragment)})); if(!el)return false; el.click(); return true; })()`);
  if (!ok) throw new Error('Table row missing: ' + fragment);
  await sleep(220);
}
async function state() { return evaluate(`JSON.parse(localStorage.getItem('rwa-issuer-state-v4'))`); }
async function capture(name) {
  await checkPage(name, true);
  const current = await state();
  note({ stage: name, state: {
    assets: current.assets.map(({ id, subtype, status, version }) => ({ id, subtype, status, version })),
    instruments: current.instruments.map(({ id, type, status, version, spvMode }) => ({ id, type, status, version, spvMode })),
    offerings: current.offerings.map(({ id, confirmed, status, publicationStatus, disclosureSchemaVersion }) => ({ id, confirmed, status, publicationStatus, disclosureSchemaVersion })),
    tasks: current.issuanceTasks.map(({ id, status }) => ({ id, status })),
    publications: current.publications.map(({ id, offeringId }) => ({ id, offeringId })),
  } });
}

try {
  scenario: {
  await setWidth(1440, 1000);
  await goto(BASE + '/issuer');
  await evaluate("localStorage.clear(); sessionStorage.clear(); localStorage.setItem('rwa-v11-joint-enabled','1');");
  await goto(BASE + '/issuer');
  await capture('01-initial-1440');
  await press('创建并认证企业');
  await demo(); await press('填充资料');
  await field('法定企业名称', 'Dubai Property A LLC');
  await field('注册国家 / 地区', '阿联酋迪拜');
  await field('注册编号', 'TEST-UAE-DXB-A-001');
  await field('注册地址', 'Dubai Marina, Dubai, UAE（虚构测试地址）');
  await press('保存并继续');
  await field('主营业务简介', '迪拜住宅物业持有与租赁运营；本企业及资料均为虚构测试数据。');
  await press('保存并继续');
  await field('授权代表姓名 / 职务', 'Aisha Rahman / Director');
  await field('业务联系人', 'Omar Hassan');
  await field('联系人邮箱', 'contact@property-a.example');
  await press('保存并继续');
  await press('保存并继续');
  await evaluate("document.querySelectorAll('label.check input[type=checkbox]').forEach(input => input.click())");
  await press('提交认证申请');
  if (KYB_EXCEPTION) {
    const first = await state();
    if (first.kybStatus !== '审核中' || !first.kybApplication) throw new Error('Original KYB application was not submitted');
    await goto(BASE + '/company');
    if (!(await evaluate("document.body.innerText.includes('审核中，等待结果')"))) throw new Error('KYB review page did not guard repeat submission');
    await goto(BASE + '/test-console');
    await clickText('KYB 待补件');
    await goto(BASE + '/company');
    const needsMore = await state();
    if (needsMore.kybStatus !== '待补件' || needsMore.kybApplication !== first.kybApplication) throw new Error('Needs-more result did not preserve original application');
    if (!(await evaluate("document.body.innerText.includes('请补充股权控制资料并重新提交')"))) throw new Error('KYB correction guidance missing');
    await checkPage('kyb-needs-more'); await shot('kyb-needs-more', true);
    await evaluate("document.querySelectorAll('.kyb-steps button')[2].click()");
    await field('联系人邮箱', 'revised@property-a.example');
    await press('保存并继续');
    const supplementName = 'FICTITIOUS-OWNERSHIP-SUPPLEMENT.pdf';
    const selected = await evaluate(`(() => { const input=document.querySelector('input[type="file"]'); if (!input) return false; const files=new DataTransfer(); files.items.add(new File(['Fictitious KYB supplement for UI testing only'], ${JSON.stringify(supplementName)}, {type:'application/pdf'})); input.files=files.files; input.dispatchEvent(new Event('change',{bubbles:true})); return true; })()`);
    if (!selected) throw new Error('KYB supplement file input unavailable');
    await press('保存并继续');
    await evaluate("document.querySelectorAll('label.check input[type=checkbox]').forEach(input => { if (!input.checked) input.click(); })");
    await press('提交认证申请');
    const resubmitted = await state();
    if (resubmitted.kybStatus !== '审核中' || !resubmitted.kybApplication || resubmitted.kybApplication === first.kybApplication || resubmitted.company?.email !== 'revised@property-a.example' || !resubmitted.kybFiles.includes(supplementName) || resubmitted.kybFiles.length !== first.kybFiles.length + 1) throw new Error('KYB correction did not create a new original application with revised details and supplement');
    if (!(await evaluate("document.body.innerText.includes('审核中，等待结果')"))) throw new Error('Second KYB application was not guarded');
    await checkPage('kyb-resubmitted'); await shot('kyb-resubmitted', true);
    note({ stage: 'kyb-needs-more-resubmitted', firstApplication: first.kybApplication, secondApplication: resubmitted.kybApplication, secondStatus: resubmitted.kybStatus, correctedEmail: resubmitted.company.email, proofFileCountBefore: first.kybFiles.length, proofFileCountAfter: resubmitted.kybFiles.length });
    const staleFailure = path.join(F01, 'failure.png');
    if (fs.existsSync(staleFailure)) fs.unlinkSync(staleFailure);
    break scenario;
  }
  await demo(); await press('已通过'); await press('Standard'); await closeDemo();
  await press('投资者门户');
  await field('网站展示名称', 'Dubai Property A 投资者门户');
  await field('企业专属 URL 前缀', 'dubai-property-a');
  await press('保存配置');
  await capture('02-portal-1440');
  await press('资产与发行');
  await press('创建资产');
  await residentialAssetFacts();
  await field('资产名称', 'Dubai Marina Residence A');
  await field('所在地', 'Dubai Marina, Dubai, UAE');
  await field('物业详细地址', 'Marina Walk, Tower A, Unit 1201, Dubai, UAE（虚构测试地址）');
  await field('登记权利人', 'Dubai Property A LLC');
  await field('与发行企业关系', '发行企业直接持有该物业');
  await field('运营方', 'Dubai Property A LLC');
  await field('估值机构', 'Dubai Valuation A Ltd（虚构）');
  await field('资产约定价格', '2000000');
  await field('第三方评估金额', '1900000');
  await field('合同月租金', '10000');
  for (const label of ['资产约定价格币种', '第三方评估币种', '合同月租金币种']) await field(label, 'AED');
  await field('核实净租金', '8500');
  await field('核实净租金币种', 'AED');
  await field('净租金核算期间', '2026-11');
  await field('净租金核对日期', '2026-11-28');
  await publicAssetFact('物业位置');
  await publicAssetFact('核实净租金');
  await publicAssetFact('净租金核算期间');
  await publicAssetFact('净租金核对日期');
  await publicAssetFact('使用状态');
  await uploadFiles(true);
  await capture('03-residential-asset-form-1440');
  await press('保存资产草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await row('Dubai Marina Residence A');
  await press('完成资料检查');
  await capture('04-residential-asset-ready-1440');
  const savedResidential = (await state()).assets.find(row => row.name === 'Dubai Marina Residence A');
  if (savedResidential?.details?.netRentAmount !== '8500' || savedResidential?.details?.netRentCurrency !== 'AED' || savedResidential?.details?.monthlyRentCurrency !== 'AED' || savedResidential?.details?.netRentPeriod !== '2026-11' || savedResidential?.details?.netRentCheckedAt !== '2026-11-28') throw new Error('F01 residential fields not saved');
  note({ case: 'F01-01', assetId: savedResidential.id, details: savedResidential.details, url: await evaluate('location.pathname'), at: new Date().toISOString() });
  await goto(BASE + await evaluate('location.pathname'));
  const reopenedResidential = (await state()).assets.find(row => row.id === savedResidential.id);
  if (reopenedResidential?.details?.netRentAmount !== '8500' || reopenedResidential?.details?.netRentCurrency !== 'AED' || reopenedResidential?.details?.netRentPeriod !== '2026-11' || reopenedResidential?.details?.netRentCheckedAt !== '2026-11-28') throw new Error('F01 residential fields lost after reentry');
  await capture('04-residential-reentered-1440');
  await press('配置该资产的权益结构');
  await residentialRightTerms();
  await uploadFiles();
  await publicFile('权益文件公开权限');
  await evaluate(`(() => { const label=Array.from(document.querySelectorAll('label.field')).find(x=>x.innerText.includes('是否涉及已有 SPV')); const select=label?.querySelector('select'); if(!select) throw new Error('SPV selector missing'); select.value='不涉及'; select.dispatchEvent(new Event('change',{bubbles:true})); return true; })()`);
  await evaluate(`(() => { const input=Array.from(document.querySelectorAll('label')).find(x=>x.innerText.includes('企业已依据核心权益文件核对授权总量'))?.querySelector('input[type="checkbox"]'); if(!input) throw new Error('mapping confirmation missing'); input.click(); return true; })()`);
  await capture('05-income-right-form-1440');
  await press('保存权益草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await press('权益结构');
  await row('Dubai Marina Residence A');
  await press('完成权益检查');
  await capture('06-income-right-ready-1440');
  await press('资产管理');
  await row('Dubai Marina Residence A');
  await press('新建该资产的 Offering');
  await field('Offering 名称', 'Dubai Marina 住宅租金收益参与权首期');
  await field('投资者展示摘要', '迪拜住宅租金收益参与权；实际现金流取决于租赁与费用');
  await field('主要发行风险', '租金可能波动，投资可能损失；不承诺收益。');
  await field('发行 Token 份数', '25000');
  await field('每 Token 价格 U', '10');
  await field('单笔最低认购金额 U', '1000');
  await uploadFiles();
  await publicFile('发行文件公开权限');
  await capture('07-offering-form-1440');
  await press('保存 Offering 草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await press('发行管理');
  await row('Dubai Marina Residence A');
  await capture('08-offering-preview-1440');
  await press('确认发行并运行准入检查');
  await press('运行检查并确认');
  const current = await state();
  note({ stage: 'confirm', confirmed: current.offerings[0]?.confirmed, snapshotVersions: {
    asset: current.offerings[0]?.confirmationSnapshot?.asset?.version,
    instrument: current.offerings[0]?.confirmationSnapshot?.instrument?.version,
    offeringRevision: current.offerings[0]?.revision,
  } });
  await capture('09-offering-confirmed-1440');
  await press('进入发行准备');
  await press('重新检查七组条件');
  await capture('10-readiness-1440');
  await click('label.field input[type="checkbox"]');
  await press('确认并发起发行');
  await capture('11-issuance-submitted-1440');
  await demo();
  await demoStep('执行已提交的 Sandbox 任务');
  await press('记录或查询原任务结果');
  await closeDemo();
  await capture('12-published-1440');
  await press('返回 Offering 详情');
  await capture('13-final-preview-1440');
  await press('导出已发布披露数据 JSON');
  const dto = await evaluate("JSON.parse(localStorage.getItem('rwa-v11-joint-publications') || '[]')[0]?.dto");
  const disclosureFile = path.join(SHOTS, 'published-offering-v1.1.json');
  fs.writeFileSync(disclosureFile, JSON.stringify(dto, null, 2) + '\n');
  if (!dto.asset.facts.some(fact => fact.key === 'netRentAmount' && fact.value === 'AED 8500')) throw new Error('F01 public net rent lost currency');
  note({ stage: 'browser-export', file: disclosureFile, offeringId: dto.offeringId, schemaVersion: dto.schemaVersion });
  for (const width of [1280, 1920]) {
    await setWidth(width, 1000);
    await checkPage(`14-final-preview-${width}`, true);
  }
  await setWidth(1440, 1000);
  const jointId = `${dto.issuer.slug}--${dto.source.offeringId}`;
  await goto(BASE + `/v/${dto.issuer.slug}/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('AED 8500')"))) throw new Error('V did not show Issuer AED net rent');
  await checkPage('15-v-same-source-before-listing', true);
  await goto(BASE + `/m/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('页面或资产不可访问')"))) throw new Error('M appeared without application and approval');
  await checkPage('16-m-blocked-before-application', true);
  await goto(BASE + '/m');
  if (await evaluate("document.body.innerText.includes('Dubai Marina') || document.body.innerText.includes('城市住宅收益参与计划')")) throw new Error('M home included unapproved or legacy listing in joint mode');
  await checkPage('16-m-home-before-listing', true);
  await goto(BASE + `/offerings/${dto.source.offeringId}`);
  await press('申请总投资者平台上架');
  await goto(BASE + '/test-console');
  if (!(await evaluate("document.body.innerText.includes('已申请 / 待审核')"))) throw new Error('M application not visible in independent console');
  await clickText('批准并上架');
  await checkPage('17-independent-listing-approved', true);
  await goto(BASE + '/m');
  if (!(await evaluate("document.body.innerText.includes('Dubai Marina') && !document.body.innerText.includes('城市住宅收益参与计划')"))) throw new Error('M home did not isolate approved joint listing');
  await checkPage('18-m-home-after-listing', true);
  await goto(BASE + `/m/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('AED 8500')"))) throw new Error('M did not show same Issuer AED net rent after independent listing');
  await checkPage('18-m-same-source-listed', true);
  await goto(BASE + '/test-console'); await clickText('暂停');
  await goto(BASE + `/m/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('页面或资产不可访问')"))) throw new Error('paused M listing remained public');
  await checkPage('19-m-paused-blocked', true);
  await goto(BASE + '/test-console'); await clickText('批准并上架');
  await goto(BASE + `/v/${dto.issuer.slug}/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('AED 8500')"))) throw new Error('V was affected by M pause');
  await goto(BASE + `/offerings/${dto.source.offeringId}`);
  await demo(); await field('Sandbox 测试日期', '2026-12-02'); await press('刷新 Sandbox 认购窗口'); await closeDemo();
  await goto(BASE + `/m/opportunities/${jointId}`);
  if (!(await evaluate("document.body.innerText.includes('认购中')"))) throw new Error('M did not receive dynamic Issuer sale status');
  await checkPage('20-m-open-after-issuer-clock', true);
  note({ stage: 'joint-disclosure-listing-sale', publicationId: dto.source.publicationId, offeringId: jointId, currency: 'AED', netRent: '8500', finalSaleStatus: (await state()).offerings.find(row => row.id === dto.source.offeringId)?.subscriptionStatus });
  await goto(BASE + `/v/${dto.issuer.slug}/account`);
  await setInput('#account-email', 'alice@example.test'); await clickText('获取验证码');
  await setInput('#account-code', '246810'); await click('label.check-row input[type="checkbox"]'); await clickText('验证并登录');
  await goto(BASE + `/v/${dto.issuer.slug}/account/kyc`);
  await clickText('提交身份认证申请');
  await goto(BASE + '/test-console');
  await evaluate("(() => { for(const label of ['审核通过','钱包就绪']) { const card=Array.from(document.querySelectorAll('.card')).find(row=>row.querySelector('h3')?.textContent==='alice@example.test'); const button=Array.from(card?.querySelectorAll('button')||[]).find(row=>row.textContent===label); if(!button||button.disabled) throw new Error('Alice result unavailable: '+label); button.click(); } return true; })()");
  await checkPage('21-independent-investor-results', true);
  await goto(BASE + `/v/${dto.issuer.slug}/subscribe/${jointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售 25000')"))) throw new Error('V did not receive shared Issuer capacity');
  await clickText('核对法律文件 →'); await sleep(450);
  const docCount = await evaluate("document.querySelectorAll('.legal-doc > button').length");
  if (docCount < 2) throw new Error('Missing authorized legal documents');
  for (let i = 0; i < docCount; i++) {
    await evaluate(`document.querySelectorAll('.legal-doc > button')[${i}].click()`); await sleep(150);
    await evaluate(`document.querySelectorAll('.legal-doc')[${i}].querySelector('.legal-body input[type=checkbox]').click()`); await sleep(150);
  }
  await press('确认已读文件并创建待付款订单 →'); await sleep(600);
  const investorOrder = await evaluate("(() => { const key=Object.keys(localStorage).find(key=>key.startsWith('rwa-mock-order:')); return key ? JSON.parse(localStorage.getItem(key)) : null })()");
  if (!investorOrder || investorOrder.offeringId !== jointId || investorOrder.units !== 100) throw new Error('V order not created from published project');
  note({ stage: 'v-order-created', orderId: investorOrder.id, requestId: investorOrder.requestId, units: investorOrder.units, amountCents: investorOrder.amountCents });
  await checkPage('22-v-order-created', true);
  await click('label.check-row input[type="checkbox"]');
  await press('记录 USDT 付款请求 →'); await sleep(500);
  if (PAYMENT_EXCEPTION) {
    const original = await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify('rwa-mock-order:' + investorOrder.id)}))`);
    if (original.payment !== 'broadcast' || !original.requestId || !original.paymentReference) throw new Error('Original investor payment request was not recorded');
    await goto(BASE + '/test-console');
    const selector = `button[data-order-id=${JSON.stringify(investorOrder.id)}][data-action="insufficient"]`;
    if (!(await evaluate(`(() => { const button=document.querySelector(${JSON.stringify(selector)}); return !!button && !button.disabled; })()`))) throw new Error('Original payment insufficient-balance control unavailable');
    await click(selector);
    const failed = await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify('rwa-mock-order:' + investorOrder.id)}))`);
    if (failed.payment !== 'failed' || failed.paymentFailureReason !== '余额不足' || failed.requestId !== original.requestId || failed.paymentReference !== original.paymentReference) throw new Error('Insufficient-balance result changed original payment identity or reason');
    await goto(BASE + `/v/${dto.issuer.slug}/subscribe/${jointId}/progress`);
    if (!(await evaluate("document.body.innerText.includes('付款失败：余额不足')"))) throw new Error('Investor progress does not show insufficient balance');
    await checkPage('v-insufficient-progress', true); await shot('v-insufficient-progress', true);
    await goto(BASE + `/v/${dto.issuer.slug}/investments/orders/${encodeURIComponent(investorOrder.id)}`);
    if (!(await evaluate("document.body.innerText.includes('付款失败：余额不足')"))) throw new Error('Investor order detail does not show insufficient balance');
    await checkPage('v-insufficient-order-detail', true); await shot('v-insufficient-order-detail', true);
    await goto(BASE + '/issuer'); await sleep(500);
    const issuerAfterFailure = await state();
    if (issuerAfterFailure.holders.some(row => row.requestKey === original.requestId || row.orderId === investorOrder.id)) throw new Error('Failed payment created an Issuer holder');
    note({ stage: 'original-payment-insufficient', investorOrderId: investorOrder.id, requestId: original.requestId, paymentReference: original.paymentReference, reason: failed.paymentFailureReason, issuerHolders: issuerAfterFailure.holders.length });
    break scenario;
  }
  await resolveOrderViaConsole(investorOrder.id, BASE + `/v/${dto.issuer.slug}/subscribe/${jointId}/progress`);
  await checkPage('23-v-order-fulfilled', true);
  await goto(BASE + `/m/subscribe/${jointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售 24900')"))) throw new Error('M did not share V reserved capacity');
  await checkPage('24-m-shared-capacity', true);
  await goto(BASE + '/issuer'); await sleep(700);
  const issuerAfterOrder = await state();
  const returned = issuerAfterOrder.orders.find(row => row.requestKey === investorOrder.requestId);
  if (!returned || returned.requested !== 100 || returned.status !== '已完成') throw new Error('V order did not return through Issuer order transitions');
  if (!issuerAfterOrder.holders.some(row => row.orderId === returned.id && row.tokens === 100)) throw new Error('Issuer holder/token ledger not updated from guarded V order');
  note({ stage: 'issuer-order-return', investorOrderId: investorOrder.id, issuerOrderId: returned.id, holderTokens: 100, payments: issuerAfterOrder.payments.length, allocations: issuerAfterOrder.allocations.length });
  await checkPage('25-issuer-order-return', true);
  await goto(BASE + '/m/account');
  await setInput('#account-email', 'carol@example.test'); await clickText('获取验证码');
  await setInput('#account-code', '246810'); await click('label.check-row input[type="checkbox"]'); await clickText('验证并登录');
  await goto(BASE + '/m/account/kyc'); await clickText('提交身份认证申请');
  await goto(BASE + '/test-console');
  await evaluate("(() => { for(const label of ['审核通过','钱包就绪']) { const card=Array.from(document.querySelectorAll('.card')).find(row=>row.querySelector('h3')?.textContent==='carol@example.test'); const button=Array.from(card?.querySelectorAll('button')||[]).find(row=>row.textContent===label); if(!button||button.disabled) throw new Error('Carol result unavailable: '+label); button.click(); } return true; })()");
  await checkPage('26-m-investor-results', true);
  await goto(BASE + `/m/subscribe/${jointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售 24900')"))) throw new Error('M starting capacity did not include V reservation');
  await clickText('核对法律文件 →'); await sleep(350);
  const mDocCount = await evaluate("document.querySelectorAll('.legal-doc > button').length");
  if (mDocCount < 2) throw new Error('M missing authorized legal documents');
  for (let i = 0; i < mDocCount; i++) {
    await evaluate(`document.querySelectorAll('.legal-doc > button')[${i}].click()`); await sleep(150);
    await evaluate(`document.querySelectorAll('.legal-doc')[${i}].querySelector('.legal-body input[type=checkbox]').click()`); await sleep(150);
  }
  await press('确认已读文件并创建待付款订单 →'); await sleep(400);
  const mOrder = await evaluate("(() => { for(const key of Object.keys(localStorage)) { if(!key.startsWith('rwa-mock-order:')) continue; const order=JSON.parse(localStorage.getItem(key)); if(order.channelPath==='/m') return order; } return null; })()");
  if (!mOrder || mOrder.offeringId !== jointId || mOrder.units !== 100 || mOrder.id === investorOrder.id) throw new Error('M order not created independently against shared offering');
  await click('label.check-row input[type="checkbox"]'); await press('记录 USDT 付款请求 →'); await sleep(400);
  await resolveOrderViaConsole(mOrder.id, BASE + `/m/subscribe/${jointId}/progress`);
  await checkPage('27-m-order-fulfilled', true);
  await goto(BASE + `/v/${dto.issuer.slug}/subscribe/${jointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售 24800')"))) throw new Error('V did not receive M shared reservation');
  await checkPage('28-v-shared-capacity-after-m', true);
  await goto(BASE + '/issuer'); await sleep(700);
  const issuerAfterM = await state();
  const returnedM = issuerAfterM.orders.find(row => row.requestKey === mOrder.requestId);
  if (!returnedM || returnedM.requested !== 100 || returnedM.status !== '已完成') throw new Error('M order did not return through Issuer transitions');
  if (!issuerAfterM.holders.some(row => row.orderId === returnedM.id && row.tokens === 100)) throw new Error('M holder/token ledger not updated');
  if (issuerAfterM.orders.filter(row => row.offeringId === dto.source.offeringId && row.status === '已完成').length !== 2) throw new Error('Issuer does not have two fulfilled independent orders');
  note({ stage: 'two-channel-orders-returned', vOrderId: returned.id, mOrderId: returnedM.id, totalHolders: issuerAfterM.holders.length, totalTokens: issuerAfterM.holders.reduce((sum, row) => sum + row.tokens, 0) });
  await checkPage('29-issuer-two-channel-orders', true);
  await demo();
  await demoStep('创建 Sandbox 租金证明引用');
  await field('持有人快照 Record Date', '2026-12-31');
  await demoStep('固定持有人快照');
  await closeDemo();
  const afterSnapshot = await state();
  if (afterSnapshot.holderSnapshots.find(row => row.recordDate === '2026-12-31')?.lines.length !== 2) throw new Error('Record Date did not freeze both real browser holders');
  await press('收益与分配'); await press('存续管理'); await press('上报住宅净租金');
  await field('本期实际净租金（原币）', '8500');
  await field('手工换算依据', '4.25');
  await field('已有收益证明引用', 'FILE-MOCK-RENT-202612');
  await checkPage('30-aed-rent-report-form', true);
  await press('保存租金上报');
  const rentDraft = (await state()).rentReports.find(row => row.offeringId === dto.source.offeringId);
  if (!rentDraft || rentDraft.sourceCurrency !== 'AED' || rentDraft.sourceAmount !== 8500 || rentDraft.netU !== 2000 || rentDraft.status !== '资料待扫描') throw new Error('AED rent report did not retain source currency and explicit test conversion');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await press('确认租金上报');
  if ((await state()).rentReports.find(row => row.id === rentDraft.id)?.status !== '已确认') throw new Error('Rent proof/report did not confirm');
  await checkPage('31-aed-rent-confirmed', true);
  await press('收益分配'); await press('创建住宅租金批次');
  await checkPage('32-aed-rent-batch-preview', true);
  await press('创建分配批次');
  const rentBatch = (await state()).distributions.find(row => row.reportId === rentDraft.id);
  if (!rentBatch || rentBatch.sourceCurrency !== 'AED' || rentBatch.gross !== 2000 || rentBatch.items.length !== 2 || rentBatch.items.some(row => row.amount !== 1000)) throw new Error('Rent batch did not use both browser holders and original AED');
  note({ stage: 'residential-rent-batch', reportId: rentDraft.id, batchId: rentBatch.id, currency: rentBatch.sourceCurrency, sourceAmount: rentBatch.sourceAmount, exchangeRate: rentBatch.exchangeRate, grossU: rentBatch.gross, holderSnapshotId: rentBatch.holderSnapshotId, items: rentBatch.items });
  await checkPage('33-aed-rent-batch-created', true);
  await row(rentBatch.id);
  await press('确认合法批次'); await press('确认分配批次');
  if ((await state()).distributions.find(row => row.id === rentBatch.id)?.status !== '已确认') throw new Error('Rent batch confirmation did not persist');
  await checkPage('34-rent-batch-confirmed', true);
  await demo();
  await demoStep('模拟收益 / 本金支付');
  await demoStep('模拟收益 / 本金支付');
  await closeDemo();
  const afterIncome = await state();
  if (afterIncome.investorIncomes.length !== 2 || afterIncome.distributions.find(row => row.id === rentBatch.id)?.paymentStatus !== '支付完成') throw new Error('Two separate holder income payments did not complete');
  const jointIncome = await evaluate("JSON.parse(localStorage.getItem('rwa-v11-joint-income') || '[]')");
  if (jointIncome.length !== 2 || jointIncome.some(row => row.amountCents !== 100000)) throw new Error('Issuer paid income not projected to both original browser orders');
  note({ stage: 'issuer-rent-paid', batchId: rentBatch.id, payments: afterIncome.distributionPayments.map(row => ({ id: row.id, holderId: row.holderId, amount: row.amount, status: row.status })), income: jointIncome.map(row => ({ id: row.id, accountId: row.accountId, orderId: row.orderId, amountCents: row.amountCents })) });
  await checkPage('35-issuer-two-income-payments', true);
  await goto(BASE + `/v/${dto.issuer.slug}/investments?tab=returns`);
  if (!(await evaluate("document.body.innerText.includes('1,000.00')"))) throw new Error('V returns page did not show Issuer-paid income');
  await checkPage('36-v-issuer-paid-income', true);
  await goto(BASE + '/m/investments?tab=returns');
  if (!(await evaluate("document.body.innerText.includes('1,000.00')"))) throw new Error('M returns page did not show Issuer-paid income');
  await checkPage('37-m-issuer-paid-income', true);
  const manualPages = [
    ['38-v-home', `/v/${dto.issuer.slug}`],
    ['39-v-opportunities', `/v/${dto.issuer.slug}/opportunities`],
    ['40-v-account', `/v/${dto.issuer.slug}/account`],
    ['41-v-profile', `/v/${dto.issuer.slug}/account/profile`],
    ['42-v-kyc', `/v/${dto.issuer.slug}/account/kyc`],
    ['43-v-wallets', `/v/${dto.issuer.slug}/account/wallets`],
    ['44-v-security', `/v/${dto.issuer.slug}/account/security`],
    ['45-v-orders', `/v/${dto.issuer.slug}/investments?tab=orders`],
    ['46-v-order-detail', `/v/${dto.issuer.slug}/investments/orders/${encodeURIComponent(investorOrder.id)}`],
    ['47-v-holdings', `/v/${dto.issuer.slug}/investments?tab=holdings`],
    ['49-v-messages', `/v/${dto.issuer.slug}/messages`],
    ['50-v-disclosures', `/v/${dto.issuer.slug}/disclosures`],
    ['51-v-support', `/v/${dto.issuer.slug}/support`],
    ['52-v-tickets', `/v/${dto.issuer.slug}/account/tickets`],
    ['53-v-terms', `/v/${dto.issuer.slug}/terms`],
    ['54-v-privacy', `/v/${dto.issuer.slug}/privacy`],
    ['55-m-home', '/m'],
    ['56-m-opportunities', '/m/opportunities'],
    ['57-m-account', '/m/account'],
    ['58-m-orders', '/m/investments?tab=orders'],
    ['59-m-holdings', '/m/investments?tab=holdings'],
    ['60-m-messages', '/m/messages'],
    ['61-m-support', '/m/support'],
  ];
  for (const [name, route] of manualPages) {
    await goto(BASE + route);
    const notFound = await evaluate("document.body.innerText.includes('页面或资产不可访问') || document.body.innerText.includes('页面不可访问')");
    if (notFound) throw new Error('Investor manual page not accessible: ' + route);
    await checkPage(name, true);
  }
  await goto(BASE + `/v/${dto.issuer.slug}/investments?tab=holdings`);
  const holdingHref = await evaluate("document.querySelector('a[href*=" + '"/investments/holdings/"' + "]')?.getAttribute('href') || ''");
  if (!holdingHref) throw new Error('Investor holding detail link missing');
  await goto(BASE + holdingHref);
  await checkPage('48-v-holding-detail', true);
  if (process.env.JOINT_F01_ONLY !== '1') {
  SHOTS = F02;
  f02LogStart = log.length;
  f02PageStart = pages.length;
  await goto(BASE + '/issuer');
  await evaluate("localStorage.clear(); sessionStorage.clear(); localStorage.setItem('rwa-v11-joint-enabled','1');");
  await goto(BASE + '/issuer');
  await checkPage('01-debt-enterprise-initial', true);
  await press('创建并认证企业');
  await demo(); await press('填充资料');
  await field('法定企业名称', 'Dubai Debt B LLC');
  await field('注册国家 / 地区', '阿联酋迪拜');
  await field('注册编号', 'TEST-UAE-DXB-B-002');
  await field('注册地址', 'Business Bay, Dubai, UAE（虚构测试地址）');
  await press('保存并继续');
  await field('主营业务简介', '迪拜企业债权持有与运营；本企业及资料均为虚构测试数据。');
  await press('保存并继续');
  await field('授权代表姓名 / 职务', 'Layla Mansour / Director');
  await field('业务联系人', 'Samir Ali');
  await field('联系人邮箱', 'contact@debt-b.example');
  await press('保存并继续');
  await press('保存并继续');
  await evaluate("document.querySelectorAll('label.check input[type=checkbox]').forEach(input => input.click())");
  await press('提交认证申请');
  await demo(); await press('已通过'); await press('Standard'); await closeDemo();
  await press('投资者门户');
  await field('网站展示名称', 'Dubai Debt B 投资者门户');
  await field('企业专属 URL 前缀', 'dubai-debt-b');
  await press('保存配置');
  await checkPage('02-debt-enterprise-portal', true);
  await press('资产与发行'); await press('资产管理');
  await press('创建资产');
  await field('资产类别', '债权与应收款');
  await debtAssetFacts();
  await field('资产名称', 'Dubai Business Bay Corporate Loan B');
  await field('所在地', 'Business Bay, Dubai, UAE');
  await field('合同编号', 'TEST-DXB-LOAN-B-2026-001');
  await field('当前债权权利人', 'Dubai Debt B LLC');
  await field('债务人', 'Dubai Borrower C LLC（虚构）');
  await field('固定年利率（%）', '12');
  await field('到期日', '2027-12-01');
  await uploadFiles(true);
  await capture('15-debt-asset-form-1440');
  await press('保存资产草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await row('Dubai Business Bay Corporate Loan B');
  await press('完成资料检查');
  await capture('15-debt-asset-ready-1440');
  const savedDebt = (await state()).assets.find(row => row.name === 'Dubai Business Bay Corporate Loan B');
  if (savedDebt?.details?.annualRate !== '12') throw new Error('F02 contract rate not saved');
  await goto(BASE + await evaluate('location.pathname'));
  if ((await state()).assets.find(row => row.id === savedDebt.id)?.details?.annualRate !== '12') throw new Error('F02 contract rate lost after reentry');
  await capture('15-debt-asset-reentered-1440');
  await press('配置该资产的权益结构');
  await debtRightTerms();
  await uploadFiles();
  await publicFile('权益文件公开权限');
  await evaluate(`(() => { const label=Array.from(document.querySelectorAll('label.field')).find(x=>x.innerText.includes('是否涉及已有 SPV')); const select=label?.querySelector('select'); if(!select) throw new Error('SPV selector missing'); select.value='不涉及'; select.dispatchEvent(new Event('change',{bubbles:true})); return true; })()`);
  await evaluate(`(() => { const input=Array.from(document.querySelectorAll('label')).find(x=>x.innerText.includes('企业已依据核心权益文件核对授权总量'))?.querySelector('input[type="checkbox"]'); if(!input) throw new Error('mapping confirmation missing'); input.click(); return true; })()`);
  await field('固定年利率（%）', '12');
  await field('付息频率', '每月付息');
  await field('投资者权益到期日', '2027-12-01');
  await capture('16-debt-right-form-1440');
  await press('保存权益草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await press('权益结构');
  await row('Dubai Business Bay Corporate Loan B');
  await press('完成权益检查');
  await capture('17-debt-right-ready-1440');
  const savedDebtRight = (await state()).instruments.find(row => row.assetId === savedDebt.id);
  if (savedDebtRight?.terms?.annualRate !== '12') throw new Error('F02 investor fixed rate not saved');
  await goto(BASE + await evaluate('location.pathname'));
  if ((await state()).instruments.find(row => row.id === savedDebtRight.id)?.terms?.annualRate !== '12') throw new Error('F02 investor fixed rate lost after reentry');
  await capture('17-debt-right-reentered-1440');
  await press('资产管理');
  await row('Dubai Business Bay Corporate Loan B');
  await press('新建该资产的 Offering');
  await field('Offering 名称', 'Dubai Business Bay 固定利率债权首期');
  await field('发行方预期回报', '发行方预期年化回报率');
  await field('年化下限 / 单值（%）', '8');
  await field('年化上限（%）', '10');
  await field('测算日期', '2026-11-28');
  await field('测算期间', '未来 12 个月');
  await field('收益及估值假设', '依据债务履约与现金流情景测算；合同利率与发行方预期回报分别披露。');
  await field('费用及税费处理', '按测算口径扣除相关费用和税费，实际金额以有效凭证为准。');
  await field('测算依据与文件引用', '以借款合同及现金流测算文件为参考；投资者应阅读公开风险文件。');
  await field('主要风险', '债务人违约与延期回款风险；预期回报不构成保证收益。');
  await field('投资者展示摘要', '单笔企业借款债权；投资者债权条款以对应协议为准');
  await field('主要发行风险', '债务人可能违约，债权本息可能无法按时收回。');
  await field('发行 Token 份数', '4000');
  await field('每 Token 价格 U', '100');
  await field('单笔最低认购金额 U', '1000');
  await uploadFiles();
  await publicFile('发行文件公开权限');
  await press('保存 Offering 草稿');
  await demo(); await demoStep('扫描当前待处理文件'); await closeDemo();
  await press('发行管理');
  await row('Dubai Business Bay Corporate Loan B');
  await press('确认发行并运行准入检查');
  await press('运行检查并确认');
  await capture('18-debt-offering-confirmed-1440');
  await press('进入发行准备');
  await press('重新检查七组条件');
  await click('label.field input[type="checkbox"]');
  await press('确认并发起发行');
  await demo(); await demoStep('执行已提交的 Sandbox 任务'); await press('记录或查询原任务结果'); await closeDemo();
  await press('返回 Offering 详情');
  await capture('19-debt-published-1440');
  await press('导出已发布披露数据 JSON');
  const debtDto = await evaluate("JSON.parse(localStorage.getItem('rwa-v11-joint-publications') || '[]')[0]?.dto");
  const debtFile = path.join(SHOTS, 'published-debt-v1.1.json');
  fs.writeFileSync(debtFile, JSON.stringify(debtDto, null, 2) + '\n');
  note({ stage: 'browser-export-debt', file: debtFile, source: debtDto.source, return: debtDto.return });
  if (debtDto.right.contractFixedAnnualRatePercent !== 12 || debtDto.return.minPercent !== 8 || debtDto.return.maxPercent !== 10 || debtDto.right.schedule.paymentFrequency !== '每月付息' || debtDto.right.schedule.maturityDate !== '2027-12-01') throw new Error('Debt fixed contractual terms and issuer expected return were conflated');
  const debtJointId = `${debtDto.issuer.slug}--${debtDto.source.offeringId}`;
  await goto(BASE + `/v/${debtDto.issuer.slug}/opportunities/${debtJointId}`);
  if (!(await evaluate("document.body.innerText.includes('12%')"))) throw new Error('V debt detail missing contract fixed rate');
  await checkPage('20-v-debt-contract-and-return', true);
  await goto(BASE + `/m/opportunities/${debtJointId}`);
  if (!(await evaluate("document.body.innerText.includes('页面或资产不可访问')"))) throw new Error('Debt appeared on M without independent listing');
  await checkPage('21-m-debt-before-listing', true);
  await goto(BASE + `/offerings/${debtDto.source.offeringId}`); await press('申请总投资者平台上架');
  await goto(BASE + '/test-console'); await clickText('批准并上架');
  await goto(BASE + `/m/opportunities/${debtJointId}`);
  if (!(await evaluate("document.body.innerText.includes('12%')"))) throw new Error('M debt detail missing contract fixed rate after listing');
  await checkPage('22-m-debt-after-listing', true);
  await goto(BASE + `/offerings/${debtDto.source.offeringId}`);
  await demo(); await field('Sandbox 测试日期', '2026-12-02'); await press('刷新 Sandbox 认购窗口'); await closeDemo();
  await goto(BASE + `/v/${debtDto.issuer.slug}/account`);
  await setInput('#account-email', 'bob.debt@example.test'); await clickText('获取验证码');
  await setInput('#account-code', '246810'); await click('label.check-row input[type="checkbox"]'); await clickText('验证并登录');
  await goto(BASE + `/v/${debtDto.issuer.slug}/account/kyc`); await clickText('提交身份认证申请');
  await goto(BASE + '/test-console');
  await evaluate("(() => { for(const label of ['审核通过','钱包就绪']) { const card=Array.from(document.querySelectorAll('.card')).find(row=>row.querySelector('h3')?.textContent==='bob.debt@example.test'); const button=Array.from(card?.querySelectorAll('button')||[]).find(row=>row.textContent===label); if(!button||button.disabled) throw new Error('Bob result unavailable: '+label); button.click(); } return true; })()");
  await goto(BASE + `/v/${debtDto.issuer.slug}/subscribe/${debtJointId}/quote`);
  await setInput('#quantity', '2000');
  await clickText('核对法律文件 →'); await sleep(350);
  const debtDocCount = await evaluate("document.querySelectorAll('.legal-doc > button').length");
  if (debtDocCount < 2) throw new Error('Debt disclosure documents missing');
  for (let i = 0; i < debtDocCount; i++) {
    await evaluate(`document.querySelectorAll('.legal-doc > button')[${i}].click()`); await sleep(150);
    await evaluate(`document.querySelectorAll('.legal-doc')[${i}].querySelector('.legal-body input[type=checkbox]').click()`); await sleep(150);
  }
  await press('确认已读文件并创建待付款订单 →'); await sleep(400);
  const debtOrder = await evaluate("(() => { for(const key of Object.keys(localStorage)) { if(!key.startsWith('rwa-mock-order:')) continue; const order=JSON.parse(localStorage.getItem(key)); if(order.channelPath==='/v/dubai-debt-b') return order; } return null; })()");
  if (!debtOrder || debtOrder.sourcePublicationId !== debtDto.source.publicationId || debtOrder.units !== 2000 || debtOrder.amountCents !== 20000000) throw new Error('Debt V order not bound to exact publication and half issuance');
  await click('label.check-row input[type="checkbox"]'); await press('记录 USDT 付款请求 →'); await sleep(400);
  await resolveOrderViaConsole(debtOrder.id, BASE + `/v/${debtDto.issuer.slug}/subscribe/${debtJointId}/progress`);
  await checkPage('23-v-debt-order-fulfilled', true);
  await goto(BASE + '/issuer'); await sleep(600);
  const debtIssuerOrder = (await state()).orders.find(row => row.requestKey === debtOrder.requestId);
  if (!debtIssuerOrder || debtIssuerOrder.status !== '已完成' || debtIssuerOrder.requested !== 2000) throw new Error('Debt V order did not return to Issuer');
  note({ stage: 'debt-v-order-returned', issuerOrderId: debtIssuerOrder.id, investorOrderId: debtOrder.id, tokens: 2000, amountU: 200000 });
  await checkPage('24-issuer-debt-order-returned', true);
  await goto(BASE + '/m/account');
  await setInput('#account-email', 'dana.debt@example.test'); await clickText('获取验证码');
  await setInput('#account-code', '246810'); await click('label.check-row input[type="checkbox"]'); await clickText('验证并登录');
  await goto(BASE + '/m/account/kyc'); await clickText('提交身份认证申请');
  await goto(BASE + '/test-console');
  await evaluate("(() => { for(const label of ['审核通过','钱包就绪']) { const card=Array.from(document.querySelectorAll('.card')).find(row=>row.querySelector('h3')?.textContent==='dana.debt@example.test'); const button=Array.from(card?.querySelectorAll('button')||[]).find(row=>row.textContent===label); if(!button||button.disabled) throw new Error('Dana result unavailable: '+label); button.click(); } return true; })()");
  await goto(BASE + `/m/subscribe/${debtJointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售 2000')"))) throw new Error('M debt capacity did not include V order');
  await setInput('#quantity', '2000');
  await clickText('核对法律文件 →'); await sleep(350);
  const mDebtDocCount = await evaluate("document.querySelectorAll('.legal-doc > button').length");
  if (mDebtDocCount < 2) throw new Error('M debt disclosure documents missing');
  for (let i = 0; i < mDebtDocCount; i++) {
    await evaluate(`document.querySelectorAll('.legal-doc > button')[${i}].click()`); await sleep(150);
    await evaluate(`document.querySelectorAll('.legal-doc')[${i}].querySelector('.legal-body input[type=checkbox]').click()`); await sleep(150);
  }
  await press('确认已读文件并创建待付款订单 →'); await sleep(400);
  const mDebtOrder = await evaluate("(() => { for(const key of Object.keys(localStorage)) { if(!key.startsWith('rwa-mock-order:')) continue; const order=JSON.parse(localStorage.getItem(key)); if(order.channelPath==='/m') return order; } return null; })()");
  if (!mDebtOrder || mDebtOrder.sourcePublicationId !== debtDto.source.publicationId || mDebtOrder.units !== 2000 || mDebtOrder.amountCents !== 20000000) throw new Error('Debt M order not bound to same publication');
  await click('label.check-row input[type="checkbox"]'); await press('记录 USDT 付款请求 →'); await sleep(400);
  await resolveOrderViaConsole(mDebtOrder.id, BASE + `/m/subscribe/${debtJointId}/progress`);
  await checkPage('25-m-debt-order-fulfilled', true);
  await goto(BASE + `/v/${debtDto.issuer.slug}/subscribe/${debtJointId}/quote`);
  if (!(await evaluate("document.body.innerText.includes('当前可售容量不足')"))) throw new Error('V debt did not block new order after M exhausted shared capacity');
  await checkPage('26-v-debt-shared-capacity', true);
  await goto(BASE + '/issuer'); await sleep(600);
  const afterDebtOrders = await state();
  const returnedMDebt = afterDebtOrders.orders.find(row => row.requestKey === mDebtOrder.requestId);
  if (!returnedMDebt || returnedMDebt.status !== '已完成' || returnedMDebt.requested !== 2000 || afterDebtOrders.holders.length !== 2 || afterDebtOrders.holders.reduce((sum, row) => sum + row.rights, 0) !== 400000) throw new Error('Debt M order did not return to Issuer as second legal holder');
  note({ stage: 'debt-two-channel-orders', vOrderId: debtIssuerOrder.id, mOrderId: returnedMDebt.id, holders: afterDebtOrders.holders.map(row => ({ id: row.id, orderId: row.orderId, tokens: row.tokens, rights: row.rights })) });
  await checkPage('27-issuer-debt-two-holders', true);
  await press('收益与分配'); await press('存续管理');
  await press('生成债权付息计划');
  const scheduleState = await state();
  const debtSchedule = scheduleState.debtSchedules.find(row => row.offeringId === debtDto.source.offeringId);
  const firstCoupon = scheduleState.debtInterestEvents.find(row => row.offeringId === debtDto.source.offeringId && row.period === '2026-12');
  if (!debtSchedule || !firstCoupon || debtSchedule.principal !== 400000 || debtSchedule.annualRate !== 12 || firstCoupon.days !== 31 || firstCoupon.dueDate !== '2027-01-01') throw new Error('Actual/365 Fixed debt schedule did not match approved fixed terms');
  note({ stage: 'debt-fixed-interest-schedule', scheduleId: debtSchedule.id, principal: debtSchedule.principal, annualRate: debtSchedule.annualRate, firstEvent: firstCoupon, count: scheduleState.debtInterestEvents.length });
  await checkPage('28-debt-actual365-schedule', true);
  await demo();
  await field('Sandbox 测试日期', '2027-01-01'); await press('刷新 Sandbox 认购窗口');
  await field('持有人快照 Record Date', firstCoupon.recordDate);
  await demoStep('固定持有人快照'); await closeDemo();
  if ((await state()).holderSnapshots.find(row => row.recordDate === firstCoupon.recordDate)?.lines.length !== 2) throw new Error('Debt first coupon holder snapshot did not include both investors');
  await press('创建月息批次');
  await checkPage('29-debt-first-coupon-preview', true);
  await click('.drawer .create-form button');
  const interestBatch = (await state()).distributions.find(row => row.interestEventId === firstCoupon.id);
  if (!interestBatch || interestBatch.gross !== firstCoupon.amount || interestBatch.items.length !== 2 || interestBatch.interestDays !== 31) throw new Error('First debt interest batch did not use schedule and fixed holder snapshot');
  await press('收益分配'); await row(interestBatch.id);
  await press('确认合法批次'); await press('确认分配批次');
  await demo(); await demoStep('模拟收益 / 本金支付'); await demoStep('模拟收益 / 本金支付'); await closeDemo();
  const paidDebtInterest = await state();
  if (paidDebtInterest.distributions.find(row => row.id === interestBatch.id)?.paymentStatus !== '支付完成' || paidDebtInterest.investorIncomes.length !== 2) throw new Error('Debt first coupon did not pay both actual holders');
  note({ stage: 'debt-first-coupon-paid', eventId: firstCoupon.id, batchId: interestBatch.id, grossU: interestBatch.gross, lines: paidDebtInterest.distributions.find(row => row.id === interestBatch.id)?.items, payments: paidDebtInterest.distributionPayments.map(row => ({ id: row.id, amount: row.amount, status: row.status })) });
  await checkPage('30-debt-first-coupon-paid', true);
  await goto(BASE + `/v/${debtDto.issuer.slug}/investments?tab=returns`);
  if (!(await evaluate("document.body.innerText.includes('2,038.356165')"))) throw new Error('V debt interest lost six-decimal Issuer allocation');
  await checkPage('31-v-debt-interest-precise', true);
  await goto(BASE + '/m/investments?tab=returns');
  if (!(await evaluate("document.body.innerText.includes('2,038.356164')"))) throw new Error('M debt interest lost six-decimal Issuer allocation');
  await checkPage('32-m-debt-interest-precise', true);
  await goto(BASE + '/issuer');
  await demo(); await field('Sandbox 测试日期', debtSchedule.maturityDate); await press('刷新 Sandbox 认购窗口'); await closeDemo();
  await press('收益与分配'); await press('存续管理');
  for (const coupon of scheduleState.debtInterestEvents.filter(row => row.id !== firstCoupon.id)) {
    await demo(); await field('持有人快照 Record Date', coupon.recordDate); await demoStep('固定持有人快照'); await closeDemo();
    const opened = await evaluate(`(() => { const row=Array.from(document.querySelectorAll('tr')).find(tr=>tr.innerText.includes(${JSON.stringify(coupon.period)}) && Array.from(tr.querySelectorAll('button')).some(button=>button.innerText.trim()==='创建月息批次')); const button=Array.from(row?.querySelectorAll('button')||[]).find(item=>item.innerText.trim()==='创建月息批次'); if(!button)return false; button.click(); return true; })()`);
    if (!opened) throw new Error('Missing Issuer monthly interest action for ' + coupon.period);
    await sleep(220); await click('.drawer .create-form button');
    const batch = (await state()).distributions.find(row => row.interestEventId === coupon.id);
    if (!batch || batch.gross !== coupon.amount) throw new Error('Monthly interest batch failed for ' + coupon.period);
    await press('收益分配'); await row(batch.id);
    await press('确认合法批次'); await press('确认分配批次');
    await demo(); await demoStep('模拟收益 / 本金支付'); await demoStep('模拟收益 / 本金支付'); await closeDemo();
    if ((await state()).distributions.find(row => row.id === batch.id)?.paymentStatus !== '支付完成') throw new Error('Monthly interest not fully paid for ' + coupon.period);
    await press('存续管理');
  }
  const allCouponState = await state();
  if (allCouponState.distributions.filter(row => row.eventType === '债权利息' && row.paymentStatus === '支付完成').length !== 12 || allCouponState.investorIncomes.length !== 24) throw new Error('Not all 12 monthly coupons reached both holders');
  note({ stage: 'debt-all-12-coupons-paid', scheduleId: debtSchedule.id, batches: 12, holderPayments: allCouponState.investorIncomes.length, totalInterestU: allCouponState.distributions.filter(row => row.eventType === '债权利息').reduce((sum, row) => sum + row.gross, 0) });
  await checkPage('33-debt-all-coupons-paid', true);
  await demo(); await field('持有人快照 Record Date', debtSchedule.maturityDate); await demoStep('固定持有人快照'); await closeDemo();
  await press('到期与退出'); await press('创建到期本金偿还批次');
  await checkPage('34-debt-principal-preview', true);
  await click('.drawer .create-form button');
  const principalBatch = (await state()).distributions.find(row => row.eventType === '债权本金');
  if (!principalBatch || principalBatch.gross !== 400000 || principalBatch.items.length !== 2 || principalBatch.items.some(row => row.amount !== 200000)) throw new Error('Principal batch not based on explicit legal schedule and full holder registry');
  await press('收益分配'); await row(principalBatch.id);
  await press('确认合法批次'); await press('确认分配批次');
  await demo(); await demoStep('模拟收益 / 本金支付'); await demoStep('模拟收益 / 本金支付'); await closeDemo();
  const afterPrincipal = await state();
  if (afterPrincipal.distributions.find(row => row.id === principalBatch.id)?.paymentStatus !== '支付完成' || afterPrincipal.investorIncomes.length !== 24) throw new Error('Principal payment failed or leaked into income totals');
  note({ stage: 'debt-principal-paid', batchId: principalBatch.id, grossU: principalBatch.gross, payments: afterPrincipal.distributionPayments.filter(row => row.batchId === principalBatch.id).map(row => ({ id: row.id, holderId: row.holderId, amount: row.amount, status: row.status })) });
  await checkPage('35-debt-principal-paid', true);
  await demo(); await demoStep('更新清偿后模拟持有人登记'); await demoStep('模拟到期 Token 处置'); await demoStep('确认 Sandbox 债权清偿完成'); await closeDemo();
  const debtComplete = await state();
  if (debtComplete.debtCompletions.length !== 1 || debtComplete.holders.some(row => row.registration !== '模拟已清偿')) throw new Error('Debt completion did not settle legal registry and tokens');
  note({ stage: 'debt-completion', completionId: debtComplete.debtCompletions[0].id, holders: debtComplete.holders.map(row => ({ id: row.id, registration: row.registration, rights: row.rights, tokens: row.tokens })), tokenOperations: debtComplete.tokens.length });
  await checkPage('36-debt-complete', true);
  const debtProjection = await evaluate("JSON.parse(localStorage.getItem('rwa-v11-joint-income') || '[]')");
  if (debtProjection.length !== 26 || debtProjection.filter(row => row.kind === 'interest').length !== 24 || debtProjection.filter(row => row.kind === 'principal').length !== 2) throw new Error('Debt projection did not keep 24 income entries and 2 separate principal entries');
  const interestDisplay = {};
  for (const original of [debtOrder, mDebtOrder]) {
    const entries = debtProjection.filter(row => row.requestId === original.requestId);
    const coupons = entries.filter(row => row.kind === 'interest');
    const principal = entries.filter(row => row.kind === 'principal');
    if (coupons.length !== 12 || principal.length !== 1 || principal[0].amountU !== 200000 || principal[0].principalBasisU !== 200000 ||
      principal[0].principalBasisId !== debtSchedule.id) throw new Error('Debt projection mismatch for ' + original.channelPath);
    interestDisplay[original.channelPath] = (Math.round(coupons.reduce((sum, row) => sum + row.amountU, 0) * 1e6) / 1e6).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 6 }) + ' U';
  }
  note({ stage: 'debt-investor-projection', rows: debtProjection.length, incomeRows: 24, principalRows: 2, vOrderId: debtOrder.id, mOrderId: mDebtOrder.id, interestDisplay });
  await goto(BASE + `/v/${debtDto.issuer.slug}/investments?tab=returns`);
  if (!(await evaluate(`(() => { const text=document.body.innerText; return text.includes(${JSON.stringify(interestDisplay[debtOrder.channelPath])}) && text.includes('200,000.00 U') && text.includes('发行企业固定债权计划与持有人快照') && text.includes('剩余本金'); })()`))) throw new Error('V debt income/principal summary did not reconcile');
  await checkPage('37-v-debt-principal-and-interest', true);
  await goto(BASE + '/m/investments?tab=returns');
  if (!(await evaluate(`(() => { const text=document.body.innerText; return text.includes(${JSON.stringify(interestDisplay[mDebtOrder.channelPath])}) && text.includes('200,000.00 U') && text.includes('发行企业固定债权计划与持有人快照') && text.includes('剩余本金'); })()`))) throw new Error('M debt income/principal summary did not reconcile');
  await checkPage('38-m-debt-principal-and-interest', true);
  }
  }
} catch (error) {
  note({ error: String(error), pageText: await evaluate('document.body.innerText.slice(-1600)').catch(() => '') });
  await shot('failure', true).catch(() => {});
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(F01, 'run-log.json'), JSON.stringify({ log: f02LogStart === null ? log : log.slice(0, f02LogStart), pages: f02PageStart === null ? pages : pages.slice(0, f02PageStart) }, null, 2));
  if (!TARGETED) fs.writeFileSync(path.join(F02, 'run-log.json'), JSON.stringify({ log: f02LogStart === null ? [] : log.slice(f02LogStart), pages: f02PageStart === null ? [] : pages.slice(f02PageStart) }, null, 2));
  socket.close();
  chrome.kill();
}
