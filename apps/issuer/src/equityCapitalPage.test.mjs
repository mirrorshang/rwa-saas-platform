import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { emptyState, companyDemo } from './data.ts';
import { serializeIssuerState } from './issuerModule01.ts';

test('issuer updates external capital through the RWA register without rewriting its original basis', async () => {
  const dom = new JSDOM("<!doctype html><html><head><meta name='rwa-test-host' content='isolated-v1'><meta name='rwa-demo-host' content='v1.1'></head><body><div id='root'></div></body></html>", { url: 'http://127.0.0.1/issuer' });
  const previous = {};
  for (const name of ['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'HTMLElement', 'Event', 'MouseEvent']) {
    previous[name] = globalThis[name];
    Object.defineProperty(globalThis, name, { configurable: true, value: name === 'window' ? dom.window : dom.window[name] });
  }
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const proof = { id: 'REG-1', name: 'original-register.pdf', category: '股东名册及股本证明', status: '可引用', version: 1, visibility: '内部' };
  const state = { ...structuredClone(emptyState), company: structuredClone(companyDemo), kybStatus: '已通过', plan: 'Standard', sandboxClock: '2026-12-10',
    assets: [{ id: 'AST-EQ', name: '杉衡科技普通股', code: 'EQ-1', category: '企业股权', subtype: '非上市企业普通股权', value: 0,
      status: 'Ready', updated: '2026-12-01', version: 1, details: { equityMode: '直接持股', investee: companyDemo.name,
        issuedShares: '1000000', shareRegisterDate: '2026-12-01', business: '软件', industry: '服务', restrictions: '无额外限制' }, files: [proof] }] };
  localStorage.setItem('rwa-issuer-state-v4', serializeIssuerState(state));
  localStorage.setItem('rwa-v11-demo-issuer-active', 'equity-capital@example.test');
  const vite = await createServer({ configLoader: 'runner', server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  let root;
  try {
    const { default: App } = await vite.ssrLoadModule('/src/App.tsx');
    const { createElement, act } = await import('react');
    const { createRoot } = await import('react-dom/client');
    root = createRoot(document.getElementById('root'));
    await act(async () => { root.render(createElement(App)); });
    const button = text => {
      const found = [...document.querySelectorAll('button')].find(row => row.textContent.replace(/\s+/g, ' ').trim() === text);
      assert.ok(found, `missing button: ${text}; shown: ${[...document.querySelectorAll('button')].map(row => row.textContent.replace(/\s+/g, ' ').trim()).join(', ')}`);
      return found;
    };
    const click = async text => act(async () => { button(text).click(); });
    await click('投资者与认购');
    await click('RWA 股东名册');
    await click('更新股本信息');
    const field = label => [...document.querySelectorAll('label')].find(row => row.textContent.includes(label))?.querySelector('input');
    const setField = async (label, value) => {
      const input = field(label);
      assert.ok(input, `missing field: ${label}`);
      await act(async () => {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value);
        input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      });
    };
    await setField('更新后已发行总股数', '1200000');
    await setField('股本更新有效日', '2026-12-10');
    const upload = field('更新后股东名册及股本证明');
    assert.ok(upload);
    Object.defineProperty(upload, 'files', { configurable: true, value: [new dom.window.File(['%PDF-1.4'], 'updated-register.pdf', { type: 'application/pdf' })] });
    await act(async () => { upload.dispatchEvent(new dom.window.Event('change', { bubbles: true })); });
    await click('保存股本新版本');
    const saved = JSON.parse(localStorage.getItem('rwa-issuer-state-v4'));
    assert.equal(saved.assets[0].details.issuedShares, '1000000');
    assert.ok(saved.assets[0].capitalVersions, `update not saved: ${document.body.textContent.slice(-500)}`);
    assert.deepEqual(saved.assets[0].capitalVersions.map(row => row.issuedShares), [1000000, 1200000]);
    assert.equal(saved.assets[0].capitalVersions[1].evidence.visibility, '内部');
  } finally {
    if (root) {
      const { act } = await import('react');
      await act(async () => { root.unmount(); });
    }
    await vite.close();
    dom.window.close();
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[name];
      else Object.defineProperty(globalThis, name, { configurable: true, value });
    }
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
