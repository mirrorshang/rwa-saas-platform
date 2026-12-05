import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { jointClaimEvents, jointPaidIncomes, publishJointState } from './jointTestState.ts';

const fixture = () => JSON.parse(fs.readFileSync(new URL('../../../docs/V1.1/S06/evidence/final-20261205/debt-browser-result.json', import.meta.url))).issuer;

test('missing calculation snapshot retains authorized original paid principal facts without creating a new entitlement', () => {
  const state = fixture();
  state.holderSnapshots = [];
  const before = JSON.stringify(state);
  const principal = jointClaimEvents(state).filter(row => row.kind === 'principal');
  assert.equal(principal.length, 2);
  assert.deepEqual(principal.map(row => [row.state, row.amountU]), [['paid', 200000], ['paid', 200000]]);
  assert.ok(principal.every(row => row.historyUnavailable === true && row.claimRequestId && row.transactionReference));
  assert.equal(JSON.stringify(state), before, 'read-only history cannot write a new request or payment');
});

test('missing ownership sources emits only an unavailable service status rather than another account record', () => {
  const state = fixture();
  state.holders = [];
  const values = new Map();
  publishJointState({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, state);
  assert.deepEqual(JSON.parse(values.get('rwa-v11-joint-history-status')), { unavailable: true });
  assert.deepEqual(JSON.parse(values.get('rwa-v11-joint-claim-events')), []);
});

test('original direct principal payments stay readable when their calculation snapshot is missing', () => {
  const state = fixture();
  const batch = state.distributions.find(row => row.eventType === '债权本金');
  batch.paymentMethod = 'push';
  state.holderSnapshots = [];
  const before = JSON.stringify(state);
  const rows = jointPaidIncomes(state).filter(row => row.kind === 'principal');
  assert.deepEqual(rows.map(row => row.amountU), [200000, 200000]);
  assert.ok(rows.every(row => row.historyUnavailable && row.paymentId));
  assert.equal(JSON.stringify(state), before);
});
