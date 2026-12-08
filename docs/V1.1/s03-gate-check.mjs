// S03: old ordinary-page entries are all denied; positive embedded controls are verified by s03-browser.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appRoot = new URL('../../apps/issuer/', import.meta.url);
const require = createRequire(new URL('package.json', appRoot));
const { JSDOM } = require('jsdom');
const { createServer } = await import(pathToFileURL(require.resolve('vite')).href);
process.chdir(fileURLToPath(appRoot));
const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'http://issuer-test.invalid/' });
const previous = {};
for (const name of ['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'HTMLElement', 'Event', 'MouseEvent']) {
  previous[name] = globalThis[name];
  Object.defineProperty(globalThis, name, { configurable: true, value: name === 'window' ? dom.window : dom.window[name] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
let root;
try {
  const { default: App } = await server.ssrLoadModule('/src/App.tsx');
  const { createElement, act } = require('react');
  const { createRoot } = require('react-dom/client');
  for (const [url, enabled] of [
    ['http://issuer-test.invalid/', false],
    ['http://issuer-test.invalid/?test=1', false],
    ['http://localhost/', false],
    ['http://127.0.0.1/', false],
    ['http://localhost/?test=0', false],
    ['http://localhost/?test=1', false],
    ['http://127.0.0.1/?test=1', false],
  ]) {
    dom.reconfigure({ url });
    localStorage.clear();
    sessionStorage.clear();
    root = createRoot(document.getElementById('root'));
    await act(async () => { root.render(createElement(App)); });
    assert.match(document.body.textContent, /工作台首页/);
    const controls = [...document.querySelectorAll('button')].filter(button => button.textContent.includes('演示控制台'));
    assert.equal(controls.length, enabled ? 1 : 0, url);
    assert.equal(document.querySelector('.demo-console'), null);
    assert.equal(document.querySelectorAll('a[href*="test-console"]').length, 0);
    if (enabled) {
      await act(async () => { controls[0].click(); });
      const panel = document.querySelector('.demo-console');
      assert.ok(panel);
      assert.match(panel.textContent, /KYB 审核模拟/);
      for (const label of ['已通过', 'Standard']) {
        const button = [...panel.querySelectorAll('button')].find(item => item.textContent.trim() === label);
        assert.ok(button, label);
        await act(async () => { button.click(); });
      }
      const state = JSON.parse(localStorage.getItem('rwa-issuer-state-v4'));
      assert.equal(state.kybStatus, '已通过');
      assert.equal(state.plan, 'Standard');
      assert.equal(state.assets.length, 0);
      assert.equal(state.offerings.length, 0);
    }
    await act(async () => { root.unmount(); });
    root = undefined;
    console.log(JSON.stringify({ url, expectedTestEntry: enabled, result: 'PASS' }));
  }
} finally {
  if (root) await require('react').act(async () => { root.unmount(); });
  await server.close();
  dom.window.close();
  for (const [name, value] of Object.entries(previous)) {
    if (value === undefined) delete globalThis[name];
    else Object.defineProperty(globalThis, name, { configurable: true, value });
  }
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
}
