import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { openBrowser, issuerRoot } from './s02-s03-browser-kit.mjs';
const out = path.join(issuerRoot, 'docs/V1.1/evidence/S02-20261202', `issuer-recheck-${Date.now()}`);
const browser = await openBrowser(out);
let failure;
try {
  await browser.goto('/issuer');
  const state = fs.readFileSync(path.join(issuerRoot, 'docs/V1.1/evidence/S01-A-01-FINAL-20261202/chrome-2026-12-02T05-22-30-713Z/final-state.json'), 'utf8');
  await browser.evaluate(`localStorage.setItem('rwa-issuer-state-v4',${JSON.stringify(state)});`);
  for (const width of [1280, 1440, 1920]) {
    await browser.width(width);
    for (const [name, route] of [['home', '/issuer'], ['company', '/company'], ['readiness', '/issuance-readiness/OFF-3001']]) {
      await browser.goto(route);
      const page = await browser.capture(name + '-' + width);
      assert.equal(page.overflow, false);
      assert.doesNotMatch(page.text, /\bMock\b|\bDemo\b|演示环境|测试环境|测试控制台|Figma Make App|本机|Sandbox/i);
      if (name === 'company') assert.match(page.text, /登记编号待核实/);
    }
  }
  await browser.press('帮助');
  assert.match(await browser.evaluate('document.body.innerText'), /不要重复提交/);
  await browser.capture('help-action');
  await browser.press('消息');
  await browser.capture('messages-action');
  assert.equal(browser.errors.length, 0);
} catch (error) { failure = error.stack; console.error(failure); process.exitCode = 1; }
finally {
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ status: failure ? 'FAIL' : 'PASS', failure, pages: browser.pages, errors: browser.errors, steps: browser.steps }, null, 2));
  await browser.close(); console.log(JSON.stringify({ out, status: failure ? 'FAIL' : 'PASS', pages: browser.pages.length }));
}
