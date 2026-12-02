import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { openBrowser, issuerRoot, vmRoot } from './s02-s03-browser-kit.mjs';

const out = path.join(issuerRoot, 'docs/V1.1/evidence/S02-20261202', `chrome-${Date.now()}`);
const browser = await openBrowser(out);
const violations = [];
let failure;
const banned = /\bMock\b|\bDemo\b|演示环境|测试环境|测试控制台|模拟订单|测试数据|内部调试|开发者|Figma Make App|本机|本地示例|M Listing|Sandbox|演示案例|（演示）/i;
const check = async (name, route) => {
  await browser.goto(route);
  const page = await browser.capture(name);
  if (page.overflow) violations.push({ name, type: 'overflow', route });
  const matches = page.text.split('\n').filter(line => banned.test(line));
  if (matches.length) violations.push({ name, type: 'copy', route, matches });
  const controls = page.buttons.filter(item => /演示控制台|载入演示|模拟|测试控制/.test(item.text) || /\/demo|\?test=1|test-console/.test(item.href || ''));
  if (controls.length) violations.push({ name, type: 'entry', route, controls });
  return page;
};
try {
  await browser.width(1440);
  const first = await check('issuer-empty-home', '/issuer');
  assert.match(first.text, /Free|企业/);
  const state = JSON.parse(fs.readFileSync(path.join(issuerRoot, 'docs/V1.1/evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/final-state.json'), 'utf8'));
  await browser.evaluate(`localStorage.setItem('rwa-issuer-state-v4',${JSON.stringify(JSON.stringify(state))});`);
  for (const [name, route] of [
    ['issuer-home', '/issuer'], ['issuer-assets', '/assets'], ['issuer-company', '/company'], ['issuer-portal', '/portal'],
    ['issuer-residential-readiness', '/issuance-readiness/OFF-3001'], ['issuer-debt-readiness', '/issuance-readiness/OFF-3002'],
    ['issuer-offering', '/offerings/OFF-3001'], ['issuer-income', '/revenue'], ['issuer-records', '/reports'],
  ]) await check(name, route);
  for (const channel of ['/v/harbor', '/m']) {
    const slug = channel === '/m' ? 'm' : 'v';
    for (const [name, route] of [
      ['home', ''], ['list', '/opportunities'], ['detail', '/opportunities/residence-01'],
      ['company', '/issuers/harbor'], ['account', '/account'], ['support', '/support'],
      ['messages-empty', '/messages'], ['disclosures', '/disclosures'],
      ['missing-file', '/disclosures/residence-01/0'],
    ]) await check(slug + '-' + name, channel + route);
  }
  await check('v-debt-detail', '/v/cedar/opportunities/debt-01');
  await check('v-template-detail', '/v/harbor/opportunities/office-01');
  for (const step of ['quote', 'documents', 'payment', 'progress']) {
    const page = await check('m-subscribe-' + step, '/m/subscribe/residence-01/' + step);
    assert.match(page.text, /暂不能|暂未开放|暂不可用/);
    assert.equal(page.buttons.filter(x => x.href?.startsWith('/m/subscribe/residence-01/')).length >= 4, true);
  }
  // Page-state fixtures through existing business functions, not evidence of a real service or full transaction.
  const load = name => import(pathToFileURL(path.join(vmRoot, 'apps/investor-portal/src', name)).href);
  const { newAccount, withMpcResult, accountKey, activeAccountKey } = await load('account.ts');
  const { createOrder, beginPayment, resolvePayment, advanceFulfillment, orderKey } = await load('subscription.ts');
  const { ownHoldings, createDemoDistribution, applyDemoDistributionState, distributionKey } = await load('postInvestment.ts');
  const stamp = new Date().toISOString(), now = Date.now();
  const channels = [{ kind: 'm' }, { kind: 'v', issuerSlug: 'harbor' }];
  for (const c of channels) {
    const scope = c.kind === 'm' ? '/m' : '/v/harbor';
    const account = withMpcResult({ ...newAccount(c, 's02@example.test', stamp, 's02-wallet-' + c.kind), kyc: 'approved' }, 'ready', '0x1111111111111111111111111111111111111111');
    const offering = { id: 'residence-01', issuerId: 'harbor', issuerSlug: 'harbor', issuerName: '海岚资产', title: '住宅收益计划', category: '住宅物业', right: '收益参与权', status: '认购中', listing: 'active', priceCents: 10000, minimumCents: 100000, maxUnits: 500, availableUnits: 500, documents: [{ name: '权益文件', version: 'v1' }], terms: [] };
    let order = createOrder(offering, account, c, 10, 'S02-ORDER-' + c.kind, [], now, true).order;
    order = beginPayment(order, account.mpcAddress, account.mpcAddress, stamp).order;
    order = resolvePayment(order, 'matched', stamp);
    for (let i = 0; i < 3; i++) order = advanceFulfillment(order, stamp);
    const holding = ownHoldings([order], account, c, [offering])[0];
    let event = createDemoDistribution(account, c, holding, 'participation', 'claim', 1000, 0, stamp, 'S02-INCOME-' + c.kind).item;
    for (const state of ['confirmed', 'funded', 'claimable']) event = applyDemoDistributionState(event, state, stamp);
    const local = { [accountKey(c, account.email)]: JSON.stringify(account), [orderKey(order.id)]: JSON.stringify(order), [distributionKey(event.id)]: JSON.stringify(event) };
    await browser.evaluate(`Object.entries(${JSON.stringify(local)}).forEach(([key,value])=>localStorage.setItem(key,value));sessionStorage.setItem(${JSON.stringify(activeAccountKey(c))},${JSON.stringify(account.email)});`);
    for (const [name, route] of [
      ['account-kyc', '/account/kyc'], ['account-wallets', '/account/wallets'],
      ['orders', '/investments?tab=orders'], ['order-detail', '/investments/orders/' + encodeURIComponent(order.id)],
      ['holdings', '/investments?tab=holdings'], ['holding-detail', '/investments/holdings/' + encodeURIComponent(order.id)],
      ['income', '/investments?tab=returns'], ['claim-detail', '/investments/returns/' + encodeURIComponent(event.id)],
      ['messages', '/messages'], ['tickets', '/account/tickets'],
    ]) await check(c.kind + '-' + name, scope + route);
  }
  for (const width of [1280, 1920]) {
    await browser.width(width);
    for (const [name, route] of [
      ['issuer-home', '/issuer'], ['issuer-readiness', '/issuance-readiness/OFF-3001'],
      ['v-home', '/v/harbor'], ['m-home', '/m'], ['m-detail', '/m/opportunities/residence-01'],
      ['m-orders', '/m/investments?tab=orders'], ['m-income', '/m/investments?tab=returns'], ['m-disclosures', '/m/disclosures'],
    ]) await check(name + '-' + width, route);
  }
  assert.equal(violations.length, 0, JSON.stringify(violations));
  assert.equal(browser.errors.length, 0, JSON.stringify(browser.errors));
} catch (error) { failure = error.stack; process.exitCode = 1; console.error(failure); }
finally {
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({
    status: failure ? 'FAIL' : 'PASS', failure, violations, pages: browser.pages, errors: browser.errors, steps: browser.steps,
    externalRequests: browser.requests.filter(url => !url.startsWith(browser.base) && !/^(data|blob):/.test(url)),
    scope: 'S02 changed pages, page-state fixtures; not S04 or production service validation',
  }, null, 2));
  await browser.close();
  console.log(JSON.stringify({ out, status: failure ? 'FAIL' : 'PASS', pages: browser.pages.length, violations: violations.length, errors: browser.errors.length }));
}
