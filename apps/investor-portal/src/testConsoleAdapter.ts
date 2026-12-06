import { resolvePayment, advanceFulfillment, type MockOrder } from './subscription.ts';
import { withMpcResult, type AccountRecord } from './account.ts';

// Reuses business functions; Unknown original-query behavior is preserved from the former joint console.
export function testOrderOutcome(order: MockOrder, action: string, at: string): MockOrder {
  if (!order?.id || !order.requestId || !order.paymentReference) return order;
  if (['matched','failed','unknown','insufficient','authorization-failed'].includes(action)) {
    if (order.payment !== 'broadcast' && !(order.payment === 'unknown' && action !== 'unknown')) return order;
    const outcome = action === 'insufficient' || action === 'authorization-failed' ? 'failed' : action as 'matched'|'failed'|'unknown';
    const next = order.payment === 'unknown' ? { ...order, payment: outcome, updatedAt: at } : resolvePayment(order,outcome,at);
    return {...next,paymentFailureReason:action==='insufficient'?'余额不足':undefined};
  }
  if (order.payment !== 'matched' || order.exception && order.exception !== 'none') return order;
  const expected = order.allocation === 'pending' ? 'allocation' : order.allocation === 'confirmed' && order.registration === 'pending' ? 'registration' : order.registration === 'confirmed' && order.delivery === 'pending' ? 'delivery' : '';
  return action === expected ? advanceFulfillment(order,at) : order;
}
export const testMpcOutcome = (account: AccountRecord, result: 'ready'|'failed'|'unknown') =>
  withMpcResult(account,result,'0x1111111111111111111111111111111111111111');
