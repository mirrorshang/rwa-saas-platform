import type { MockOrder } from './subscription.ts';
import type { MockDistribution } from './postInvestment.ts';
import { JOINT_TEST_PUBLICATIONS, jointTestEnabled, marketCatalog } from './jointTestState.ts';

export const JOINT_TEST_INCOME = 'rwa-v11-joint-income';
export const JOINT_TEST_CLAIM_EVENTS = 'rwa-v11-joint-claim-events';
export function jointHistoryUnavailable(storage: Pick<Storage, 'getItem'>, hostname: string): boolean {
  if (!jointTestEnabled(storage, hostname)) return false;
  try { return JSON.parse(storage.getItem('rwa-v11-joint-history-status') || 'null')?.unavailable === true; }
  catch { return true; }
}

/** Funded Issuer Claim lines, matched to the original local order and publication. */
export function loadJointClaimEvents(storage: Pick<Storage, 'getItem'>, hostname: string, orders: readonly MockOrder[]): MockDistribution[] {
  if (!jointTestEnabled(storage, hostname)) return [];
  let rows: unknown, publications: unknown;
  try {
    rows = JSON.parse(storage.getItem(JOINT_TEST_CLAIM_EVENTS) || '[]');
    publications = JSON.parse(marketCatalog(storage).getItem(JOINT_TEST_PUBLICATIONS) || '[]');
  } catch { return []; }
  if (!Array.isArray(rows) || !Array.isArray(publications)) return [];
  const seen = new Set<string>();
  return rows.flatMap(row => {
    const item = row as Record<string, unknown>;
    const order = orders.find(value => value.id === item.orderId && value.requestId === item.orderRequestId &&
      value.accountId === item.accountId && value.channelPath === item.channelPath && value.offeringId === item.offeringId &&
      value.issuerId === item.issuerId && value.sourcePublicationId === item.publicationId &&
      value.payment === 'matched' && value.registration === 'confirmed');
    const publication = publications.find(value => {
      const envelope = value as { dto?: { source?: { publicationId?: string; offeringId?: string }; issuer?: { slug?: string } } };
      return envelope.dto?.source?.publicationId === item.publicationId &&
        `${envelope.dto?.issuer?.slug}--${envelope.dto?.source?.offeringId}` === item.offeringId;
    });
    const principal = item.kind === 'principal';
    const historyUnavailable = item.historyUnavailable === true;
    if (!order || !publication || typeof item.id !== 'string' || typeof item.batchId !== 'string' || typeof item.holderId !== 'string'
      || item.id !== `joint-claim:${item.batchId}:${item.holderId}` || seen.has(item.id)
      || !['participation', 'interest', 'principal', 'dividend'].includes(String(item.kind))
      || !['claimable', 'processing', 'unknown', 'failed', 'paid'].includes(String(item.state))
      || (historyUnavailable && (item.state === 'claimable'
        || (item.state === 'paid' && (typeof item.transactionReference !== 'string' || !item.transactionReference))))
      || (item.state !== 'claimable' && (typeof item.claimRequestId !== 'string' || !item.claimRequestId))
      || !Number.isSafeInteger(item.amountCents) || Number(item.amountCents) <= 0
      || typeof item.amountU !== 'number' || !Number.isSafeInteger(Math.round(item.amountU * 1e6))
      || (item.kind === 'dividend' ? Math.max(1, Math.round(item.amountU * 100)) !== item.amountCents
        : Math.round(item.amountU * 100) !== item.amountCents)
      || (principal && !historyUnavailable && (typeof item.principalBasisId !== 'string' || !item.principalBasisId
        || typeof item.holderSnapshotId !== 'string' || !item.holderSnapshotId
        || typeof item.principalBasisU !== 'number' || item.principalBasisU < item.amountU))
      || (!historyUnavailable && (typeof item.fundedAt !== 'string' || !Number.isFinite(Date.parse(item.fundedAt))))
      || (historyUnavailable && (typeof item.updatedAt !== 'string' || !Number.isFinite(Date.parse(item.updatedAt))))) return [];
    seen.add(item.id);
    return [{ id: item.id, accountId: order.accountId, channelPath: order.channelPath, orderId: order.id,
      offeringId: order.offeringId, issuerId: order.issuerId, kind: item.kind, state: item.state, method: 'claim',
      period: typeof item.period === 'string' ? item.period : '待核实',
      recordDate: typeof item.recordDate === 'string' ? item.recordDate : undefined,
      dueDate: typeof item.dueDate === 'string' ? item.dueDate : undefined,
      grossCents: item.amountCents, deductionsCents: 0, sourceAmountMicroU: Math.round(item.amountU * 1e6),
      sourceBatchId: item.batchId, sourceHolderId: item.holderId, sourcePublicationId: item.publicationId,
      sourcePrincipalBasisMicroU: principal && !historyUnavailable ? Math.round(Number(item.principalBasisU) * 1e6) : undefined,
      principalBasisId: principal && typeof item.principalBasisId === 'string' ? item.principalBasisId : undefined,
      legalBasis: historyUnavailable ? '计算依据暂不可用，仅保留可核对的原申请与付款记录；暂不能领取。'
        : principal ? '发行企业固定债权计划及已备付本金批次' : item.kind === 'dividend'
          ? '发行企业分红决议、登记日股东快照及已备付股息批次' : '发行企业已确认并备付的本地测试分配批次',
      ...(historyUnavailable ? { historyUnavailable: true } : {}),
      requestId: typeof item.claimRequestId === 'string' ? item.claimRequestId : undefined,
      transactionReference: typeof item.transactionReference === 'string' ? item.transactionReference : undefined,
      actualAt: item.state === 'paid' ? item.updatedAt : undefined,
      failureReason: item.state === 'failed' ? '领取处理失败，请核对原申请并联系客服' : undefined,
      createdAt: typeof item.fundedAt === 'string' ? item.fundedAt : item.updatedAt,
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : item.fundedAt } as MockDistribution];
  });
}

/** Paid Issuer entries are visible only beside the original local order and publication. */
export function loadJointPaidIncomes(storage: Pick<Storage, 'getItem'>, hostname: string, orders: readonly MockOrder[]): MockDistribution[] {
  if (!jointTestEnabled(storage, hostname)) return [];
  let rows: unknown, publications: unknown;
  try {
    rows = JSON.parse(storage.getItem(JOINT_TEST_INCOME) || '[]');
    publications = JSON.parse(marketCatalog(storage).getItem(JOINT_TEST_PUBLICATIONS) || '[]');
  } catch { return []; }
  if (!Array.isArray(rows) || !Array.isArray(publications)) return [];
  const seen = new Set<string>();
  return rows.flatMap(row => {
    const item = row as Record<string, unknown>;
    const order = orders.find(value => value.id === item.orderId && value.requestId === item.requestId &&
      value.accountId === item.accountId && value.channelPath === item.channelPath && value.offeringId === item.offeringId &&
      value.issuerId === item.issuerId && value.sourcePublicationId === item.publicationId &&
      value.payment === 'matched' && value.registration === 'confirmed');
    const publication = publications.find(value => {
      const envelope = value as { dto?: { source?: { publicationId?: string; offeringId?: string }; issuer?: { slug?: string } } };
      return envelope.dto?.source?.publicationId === item.publicationId &&
        `${envelope.dto?.issuer?.slug}--${envelope.dto?.source?.offeringId}` === item.offeringId;
    });
    const principal = item.kind === 'principal';
    const historyUnavailable = item.historyUnavailable === true;
    if (!order || !publication || typeof item.id !== 'string' || !item.id.startsWith(principal ? 'joint-principal:' : 'joint-income:') || seen.has(item.id) ||
      typeof item.paymentId !== 'string' || !item.paymentId ||
      !['participation', 'interest', 'principal'].includes(String(item.kind)) || !Number.isSafeInteger(item.amountCents) || Number(item.amountCents) <= 0 ||
      typeof item.amountU !== 'number' || !Number.isSafeInteger(Math.round(item.amountU * 1_000_000)) ||
      Math.round(item.amountU * 100) !== item.amountCents ||
      (principal && !historyUnavailable && (typeof item.principalBasisId !== 'string' || !item.principalBasisId ||
        typeof item.holderSnapshotId !== 'string' || !item.holderSnapshotId ||
        typeof item.principalBasisU !== 'number' || !Number.isSafeInteger(Math.round(item.principalBasisU * 1_000_000)) ||
        item.principalBasisU < item.amountU)) ||
      typeof item.paidAt !== 'string' || !Number.isFinite(Date.parse(item.paidAt))) return [];
    seen.add(item.id);
    return [{ id: item.id, accountId: order.accountId, channelPath: order.channelPath, orderId: order.id,
      offeringId: order.offeringId, issuerId: order.issuerId, kind: item.kind, state: 'paid', method: 'push',
      period: typeof item.period === 'string' ? item.period : '待核实',
      recordDate: typeof item.recordDate === 'string' ? item.recordDate : undefined,
      grossCents: item.amountCents, deductionsCents: 0, sourceAmountMicroU: Math.round(item.amountU * 1_000_000),
      sourcePrincipalBasisMicroU: principal && !historyUnavailable ? Math.round(Number(item.principalBasisU) * 1_000_000) : undefined,
      principalBasisId: principal && typeof item.principalBasisId === 'string' ? item.principalBasisId : undefined,
      ...(historyUnavailable ? { historyUnavailable: true } : {}),
      legalBasis: historyUnavailable ? '计算依据暂不可用，仅保留可核对的原付款记录；暂不能领取。'
        : principal ? '发行企业固定债权计划、持有人快照及已支付本金流水' : '发行企业已确认的本地测试分配批次与支付结果',
      transactionReference: String(item.paymentId), createdAt: item.paidAt, updatedAt: item.paidAt, actualAt: item.paidAt } as MockDistribution];
  });
}
