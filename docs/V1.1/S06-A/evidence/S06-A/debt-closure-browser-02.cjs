const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { pathToFileURL } = require('node:url');
const { chromium } = require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');

const out = __dirname;
const issuerRoot = path.resolve(out, '../../../../../../s06a-debt-closure-remediation');
const vmRoot = 'C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS';
const exportPath = path.join(out, 'residential-export.json');
const profile = path.join(out, 'chrome-profile-s06a-02');
const sessionFile = path.join(out, 'debt-closure-session-02.json');
const result = fs.existsSync(sessionFile)
  ? JSON.parse(fs.readFileSync(sessionFile, 'utf8'))
  : { environment: {}, actions: [], consoleErrors: [], failedRequests: [], httpErrors: [] };
const safe = s => String(s).replace(/session=[a-f0-9]{64}/gi, 'session=REDACTED');
let center, context, page;
const save = () => fs.writeFileSync(path.join(out, 'debt-closure-session-02.json'), JSON.stringify(result, null, 2));
const state = async () => ({ url: safe(page.url()), text: (await page.locator('body').innerText()).slice(0, 30000),
  frameText: page.url().endsWith('/test-console') && await page.locator('#center-module').isVisible().catch(() => false)
    ? (await page.frameLocator('#center-module').locator('body').innerText().catch(() => '')).slice(0, 30000) : '' });
const record = async (step, extra = {}) => {
  const item = { at: new Date().toISOString(), step, ...extra, state: await state() };
  result.actions.push(item); save();
  return item;
};

(async () => {
  const { startTestCenter } = await import(pathToFileURL(path.resolve(out, '../../s06a-test-host.mjs')).href);
  center = await startTestCenter({
    enabled: true, issuerDist: path.join(issuerRoot, 'apps/issuer/dist'),
    vmDist: path.join(vmRoot, '.audit-build/vm'), residentialPort: 57688, debtPort: 60196,
  });
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome', headless: true, viewport: { width: 1440, height: 1000 },
    args: ['--no-first-run', '--no-default-browser-check'], acceptDownloads: true,
  });
  page = context.pages()[0] || await context.newPage();
  page.on('console', m => { if (m.type() === 'error') result.consoleErrors.push({ at: new Date().toISOString(), text: m.text() }); });
  page.on('requestfailed', r => result.failedRequests.push({ at: new Date().toISOString(), url: safe(r.url()), error: r.failure()?.errorText }));
  page.on('response', r => { if (r.status() >= 400) result.httpErrors.push({ at: new Date().toISOString(), status: r.status(), url: safe(r.url()) }); });
  result.environment = { chrome: context.browser().version(), executable: 'C:/Program Files/Google/Chrome/Application/chrome.exe', channel: 'chrome', headless: true, profile, scenes: center.scenes, issuerBusinessCommit: 'S06A-working-tree', vmBusinessCommit: '30e3468ab19a1f709dc128f2b8246dce53865a42' };
  await page.goto(center.launch);
  await record('resume-existing-isolated-profile');
  console.log(JSON.stringify({ ready: true, chrome: result.environment.chrome, scenes: center.scenes, resumed: true }));

  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  for await (const line of rl) {
    let cmd;
    try { cmd = JSON.parse(line); } catch { console.log(JSON.stringify({ ok: false, error: 'Invalid JSON command' })); continue; }
    try {
      if (cmd.op === 'close') { await record('close'); await context.close(); await center.close(); console.log(JSON.stringify({ closed: true })); process.exit(0); }
      if (cmd.op === 'goto') {
        const url = cmd.url.replace(/\{(residential|debt|operations|exceptions)\}/g, (_, kind) => center.scenes.find(s => s.kind === kind).origin);
        await page.goto(url);
      }
      if (cmd.op === 'scene') await page.goto(center.scenes.find(s => s.kind === cmd.kind).origin + '/test-console?session=' + center.token);
      if (cmd.op === 'role') await page.getByRole(cmd.role, { name: cmd.name, exact: cmd.exact ?? true }).click({ timeout: cmd.timeout || 10000 });
      if (cmd.op === 'frameRole') await page.frameLocator('#center-module').getByRole(cmd.role, { name: cmd.name, exact: cmd.exact ?? true }).click({ timeout: cmd.timeout || 10000 });
      if (cmd.op === 'click') await page.locator(cmd.selector).click({ timeout: cmd.timeout || 10000 });
      if (cmd.op === 'frameClick') await page.frameLocator('#center-module').locator(cmd.selector).click({ timeout: cmd.timeout || 10000 });
      if (cmd.op === 'fill') await page.getByLabel(cmd.label, { exact: cmd.exact ?? true }).fill(cmd.value, { timeout: 10000 });
      if (cmd.op === 'frameFill') await page.frameLocator('#center-module').getByLabel(cmd.label, { exact: cmd.exact ?? true }).fill(cmd.value, { timeout: 10000 });
      if (cmd.op === 'select') await page.getByLabel(cmd.label, { exact: cmd.exact ?? true }).selectOption(cmd.value, { timeout: 10000 });
      if (cmd.op === 'selectSelector') await page.locator(cmd.selector).selectOption(cmd.value, { timeout: 10000 });
      if (cmd.op === 'fillSelector') await page.locator(cmd.selector).fill(cmd.value, { timeout: 10000 });
      if (cmd.op === 'upload') await page.locator(cmd.selector || 'input[type=file]').setInputFiles(cmd.file, { timeout: 10000 });
      if (cmd.op === 'check') await page.getByRole('checkbox', { name: cmd.name, exact: cmd.exact ?? true }).setChecked(cmd.value ?? true);
      if (cmd.op === 'checkall') for (const box of await page.locator(cmd.selector || 'input[type=checkbox]').all()) if (await box.isEnabled()) await box.check();
      if (cmd.op === 'screenshot') await page.screenshot({ path: path.join(out, cmd.name + '.png'), fullPage: true });
      if (cmd.op === 'wait') await page.waitForTimeout(cmd.ms || 300);
      const item = await record(cmd.op, { command: { ...cmd, file: cmd.file ? path.basename(cmd.file) : undefined } });
      console.log(JSON.stringify({ ok: true, url: item.state.url, text: item.state.text.slice(-5000), frameText: item.state.frameText?.slice(-7000), consoleErrors: result.consoleErrors.length, httpErrors: result.httpErrors.length }));
    } catch (e) {
      result.actions.push({ at: new Date().toISOString(), step: 'error', command: cmd, message: e.message, state: await state().catch(() => null) }); save();
      console.log(JSON.stringify({ ok: false, error: e.message, url: safe(page.url()), consoleErrors: result.consoleErrors.length, httpErrors: result.httpErrors.length }));
    }
  }
})().catch(async e => { result.actions.push({ at: new Date().toISOString(), step: 'fatal', message: e.stack }); save(); console.error(e.stack); if (context) await context.close(); if (center) await center.close(); process.exitCode = 1; });





