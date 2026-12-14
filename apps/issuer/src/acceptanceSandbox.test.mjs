import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { parseIssuerState, serializeIssuerState } from './issuerModule01.ts';
import { receiptView } from './fundsView.ts';
import { emptyState } from './data.ts';
import { holderRightsHistory, verifyHolderSnapshot } from './holderHistory.ts';

test('standard sandbox covers approved templates and related issuance scenarios', () => {
  const state = acceptanceSandbox();
  assert.equal(state.assets.filter(a => a.category === '房地产').length, 6);
  assert.equal(state.assets.filter(a => a.category === '债权与应收款').length, 4);
  assert.equal(state.offerings.filter(o => o.equity).length, 4);
  assert.ok(state.assets.filter(a => a.category === '房地产').every(a => a.images.length >= 3));
  assert.ok(state.assets.filter(a => ['写字楼', '商业商铺', '工业园/仓储物流物业'].includes(a.subtype)).every(a => a.status === 'Draft'));
  assert.equal(state.offerings.filter(o => o.equity && o.subscriptionStatus === 'Sandbox 认购中').length, 1);
  assert.ok(state.orders.some(o => o.status === '待付款'));
  assert.ok(state.orders.some(o => o.status === '待交付'));
  assert.ok(state.payments.some(p => p.refundEvidence?.status === 'unknown'));
  const parsed = parseIssuerState(serializeIssuerState(state), 'v4', emptyState);
  assert.equal(parsed.issue, undefined);
  assert.ok(parsed.state);
});

test('sandbox deliveries have original escrow, allocation, registration and same transaction evidence', () => {
  const state = acceptanceSandbox();
  const received = state.payments.map(p => receiptView(state, p)).filter(v => v.receivedAmountMinor > 0);
  assert.ok(received.length >= 4);
  for (const v of received) {
    assert.equal(v.receivedAmountMinor, v.order.confirmed * v.order.quotedPrice * 1_000_000);
    assert.equal(v.evidence.deliveryTxHash, v.evidence.mintTxHash);
    assert.ok(state.tokens.some(t => t.orderId === v.order.id && t.tx === v.evidence.mintTxHash));
    assert.ok(v.holder.effectiveAt < state.tokens.find(t => t.orderId === v.order.id).time);
  }
  for (const h of state.holders) {
    const history = holderRightsHistory(state, h);
    assert.equal(history.reason, '', `${h.id}: ${history.reason}`);
  }
  for (const snapshot of state.holderSnapshots) verifyHolderSnapshot(state,snapshot);
  assert.equal(state.debtCompletions.length,1);
  assert.ok(state.tokens.some(t => t.operation === '到期模拟处置'));
  assert.ok(state.tokens.some(t => t.operation === 'Transfer / 转让'));
  assert.ok(state.distributions.some(b => b.eventType === '债权本金' && b.status === '支付完成'));
  const settledPayment = state.payments.find(p => state.orders.find(o => o.id === p.orderId)?.offeringId === 'SBO-DEBT-B');
  assert.equal(receiptView(state,settledPayment).receivedAmountMinor,20_000_000_000);
  assert.deepEqual(acceptanceSandbox(), state);
});
