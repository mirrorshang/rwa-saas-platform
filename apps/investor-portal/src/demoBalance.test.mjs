import test from 'node:test';
import assert from 'node:assert/strict';
import { demoBalanceCents, demoBalanceMicroU, chargeDemoWallet, creditDemoWalletMicroU } from './demoBalance.ts';

test('a six-decimal dividend credits the sandbox wallet exactly once without losing later cent payments', () => {
  const data = new Map();
  const previous = globalThis.localStorage;
  globalThis.localStorage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)) };
  try {
    const initial = demoBalanceMicroU('investor');
    creditDemoWalletMicroU('investor', 'DIV-1', 1);
    creditDemoWalletMicroU('investor', 'DIV-1', 1);
    assert.equal(demoBalanceMicroU('investor'), initial + 1);
    assert.equal(demoBalanceCents('investor'), Math.floor(initial / 10000));
    assert.equal(chargeDemoWallet('investor', 'ORDER-1', 100), true);
    assert.equal(demoBalanceMicroU('investor'), initial - 1000000 + 1);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
