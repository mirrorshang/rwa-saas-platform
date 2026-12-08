import test from 'node:test';
import assert from 'node:assert/strict';
import { JOINT_TEST_CLAIM_EVENTS, JOINT_TEST_INCOME, loadJointClaimEvents, loadJointPaidIncomes } from './jointIncome.ts';
import { JOINT_TEST_ENABLED, JOINT_TEST_PUBLICATIONS } from './jointTestState.ts';
import { claimBlockReason, distributionAmounts } from './postInvestment.ts';

test('authorized historical payment remains visible without a recovered principal basis and cannot be claimed', (t) => {
  const prior = globalThis.document;
  globalThis.document = { querySelector: () => ({ getAttribute: () => 'isolated-v1' }) };
  t.after(() => { if (prior === undefined) delete globalThis.document; else globalThis.document = prior; });
  const order = { id: 'mock-original', requestId: 'original', accountId: '/m:alice@example.test',
    channelPath: '/m', offeringId: 'dubai--OFF', issuerId: 'dubai', sourcePublicationId: 'PUB',
    payment: 'matched', registration: 'confirmed' };
  const item = { id: 'joint-claim:DST:HOL', batchId: 'DST', holderId: 'HOL', accountId: order.accountId,
    channelPath: '/m', orderId: order.id, orderRequestId: 'original', claimRequestId: 'original-claim',
    state: 'paid', offeringId: order.offeringId, issuerId: 'dubai', publicationId: 'PUB', kind: 'principal',
    amountCents: 20000000, amountU: 200000, transactionReference: 'DPA-ORIGINAL',
    updatedAt: '2027-12-01T00:00:00Z', historyUnavailable: true };
  const values = new Map([[JOINT_TEST_ENABLED, '1'], [JOINT_TEST_CLAIM_EVENTS, JSON.stringify([item])],
    [JOINT_TEST_PUBLICATIONS, JSON.stringify([{ dto: { source: { publicationId: 'PUB', offeringId: 'OFF' }, issuer: { slug: 'dubai' } } }])]]);
  const storage = { getItem: key => values.get(key) ?? null };
  const [record] = loadJointClaimEvents(storage, 'localhost', [order]);
  assert.ok(record, 'the original authorized payment must remain visible');
  assert.equal(record.state, 'paid');
  assert.equal(record.historyUnavailable, true);
  assert.deepEqual(distributionAmounts(record), { net: 20000000, confirmed: null, funded: null, claimable: null, paid: 20000000, unpaid: null });
  assert.ok(claimBlockReason(record, { id: order.accountId }, { kind: 'm' }, { order, offering: { id: order.offeringId } }));
  assert.equal(loadJointClaimEvents(storage, 'localhost', [{ ...order, accountId: '/m:other@example.test' }]).length, 0);
  values.set(JOINT_TEST_INCOME, JSON.stringify([{ ...item, id: 'joint-principal:DPA-ORIGINAL',
    paymentId: 'DPA-ORIGINAL', requestId: 'original', paidAt: item.updatedAt }]));
  const [direct] = loadJointPaidIncomes(storage, 'localhost', [order]);
  assert.ok(direct, 'the original direct payment also remains visible without calculation sources');
  assert.equal(direct.historyUnavailable, true);
  assert.equal(distributionAmounts(direct).claimable, null);
  assert.equal(loadJointPaidIncomes(storage, 'localhost', [{ ...order, channelPath: '/v/dubai' }]).length, 0);
});

test('only the original order and publication can view an Issuer-funded Claim line', (t) => {
  const prior=globalThis.document;
  globalThis.document={querySelector:()=>({getAttribute:()=> 'isolated-v1'})};
  t.after(()=>{if(prior===undefined)delete globalThis.document;else globalThis.document=prior});
  const order = { id: 'mock-request-1', requestId: 'request-1', accountId: '/v/dubai:alice@example.test',
    channelPath: '/v/dubai', offeringId: 'dubai--OFF', issuerId: 'dubai', sourcePublicationId: 'PUB',
    payment: 'matched', registration: 'confirmed' };
  const item = { id: 'joint-claim:DST:HOL', batchId: 'DST', holderId: 'HOL', accountId: order.accountId,
    channelPath: order.channelPath, orderId: order.id, orderRequestId: order.requestId, state: 'claimable', offeringId: order.offeringId,
    issuerId: order.issuerId, publicationId: 'PUB', kind: 'participation', period: '2026-12', recordDate: '2026-12-31',
    amountCents: 100000, amountU: 1000, fundedAt: '2027-01-01T00:00:00Z' };
  const values = new Map([[JOINT_TEST_ENABLED, '1'], [JOINT_TEST_CLAIM_EVENTS, JSON.stringify([item])],
    [JOINT_TEST_PUBLICATIONS, JSON.stringify([{ dto: { source: { publicationId: 'PUB', offeringId: 'OFF' }, issuer: { slug: 'dubai' } } }])]]);
  const storage = { getItem: key => values.get(key) ?? null };
  assert.equal(loadJointClaimEvents(storage, 'example.com', [order]).length, 0);
  const [claim] = loadJointClaimEvents(storage, 'localhost', [order]);
  assert.equal(claim.id, item.id);
  assert.equal(claim.method, 'claim');
  assert.equal(claim.state, 'claimable');
  assert.equal(claim.sourceBatchId, 'DST');
  assert.equal(loadJointClaimEvents(storage, 'localhost', [{ ...order, accountId: '/m:mallory@example.test' }]).length, 0);
  values.set(JOINT_TEST_CLAIM_EVENTS, JSON.stringify([{ ...item, id: 'joint-claim:DST:OTHER' }]));
  assert.equal(loadJointClaimEvents(storage, 'localhost', [order]).length, 0);
});
