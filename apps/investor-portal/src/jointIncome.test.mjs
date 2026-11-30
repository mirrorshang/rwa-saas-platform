import test from 'node:test';
import assert from 'node:assert/strict';
import { loadJointPaidIncomes, JOINT_TEST_INCOME } from './jointIncome.ts';
import { JOINT_TEST_ENABLED, JOINT_TEST_PUBLICATIONS } from './jointTestState.ts';

test('paid Issuer income is shown only for the original account, order and publication', () => {
  const order = { id: 'mock-r1', requestId: 'r1', accountId: '/v/dubai:alice@example.test', channelPath: '/v/dubai',
    offeringId: 'dubai--OFF-1', issuerId: 'dubai', sourcePublicationId: 'PUB-1', payment: 'matched', registration: 'confirmed' };
  const row = { id: 'joint-income:INC-1', publicationId: 'PUB-1', accountId: order.accountId, channelPath: order.channelPath,
    requestId: order.requestId, orderId: order.id, offeringId: order.offeringId, issuerId: order.issuerId,
    kind: 'participation', period: '2026-12', recordDate: '2026-12-31', amountCents: 100000, amountU: 1000,
    paidAt: '2027-01-01T00:00:00Z', paymentId: 'DPA-1' };
  const values = new Map([[JOINT_TEST_ENABLED, '1'], [JOINT_TEST_INCOME, JSON.stringify([row])],
    [JOINT_TEST_PUBLICATIONS, JSON.stringify([{ dto: { source: { publicationId: 'PUB-1', offeringId: 'OFF-1' }, issuer: { slug: 'dubai' } } }])]]);
  const storage = { getItem: key => values.get(key) ?? null };
  const [income] = loadJointPaidIncomes(storage, '127.0.0.1', [order]);
  assert.equal(income.state, 'paid');
  assert.equal(income.grossCents, 100000);
  assert.equal(income.sourceAmountMicroU, 1000000000);
  assert.equal(loadJointPaidIncomes(storage, 'example.com', [order]).length, 0);
  assert.equal(loadJointPaidIncomes(storage, '127.0.0.1', [{ ...order, accountId: '/m:bob@example.test' }]).length, 0);
  values.set(JOINT_TEST_INCOME, JSON.stringify([{ ...row, publicationId: 'stale' }]));
  assert.equal(loadJointPaidIncomes(storage, '127.0.0.1', [order]).length, 0);
});

test('paid Issuer principal requires an exact legal basis and stays separate from income', () => {
  const order = { id: 'mock-r2', requestId: 'r2', accountId: '/m:bob@example.test', channelPath: '/m',
    offeringId: 'debt--OFF-2', issuerId: 'debt', sourcePublicationId: 'PUB-2', payment: 'matched', registration: 'confirmed' };
  const principal = { id: 'joint-principal:DPA-2', publicationId: 'PUB-2', accountId: order.accountId, channelPath: order.channelPath,
    requestId: order.requestId, orderId: order.id, offeringId: order.offeringId, issuerId: order.issuerId,
    kind: 'principal', principalBasisId: 'DSC-2', holderSnapshotId: 'HSP-2', principalBasisU: 200000,
    period: '2027-12', recordDate: '2027-12-01', amountCents: 20000000, amountU: 200000,
    paidAt: '2027-12-02T00:00:00Z', paymentId: 'DPA-2' };
  const values = new Map([[JOINT_TEST_ENABLED, '1'], [JOINT_TEST_INCOME, JSON.stringify([principal])],
    [JOINT_TEST_PUBLICATIONS, JSON.stringify([{ dto: { source: { publicationId: 'PUB-2', offeringId: 'OFF-2' }, issuer: { slug: 'debt' } } }])]]);
  const storage = { getItem: key => values.get(key) ?? null };
  const [event] = loadJointPaidIncomes(storage, '127.0.0.1', [order]);
  assert.equal(event.kind, 'principal');
  assert.equal(event.principalBasisId, 'DSC-2');
  assert.equal(event.sourcePrincipalBasisMicroU, 200000000000);
  assert.equal(event.sourceAmountMicroU, 200000000000);
  for (const bad of [{ principalBasisId: '' }, { holderSnapshotId: '' }, { principalBasisU: 0 }, { principalBasisU: 100000 }, { publicationId: 'OLD' }]) {
    values.set(JOINT_TEST_INCOME, JSON.stringify([{ ...principal, ...bad }]));
    assert.equal(loadJointPaidIncomes(storage, '127.0.0.1', [order]).length, 0);
  }
});
