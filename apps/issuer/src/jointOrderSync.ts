import type { AppState } from './data.ts';
import { allocateMockOrder, approveMockInvestorKyc, createMockInvestor, createMockOrder, deliverMockTokens, recordMockPayment, registerMockHolder } from './issuerModule03.ts';

type LocalOrder = { id: string; requestId: string; accountId: string; channelPath: string; offeringId: string; sourcePublicationId?: string; units: number; allocatedUnits?: number; refundDueCents?: number; priceCents: number; amountCents: number; createdAt: string; registeredAt?: string; payment: string; paymentReference?: string; allocation: string; registration: string; delivery: string };
type LocalAccount = { id: string; email: string; kyc: string };

/** The investor submits a Mock payment reference; Issuer explicitly confirms it. */
export function confirmJointEquityPayment(state: AppState, storage: Pick<Storage, 'getItem'>, orderId: string, at: string) {
  const issuerOrder = state.orders.find(row => row.id === orderId);
  const offering = state.offerings.find(row => row.id === issuerOrder?.offeringId && row.equity);
  const investor = state.investors.find(row => row.id === issuerOrder?.investorId);
  const accountId = investor?.requestKey?.startsWith('joint:') ? investor.requestKey.slice(6) : '';
  const localId = issuerOrder?.requestKey ? `mock-${issuerOrder.requestKey}` : '';
  let local: LocalOrder | null;
  try { local = JSON.parse(storage.getItem(`rwa-mock-order:${encodeURIComponent(localId)}`) || 'null'); } catch { local = null; }
  const publication = state.publications.find(row => row.offeringId === offering?.id);
  if (!issuerOrder || !offering || !accountId || !local || !publication
    || local.id !== localId || local.requestId !== issuerOrder.requestKey || local.accountId !== accountId
    || local.sourcePublicationId !== publication.id || local.units !== issuerOrder.requested
    || local.amountCents !== Math.round(issuerOrder.amount * 100)
    || local.payment !== 'matched' || local.paymentReference !== `Mock-TX-${local.requestId}`
    || storage.getItem(`rwa-demo-charge:${encodeURIComponent(localId)}`) !== accountId)
    return { state, changed: false, error: '缺少可核对的原 Mock 付款记录' };
  return recordMockPayment(state, orderId, local.paymentReference, 'success', at);
}

/** Only imports V/M actions through Issuer's existing guarded transitions. Invalid local records are ignored. */
export function syncJointOrders(state: AppState, storage: Pick<Storage, 'length' | 'key' | 'getItem'>): AppState {
  let current = state;
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith('rwa-mock-order:')) continue;
    let order: LocalOrder;
    try { order = JSON.parse(storage.getItem(key) || 'null'); } catch { continue; }
    if (!order?.id || key !== 'rwa-mock-order:' + encodeURIComponent(order.id) || !order.requestId || !order.accountId || !order.channelPath || !order.offeringId) continue;
    const source = current.publications.find(row => {
      const slug = row.confirmedOffering?.issuer?.slug;
      return slug && `${slug}--${row.offeringId}` === order.offeringId;
    });
    const offering = current.offerings.find(row => row.id === source?.offeringId);
    const existingIssuerOrder = current.orders.find(row => row.requestKey === order.requestId && row.offeringId === source?.offeringId);
    if (!source || !offering || order.sourcePublicationId !== source.id || offering.publicationStatus !== 'Sandbox 已发布' ||
      (!existingIssuerOrder && offering.subscriptionStatus !== 'Sandbox 认购中')) continue;
    if (order.channelPath !== '/m' && order.channelPath !== `/v/${source.confirmedOffering.issuer?.slug}`) continue;
    if (!order.accountId.startsWith(order.channelPath + ':')) continue;
    const email = order.accountId.slice(order.channelPath.length + 1);
    let account: LocalAccount | null;
    try { account = JSON.parse(storage.getItem(`rwa-mock-account:${encodeURIComponent(order.channelPath)}:${encodeURIComponent(email)}`) || 'null'); } catch { continue; }
    if (!account || account.id !== order.accountId || account.email !== email || account.kyc !== 'approved') continue;
    if (!Number.isSafeInteger(order.units) || order.units <= 0 || !Number.isSafeInteger(order.priceCents) || order.priceCents !== Math.round(offering.price * 100) || order.amountCents !== order.units * order.priceCents) continue;
    const investorKey = `joint:${order.accountId}`;
    const investorCreated = createMockInvestor(current, offering.id, email, '自然人', investorKey);
    if (investorCreated.error) continue;
    current = investorCreated.state;
    const investor = current.investors.find(row => row.requestKey === investorKey);
    if (!investor) continue;
    const approved = approveMockInvestorKyc(current, investor.id);
    if (approved.error) continue;
    current = approved.state;
    const created = createMockOrder(current, offering.id, investor.id, order.units, order.requestId, current.sandboxClock);
    if (created.error) continue;
    current = created.state;
    const issuerOrder = current.orders.find(row => row.requestKey === order.requestId);
    if (!issuerOrder || issuerOrder.offeringId !== offering.id || issuerOrder.investorId !== investor.id || issuerOrder.requested !== order.units) continue;
    if (!offering.equity && ['matched', 'failed', 'unknown'].includes(order.payment) && order.paymentReference) {
      const outcome = order.payment === 'matched' ? 'success' : order.payment === 'failed' ? 'failed' : 'unknown';
      current = recordMockPayment(current, issuerOrder.id, order.paymentReference, outcome, order.createdAt).state;
    }
    const registeredAt = order.registeredAt && Number.isFinite(Date.parse(order.registeredAt)) ? order.registeredAt : order.createdAt;
    const allocationAt = Date.parse(registeredAt) < Date.parse(order.createdAt) ? registeredAt : order.createdAt;
    const deliveryAt = Date.parse(registeredAt) > Date.parse(order.createdAt) ? registeredAt : order.createdAt;
    if (!offering.equity && order.allocation === 'confirmed') current = allocateMockOrder(current, issuerOrder.id, allocationAt, order.allocatedUnits).state;
    if (!offering.equity && order.registration === 'confirmed') current = registerMockHolder(current, issuerOrder.id, registeredAt).state;
    if (!offering.equity && order.delivery === 'confirmed') current = deliverMockTokens(current, issuerOrder.id, deliveryAt).state;
  }
  return current;
}
