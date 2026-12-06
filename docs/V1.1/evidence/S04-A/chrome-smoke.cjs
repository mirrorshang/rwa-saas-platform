const { chromium } = require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const out = __dirname;
  const browser = await chromium.launch({ headless: false, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--no-first-run', '--no-default-browser-check'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = [], failedRequests = [], checks = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', r => failedRequests.push({ url: r.url(), reason: r.failure()?.errorText }));
  try {
    await page.goto('http://127.0.0.1:61804/');
    checks.push({ name: 'Issuer 首页渲染', pass: await page.getByRole('button', { name: '创建并认证企业' }).isVisible() });
    await page.screenshot({ path: path.join(out, 'S04-A-01-home.png'), fullPage: true });
    await page.getByRole('button', { name: '资产与发行' }).click();
    checks.push({ name: '正式页面企业准入门控', pass: (await page.locator('body').innerText()).includes('企业准入') });
    await page.screenshot({ path: path.join(out, 'S04-A-02-gate.png'), fullPage: true });
    console.log(JSON.stringify({ checks, errors, failedRequests, url: page.url() }, null, 2));
  } finally {
    fs.writeFileSync(path.join(out, 'chrome-smoke-result.json'), JSON.stringify({ checks, errors, failedRequests }, null, 2));
    await browser.close();
  }
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
