// S04 audit evidence only: isolated Chrome, official pages, and test console preparation.
// No business state is written directly; this script does not publish or submit an Offering.
import fs from 'node:fs';
import path from 'node:path';
import { openBrowser, issuerRoot } from './s02-s03-browser-kit.mjs';
import { startTestCenter } from './s03-test-host.mjs';

const out = path.join(issuerRoot, 'docs/V1.1/evidence/S04-20261203', `chrome-${Date.now()}`);
const center = await startTestCenter({ enabled: true });
const browser = await openBrowser(out, { base: center.scenes[0].origin, allowedOrigins: center.scenes.map(s => s.origin) });
const checks = [];
let failure;
const origin = kind => center.scenes.find(s => s.kind === kind).origin;
const visit = (kind, route) => browser.goto(origin(kind) + route);
const check = (name, actual, expected) => checks.push({ name, expected, actual, result: actual === expected ? 'PASS' : 'FAIL' });
try {
  await browser.width(1440);
  for (const [kind, label, company, asset] of [
    ['residential', '准备住宅关联资料', 'Dubai Property A LLC', 'Dubai Marina Residence A'],
    ['debt', '准备债权关联资料', 'Dubai Debt B LLC', 'Dubai Business Bay Corporate Loan B'],
  ]) {
    await visit(kind, `/test-console?session=${center.token}`);
    await browser.press('启用联合测试');
    await browser.press(label);
    const consolePage = await browser.capture(`${kind}-01-test-console`);
    check(`${kind} console scenario`, consolePage.text.includes(company), true);
    await visit(kind, '/company');
    const companyPage = await browser.capture(`${kind}-02-company`);
    check(`${kind} official company`, companyPage.text.includes(company), true);
    check(`${kind} official no test entry`, companyPage.buttons.some(x => /演示控制台|测试控制台/.test(x.text)), false);
    await visit(kind, '/assets');
    const assetsPage = await browser.capture(`${kind}-03-assets`);
    check(`${kind} official KYB gate before approval`, assetsPage.text.includes('企业准入'), true);
    await visit(kind, '/assets/' + (kind === 'debt' ? 'AST-DXB-DEBT-B-20261201' : 'AST-DXB-PROPERTY-A-20261201'));
    const detailPage = await browser.capture(`${kind}-04-asset-detail`);
    check(`${kind} asset detail`, detailPage.text.includes(asset), true);
  }
  const routes = ['/', '/assets', '/assets?tab=权益结构', '/assets?tab=发行管理', '/portal', '/investors', '/investors?tab=认购订单', '/investors?tab=持有人管理', '/funds', '/token', '/revenue', '/revenue?tab=收益分配', '/revenue?tab=到期与退出', '/reports', '/company?tab=钱包管理', '/company?tab=套餐订阅'];
  for (const route of routes) {
    await visit('debt', route);
    const page = await browser.evaluate(`({url:location.href,heading:document.querySelector('main h1')?.textContent?.trim()||'',text:document.body.innerText,overflow:document.documentElement.scrollWidth>innerWidth})`);
    const gated = page.text.includes('企业准入');
    checks.push({ name: `debt route ${route}`, result: page.heading || gated || route === '/' ? 'PASS' : 'FAIL', heading: page.heading, gated, overflow: page.overflow, empty: page.text.includes('暂无') });
  }
  await visit('debt', '/portal');
  await browser.capture('debt-05-portal-boundary');
} catch (error) {
  failure = error.stack || String(error);
  process.exitCode = 1;
} finally {
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({
    date: '2026-12-03', scope: 'S04 independent Chrome 1440x1000 preflight and route evidence',
    codeHead: '8a7684cb4851e8526e86943d18e0b89845465ca1',
    status: failure || checks.some(x => x.result === 'FAIL') ? 'FAIL' : 'PASS',
    failure, checks, pages: browser.pages, consoleErrors: browser.errors,
    requests: browser.requests.filter(x => !x.includes('session=')),
    steps: browser.steps.map(x => ({ ...x, url: x.url?.replace(/session=[a-f0-9]{64}/, 'session=REDACTED') })),
    note: 'Data preparation only through isolated test console; official page business actions are documented separately in the S04 browser acceptance report.',
  }, null, 2));
  await browser.close();
  await center.close();
  console.log(JSON.stringify({ out, checks: checks.length, failure: failure || null }));
}
