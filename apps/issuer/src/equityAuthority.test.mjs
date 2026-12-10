import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { confirmJointEquityPayment, syncJointOrders } from './jointOrderSync.ts';
import { equityOrderMoney } from './issuerModule03.ts';

test('investor allocation, registration and delivery fields cannot mutate Issuer equity records', () => {
  const state = structuredClone(emptyState);
  const accountId = '/v/cedar:buyer@example.test';
  state.publications = [{ id: 'PUB-1', offeringId: 'OFF-1', confirmedOffering: { issuer: { slug: 'cedar' } } }];
  state.offerings = [{ id: 'OFF-1', equity: { transaction: 'new_issue' }, price: 10,
    publicationStatus: 'Sandbox 已发布', subscriptionStatus: 'Sandbox 认购中' }];
  state.investors = [{ id: 'INV-1', requestKey: `joint:${accountId}`, kyc: '有效通过', environment: 'Sandbox' }];
  state.orders = [{ id: 'ORD-1', requestKey: 'REQ-1', investorId: 'INV-1', offeringId: 'OFF-1',
    requested: 10, confirmed: 0, amount: 100, quotedPrice: 10, payment: '未付款',
    status: '待付款', environment: 'Sandbox' }];
  const order = { id: 'mock-REQ-1', requestId: 'REQ-1', accountId, channelPath: '/v/cedar',
    offeringId: 'cedar--OFF-1', sourcePublicationId: 'PUB-1', units: 10, priceCents: 1000,
    amountCents: 10000, createdAt: '2026-12-10T09:00:00Z', payment: 'matched',
    paymentReference: 'Mock-TX-REQ-1', allocation: 'confirmed', allocatedUnits: 1,
    refundDueCents: 9000, registration: 'confirmed', registeredAt: '2026-12-10T09:00:00Z', delivery: 'confirmed' };
  const values = new Map([
    [`rwa-mock-account:${encodeURIComponent('/v/cedar')}:${encodeURIComponent('buyer@example.test')}`,
      JSON.stringify({ id: accountId, email: 'buyer@example.test', kyc: 'approved' })],
    [`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify(order)],
  ]);
  const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null };
  const imported = syncJointOrders(state, storage);
  assert.equal(imported.orders[0].confirmed, 0);
  assert.equal(imported.payments.length, 0);
  assert.equal(imported.allocations.length, 0);
  assert.equal(imported.holders.length, 0);
  assert.equal(imported.tokens.length, 0);
  assert.deepEqual(syncJointOrders(imported, storage), imported);
  values.set(`rwa-demo-charge:${encodeURIComponent(order.id)}`, accountId);
  const confirmed = confirmJointEquityPayment(imported, storage, 'ORD-1', '2026-12-10T10:00:00Z');
  assert.equal(confirmed.changed, true, confirmed.error);
  assert.equal(confirmed.state.payments[0].received, 100);
  assert.equal(confirmJointEquityPayment(confirmed.state, storage, 'ORD-1', '2026-12-10T10:00:00Z').changed, false);
});

test('Issuer money summary uses recorded receipt rather than order quote', () => {
  const state = structuredClone(emptyState);
  state.orders = [{ id: 'ORD-1', requested: 10, confirmed: 6, quotedPrice: 10, amount: 100 }];
  state.payments = [{ id: 'PAY-1', orderId: 'ORD-1', status: '最终匹配', received: 100, expected: 100 }];
  assert.deepEqual(equityOrderMoney(state, 'ORD-1'), { quoted: 100, received: 100, allocatedCost: 60, refundDue: 40, refundStatus: '待核实' });
  state.payments[0].received = 80;
  assert.equal(equityOrderMoney(state, 'ORD-1').received, 80);
  assert.equal(equityOrderMoney(state, 'ORD-1').refundDue, 20);
});
