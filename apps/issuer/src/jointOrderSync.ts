import { escrowJointPayment } from './jointSettlement.ts';
import type { AppState } from './data.ts';
import { allocateMockOrder, approveMockInvestorKyc, createMockInvestor, createMockOrder, deliverMockTokens, recordMockPayment, registerMockHolder } from './issuerModule03.ts';

type LocalOrder = { id: string; requestId: string; accountId: string; channelPath: string; offeringId: string; sourcePublicationId?: string; units: number; allocatedUnits?: number; refundDueCents?: number; priceCents: number; amountCents: number; createdAt: string; registeredAt?: string; payment: string; paymentReference?: string; paymentWallet?: string; tokenReceiver?: string; expiresAt?: string; allocation: string; registration: string; delivery: string };
type LocalAccount = { id: string; email: string; kyc: string };

/** The investor submits a Mock payment reference; Issuer explicitly confirms it. */
export function confirmJointEquityPayment(state: AppState, storage: Pick<Storage, 'getItem'>, orderId: string, at: string, issuerManaged = false) {
  const issuerOrder = state.orders.find(row => row.id === orderId);
  const offering = state.offerings.find(row => row.id === issuerOrder?.offeringId);
  const investor = state.investors.find(row => row.id === issuerOrder?.investorId);
  const accountId = investor?.requestKey?.startsWith('joint:') ? investor.requestKey.slice(6) : '';
  const localId = issuerOrder?.requestKey ? `mock-${issuerOrder.requestKey}` : '';
  let local: LocalOrder | null;
  try { local = JSON.parse(storage.getItem(`rwa-mock-order:${encodeURIComponent(localId)}`) || 'null'); } catch { local = null; }
  const publication = state.publications.find(row => row.offeringId === offering?.id);
  if (!issuerOrder || !offering || !accountId || !local || !publication
    || issuerOrder.status === '已取消' || (issuerManaged && (local.priceCents!==Math.round(offering.price*100) || !accountId.startsWith(local.channelPath+':')))
    || local.id !== localId || local.requestId !== issuerOrder.requestKey || local.accountId !== accountId
    || local.offeringId !== publication.confirmedOffering.issuer?.slug + '--' + offering.id
    || local.sourcePublicationId !== publication.id || local.units !== issuerOrder.requested
    || local.amountCents !== Math.round(issuerOrder.amount * 100)
    || local.payment !== 'matched' || local.paymentReference !== `Mock-TX-${local.requestId}`
    || storage.getItem(`rwa-demo-charge:${encodeURIComponent(localId)}`) !== accountId)
    return { state, changed: false, error: '缺少可核对的原 Mock 付款记录' };
  if (issuerManaged) return escrowJointPayment(state,orderId,local.paymentReference,at,local.paymentWallet,local.tokenReceiver);
  return recordMockPayment(state, orderId, local.paymentReference, 'success', at);
}

/** Only imports V/M actions through Issuer's existing guarded transitions. Invalid local records are ignored. */
export function syncJointOrders(state: AppState, storage: Pick<Storage, 'length' | 'key' | 'getItem'>, issuerManaged = false): AppState {
  let current = state;
  const keys = Array.from({length:storage.length},(_,index)=>storage.key(index));
  // Release failed or expired reservations before importing a replacement, independent of storage key order.
  const known = new Set(state.orders.filter(o=>o.requestKey).map(o=>'rwa-mock-order:'+encodeURIComponent('mock-'+o.requestKey)));
  if (issuerManaged) keys.sort((a,b)=>Number(known.has(b||''))-Number(known.has(a||'')));
  for (const key of keys) {
    if (!key?.startsWith('rwa-mock-order:')) continue;
    let order: LocalOrder;
    try { order = JSON.parse(storage.getItem(key) || 'null'); } catch { continue; }
    if (!order?.id || key !== 'rwa-mock-order:' + encodeURIComponent(order.id) || !order.requestId || !order.accountId || !order.channelPath || !order.offeringId) continue;
    if (issuerManaged && (typeof order.channelPath!=='string' || typeof order.accountId!=='string' || order.id !== 'mock-' + order.requestId || !order.channelPath.startsWith('/v/'))) continue;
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
    try { account = JSON.parse(storage.getItem(issuerManaged ? 'rwa-joint-kyc:'+encodeURIComponent(order.accountId) : `rwa-mock-account:${encodeURIComponent(order.channelPath)}:${encodeURIComponent(email)}`) || 'null'); } catch { continue; }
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
    if (issuerManaged && !investor.offeringIds?.includes(offering.id)) current = { ...current, investors: current.investors.map(i =>
      i.id === investor.id ? {...i, offeringIds:[...(i.offeringIds || []), offering.id]} : i) };
    if (issuerManaged) {
      if (issuerOrder.status === '待付款' && issuerOrder.payment === '未付款' &&
          order.payment === 'matched' && order.paymentReference === 'Mock-TX-'+order.requestId &&
          storage.getItem('rwa-demo-charge:'+encodeURIComponent(order.id)) === order.accountId) {
        // A submitted request is visible to the operator. Only explicit confirmation creates escrow.
        current = {...current,orders:current.orders.map(o=>o===issuerOrder?{...o,payment:'付款确认中'}:o)};
      } else if (issuerOrder.status === '待付款' && order.payment === 'not-started' && Date.parse(order.expiresAt || '') <= Date.now()) {
        current = {...current,orders:current.orders.map(o=>o===issuerOrder?{...o,status:'已取消'}:o)};
      } else if (issuerOrder.status === '待付款' && ['failed','unknown'].includes(order.payment)
        && order.paymentReference === 'Mock-TX-'+order.requestId) {
        const result = recordMockPayment(current,issuerOrder.id,order.paymentReference,order.payment==='failed'?'failed':'unknown',order.createdAt);
        current=result.state;
        if(order.payment==='failed') current={...current,orders:current.orders.map(o=>o.id===issuerOrder.id?{...o,status:'已取消'}:o)};
      }
      continue;
    }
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
