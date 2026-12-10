import test from 'node:test';
import assert from 'node:assert/strict';
import { clearJointDemoStorage } from './demoReset.ts';
import { demoBalanceCents, demoBalanceMicroU } from '../investor-portal/src/demoBalance.ts';

const memoryStorage = entries => {
  const data = new Map(entries);
  return {
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(key) { return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); }
  };
};

test('joint demo reset clears six-decimal wallet balance and account session without clearing unrelated state', () => {
  const storage = memoryStorage([
    ['rwa-demo-balance:investor', '123456'],
    ['rwa-demo-balance-micro:investor', '1234560000'],
    ['rwa-demo-charge:ORDER-1', 'investor'],
    ['rwa-demo-credit:DIV-1', 'investor'],
    ['rwa-demo-payment-outcome:investor', 'unknown'],
    ['rwa-demo-claim-outcome:investor', 'failed'],
    ['rwa-mock-account:investor', '{}'],
    ['rwa-v11-joint-publications', '[]'],
    ['rwa-v11-demo-business-date', '2026-12-07'],
    ['unrelated-setting', 'keep']
  ]);
  const session = memoryStorage([['rwa-mock-active:%2Fm', 'investor'], ['unrelated-session', 'keep']]);
  const previous = globalThis.localStorage;
  globalThis.localStorage = storage;
  try {
    assert.equal(demoBalanceMicroU('investor'), 1_234_560_000);
    clearJointDemoStorage(storage, session);
    assert.equal(demoBalanceCents('investor'), 10_000_000);
    assert.equal(storage.getItem('unrelated-setting'), 'keep');
    assert.equal(session.getItem('unrelated-session'), 'keep');
    assert.equal(session.getItem('rwa-mock-active:%2Fm'), null);
    assert.equal(storage.length, 1);
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});
