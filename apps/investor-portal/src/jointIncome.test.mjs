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
  assert.equal(loadJointPaidIncomes(storage, 'example.com', [order]).length, 0);
  assert.equal(loadJointPaidIncomes(storage, '127.0.0.1', [{ ...order, accountId: '/m:bob@example.test' }]).length, 0);
  values.set(JOINT_TEST_INCOME, JSON.stringify([{ ...row, publicationId: 'stale' }]));
  assert.equal(loadJointPaidIncomes(storage, '127.0.0.1', [order]).length, 0);
});
