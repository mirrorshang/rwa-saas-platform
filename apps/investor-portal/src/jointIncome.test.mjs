import test from 'node:test';
import assert from 'node:assert/strict';
import { JOINT_TEST_CLAIM_EVENTS, loadJointClaimEvents } from './jointIncome.ts';
import { JOINT_TEST_ENABLED, JOINT_TEST_PUBLICATIONS } from './jointTestState.ts';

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
