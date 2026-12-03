const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');

const out = __dirname;
const issuerRoot = path.resolve(out, '../../../../../../s04a-issuer-fix');
const vmRoot = 'C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS';
const profile = path.join(out, 'recovery-profile');

(async () => {
  const { startTestCenter } = await import(pathToFileURL(path.resolve(out, '../../s06-test-host.mjs')).href);
  const center = await startTestCenter({
    enabled: true,
    issuerDist: path.join(issuerRoot, 'apps/issuer/dist'),
    vmDist: path.join(vmRoot, '.audit-build/vm'),
    residentialPort: 51141,
  });
  let browser;
  const result = { chrome: null, origin: center.scenes[0].origin, actions: [], consoleErrors: [], failedRequests: [] };
  try {
    browser = await chromium.launchPersistentContext(profile, {
      channel: 'chrome', headless: true, viewport: { width: 1440, height: 1000 },
      args: ['--no-first-run', '--no-default-browser-check'], acceptDownloads: true,
    });
    result.chrome = browser.browser().version();
    const page = browser.pages()[0] || await browser.newPage();
    page.on('console', m => { if (m.type() === 'error') result.consoleErrors.push(m.text()); });
    page.on('requestfailed', r => result.failedRequests.push({ url: r.url(), error: r.failure()?.errorText }));
    await page.goto(center.launch);
    result.actions.push({ step: 'open-original-console', url: page.url().split('?')[0] });
    await page.screenshot({ path: path.join(out, '01-recovery-console.png'), fullPage: true });
    const body = await page.locator('body').innerText();
    result.actions.push({ step: 'inspect-publication-card', hasOffering: body.includes('Dubai Marina A 住宅收益参与发行 03'), excerpt: body.slice(body.indexOf('已发布项目及独立 M Listing 决议'), body.indexOf('投资者服务模拟结果')) });
    if (!body.includes('Dubai Marina A 住宅收益参与发行 03')) throw Error('Original residential Offering is absent from visible test console');
    await page.goto(center.scenes[0].origin + '/assets');
    await page.getByRole('button', { name: '发行管理' }).click();
    await page.getByText('Dubai Marina A 住宅收益参与发行 03').first().click();
    await page.getByRole('button', { name: '进入发行准备' }).click();
    await page.getByText('PUB-OFF-3001').first().waitFor({ timeout: 10000 });
    const readiness = await page.locator('body').innerText();
    result.actions.push({ step: 'inspect-original-issuer-publication', url: page.url(), hasPublication: readiness.includes('PUB-OFF-3001'), excerpt: readiness.slice(-1000) });
    await page.screenshot({ path: path.join(out, '02-recovery-issuer-publication.png'), fullPage: true });
    if (!readiness.includes('PUB-OFF-3001')) throw Error('Original Issuer page does not show PUB-OFF-3001: ' + JSON.stringify(result.consoleErrors.slice(-3)));
    await page.goto(center.scenes[0].origin + '/test-console');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: '导出 JSON' }).click();
    const download = await downloadPromise;
    const saved = path.join(out, 'residential-export.json');
    await download.saveAs(saved);
    result.actions.push({ step: 'visible-ui-export', file: path.basename(saved), bytes: fs.statSync(saved).size });
    fs.writeFileSync(path.join(out, 'recovery-result.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify({ ok: true, chrome: result.chrome, origin: result.origin, exportBytes: fs.statSync(saved).size }));
  } finally {
    if (browser) await browser.close();
    await center.close();
    fs.writeFileSync(path.join(out, 'recovery-result.json'), JSON.stringify(result, null, 2));
  }
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
