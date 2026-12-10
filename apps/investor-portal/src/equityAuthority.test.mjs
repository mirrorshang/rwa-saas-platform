import test from 'node:test';
import assert from 'node:assert/strict';
import { readAllOrders } from './subscription.ts';

test('V/M equity stages and refund are projected from Issuer, not investor local fulfillment', () => {
  const order = { id: 'mock-REQ-1', requestId: 'REQ-1', accountId: '/v/cedar:buyer@example.test',
    channelPath: '/v/cedar', offeringId: 'cedar--OFF-1', sourcePublicationId: 'PUB-1',
    units: 10, priceCents: 1000, amountCents: 10000, payment: 'matched',
    allocation: 'confirmed', allocatedUnits: 10, registration: 'confirmed', delivery: 'confirmed',
    refund: 'confirmed', registeredAt: '2026-12-10T09:00:00Z' };
  const values = new Map([
    [`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify(order)],
    ['rwa-v11-joint-equity-capital', JSON.stringify([{ offeringId: 'cedar--OFF-1' }])],
  ]);
  const previous = globalThis.localStorage;
  globalThis.localStorage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null };
  try {
    const pending = readAllOrders()[0];
    assert.equal(pending.payment, 'broadcast');
    assert.equal(pending.allocation, 'pending');
    assert.equal(pending.registration, 'pending');
    assert.equal(pending.delivery, 'pending');
    const outcome = { issuerId: 'cedar', localOrderId: order.id, requestId: order.requestId,
      accountId: order.accountId, offeringId: order.offeringId, publicationId: order.sourcePublicationId,
      units: 10, amountCents: 10000, payment: 'matched', allocation: 'confirmed', allocatedUnits: 6,
      registration: 'confirmed', registeredAt: '2026-12-10T12:00:00+08:00', delivery: 'confirmed',
      refundDueCents: 4000, refund: 'under-review' };
    values.set('rwa-v11-joint-equity-orders', JSON.stringify([outcome]));
    const completed = readAllOrders()[0];
    assert.equal(completed.allocatedUnits, 6);
    assert.equal(completed.registeredAt, outcome.registeredAt);
    assert.equal(completed.refundDueCents, 4000);
    assert.equal(completed.refund, 'under-review');
    assert.equal(completed.delivery, 'confirmed');
  } finally { globalThis.localStorage = previous; }
});
