import type { MockOrder } from './subscription.ts';
import type { MockDistribution } from './postInvestment.ts';
import { JOINT_TEST_PUBLICATIONS, jointTestEnabled } from './jointTestState.ts';

export const JOINT_TEST_INCOME = 'rwa-v11-joint-income';

/** Paid Issuer entries are visible only beside the original local order and publication. */
export function loadJointPaidIncomes(storage: Pick<Storage, 'getItem'>, hostname: string, orders: readonly MockOrder[]): MockDistribution[] {
  if (!jointTestEnabled(storage, hostname)) return [];
  let rows: unknown, publications: unknown;
  try {
    rows = JSON.parse(storage.getItem(JOINT_TEST_INCOME) || '[]');
    publications = JSON.parse(storage.getItem(JOINT_TEST_PUBLICATIONS) || '[]');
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
    if (!order || !publication || typeof item.id !== 'string' || !item.id.startsWith(principal ? 'joint-principal:' : 'joint-income:') || seen.has(item.id) ||
      !['participation', 'interest', 'principal'].includes(String(item.kind)) || !Number.isSafeInteger(item.amountCents) || Number(item.amountCents) <= 0 ||
      typeof item.amountU !== 'number' || !Number.isSafeInteger(Math.round(item.amountU * 1_000_000)) ||
      Math.round(item.amountU * 100) !== item.amountCents ||
      (principal && (typeof item.principalBasisId !== 'string' || !item.principalBasisId ||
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
      sourcePrincipalBasisMicroU: principal ? Math.round(Number(item.principalBasisU) * 1_000_000) : undefined,
      principalBasisId: principal ? String(item.principalBasisId) : undefined,
      legalBasis: principal ? '发行企业固定债权计划、持有人快照及已支付本金流水' : '发行企业已确认的本地测试分配批次与支付结果',
      transactionReference: String(item.paymentId), createdAt: item.paidAt, updatedAt: item.paidAt, actualAt: item.paidAt } as MockDistribution];
  });
}
