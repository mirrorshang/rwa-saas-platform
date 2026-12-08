import { useState } from 'react';
import { advanceMockException, createMockException, useOfferingMock, type MockOrderKind } from './data/offeringMock';

const cases: { kind: MockOrderKind; label: string }[] = [
  { kind: 'authorization-denied', label: '模拟授权拒绝' },
  { kind: 'insufficient-balance', label: '模拟余额不足' },
  { kind: 'transaction-failed', label: '模拟交易失败' },
  { kind: 'delivery-failed', label: '模拟付款确认后交付失败' },
];
const stateLabel = { 'payment-failed': '模拟付款失败', 'payment-retry-pending': '模拟付款重试待核对', 'delivery-failed': '模拟交付失败', 'delivery-retry-pending': '模拟交付重试待核对', 'simulated-recovered': '模拟恢复已记录' };
const paymentLabel = { failed: '失败', 'retry-pending': '重试待核对', 'confirmed-in-simulation': '仅模拟确认' };
const deliveryLabel = { 'not-started': '未开始', failed: '失败', 'retry-pending': '重试待核对', 'completed-in-simulation': '仅模拟完成' };

export function MockOrderControls({ tenant, offeringId }: { tenant: string; offeringId: string }) {
  const record = useOfferingMock(tenant, offeringId);
  const [feedback, setFeedback] = useState('');
  const orders = record?.orders || [];
  const create = (kind: MockOrderKind) => setFeedback(createMockException(tenant, offeringId, kind) || '模拟异常订单已建立。');
  const advance = (id: string, action: 'retry' | 'recover') => setFeedback(advanceMockException(tenant, offeringId, id, action) || (action === 'retry' ? '模拟重试已记录。' : '模拟恢复已记录。'));
  return <section className="r2-mock-orders"><h3>模拟异常订单</h3><p>以下记录只用于测试，不代表真实付款、Token 交付、退款或企业结算。</p>
    <div className="r2-mock-order-actions">{cases.map(item => <button key={item.kind} type="button" className="r2-drawer-action" disabled={!tenant || !offeringId} onClick={() => create(item.kind)}>{item.label}</button>)}</div>
    {feedback && <p role="status">{feedback}</p>}
    {orders.length === 0 && <p>暂无模拟异常订单。</p>}
    {orders.map(order => <article key={order.id} className="r2-mock-order"><strong>模拟订单 {order.id.slice(0, 8)} · {stateLabel[order.status]}</strong><p>原因：{order.reason}</p><p>付款：{paymentLabel[order.payment]} · 交付：{deliveryLabel[order.delivery]} · 企业结算：{order.settlement === 'blocked' ? '阻断' : '未开始'}</p>
      <div className="r2-mock-order-actions"><button type="button" className="r2-drawer-action" disabled={!['payment-failed', 'delivery-failed'].includes(order.status)} onClick={() => advance(order.id, 'retry')}>模拟重试</button><button type="button" className="r2-drawer-action" disabled={!['payment-retry-pending', 'delivery-retry-pending'].includes(order.status)} onClick={() => advance(order.id, 'recover')}>记录模拟恢复</button></div>
      <details><summary>查看关联状态记录（{order.events.length}）</summary>{order.events.map(item => <p key={item.id}>{new Date(item.at).toLocaleString('zh-CN')} · {item.action} · {item.detail}</p>)}</details>
    </article>)}
  </section>;
}
