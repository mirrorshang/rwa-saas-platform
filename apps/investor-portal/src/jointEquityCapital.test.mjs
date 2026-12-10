import test from 'node:test';
import assert from 'node:assert/strict';
import { currentEquityCapital, JOINT_TEST_EQUITY_CAPITAL } from './jointEquityCapital.ts';

test('equity ratio denominator uses only consistent current issuer capital', () => {
  const row = { issuerId: 'cedar', offeringId: 'cedar--OFF-E', asOf: '2026-12-08', issuedShares: 1100000, registeredShares: 100000, externalShares: 1000000 };
  const store = { getItem: key => key === 'rwa-v11-joint-enabled' ? '1' : key === JOINT_TEST_EQUITY_CAPITAL ? JSON.stringify([row]) : null };
  assert.equal(currentEquityCapital(store, '127.0.0.1', row.offeringId, true)?.issuedShares, 1100000);
  assert.equal(currentEquityCapital(store, 'example.com', row.offeringId, true), null);
  assert.equal(currentEquityCapital(store, '127.0.0.1', 'other--OFF-E', true), null);
  const bad = { getItem: key => key === JOINT_TEST_EQUITY_CAPITAL ? JSON.stringify([{ ...row, externalShares: 999999 }]) : store.getItem(key) };
  assert.equal(currentEquityCapital(bad, '127.0.0.1', row.offeringId, true), null);
});
