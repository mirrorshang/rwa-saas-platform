import type { AppState } from './data.ts';
import { buildPublishedOfferingDisclosure } from './v11PublishedDisclosure.ts';

export const JOINT_TEST_ENABLED = 'rwa-v11-joint-enabled';
export const JOINT_TEST_PUBLICATIONS = 'rwa-v11-joint-publications';
export const JOINT_TEST_APPLICATIONS = 'rwa-v11-joint-applications';
export const JOINT_TEST_INCOME = 'rwa-v11-joint-income';

export function jointTestEnabled(storage: Pick<Storage, 'getItem'>, hostname: string): boolean {
  return (hostname === '127.0.0.1' || hostname === 'localhost') && storage.getItem(JOINT_TEST_ENABLED) === '1';
}

/** Local browser test only: the fixed Issuer publication is authoritative; the sale status remains dynamic. */
export function jointPublications(state: AppState) {
  return state.publications.flatMap(publication => {
    const offering = state.offerings.find(row => row.id === publication.offeringId);
    if (!offering || offering.publicationStatus !== 'Sandbox 已发布') return [];
    try {
      return [{ dto: buildPublishedOfferingDisclosure(publication), sale: {
        status: offering.subscriptionStatus,
        capacity: offering.tokens,
        businessDate: state.sandboxClock,
      } }];
    } catch {
      return [];
    }
  });
}

export function publishJointState(storage: Pick<Storage, 'getItem' | 'setItem'>, state: AppState): void {
  const raw = JSON.stringify(jointPublications(state));
  if (storage.getItem(JOINT_TEST_PUBLICATIONS) !== raw) storage.setItem(JOINT_TEST_PUBLICATIONS, raw);
  const income = JSON.stringify(jointPaidIncomes(state));
  if (storage.getItem(JOINT_TEST_INCOME) !== income) storage.setItem(JOINT_TEST_INCOME, income);
}

/** Issuer's paid income ledger is projected read-only to the matching browser-created order. */
export function jointPaidIncomes(state: AppState) {
  const incomes = state.investorIncomes.flatMap(income => {
    const batch = state.distributions.find(row => row.id === income.batchId);
    const payment = state.distributionPayments.find(row => row.id === income.paymentId && row.batchId === income.batchId && row.holderId === income.holderId && row.status === '已支付');
    const holder = state.holders.find(row => row.id === income.holderId && row.investorId === income.investorId);
    const order = state.orders.find(row => row.id === holder?.orderId && row.status === '已完成' && row.requestKey);
    const investor = state.investors.find(row => row.id === income.investorId && row.requestKey?.startsWith('joint:'));
    const publication = state.publications.find(row => row.offeringId === batch?.offeringId);
    const slug = publication?.confirmedOffering?.issuer?.slug;
    const accountId = investor?.requestKey?.slice('joint:'.length);
    const channelPath = accountId?.slice(0, accountId.lastIndexOf(':'));
    if (!batch || !payment || !holder || !order || !investor || !publication || !slug || !accountId || !channelPath ||
      !['/m', `/v/${slug}`].includes(channelPath) || order.investorId !== investor.id || order.offeringId !== batch.offeringId ||
      !Number.isFinite(income.amount) || income.amount <= 0 || batch.eventType === '债权本金') return [];
    return [{ id: `joint-income:${income.id}`, incomeId: income.id, batchId: batch.id, paymentId: payment.id,
      publicationId: publication.id, accountId, channelPath, requestId: order.requestKey,
      orderId: `mock-${order.requestKey}`, offeringId: `${slug}--${batch.offeringId}`, issuerId: slug,
      kind: batch.eventType === '债权利息' ? 'interest' : 'participation', period: batch.period,
      recordDate: batch.recordDate, amountCents: Math.round(income.amount * 100),
      amountU: income.amount, paidAt: income.at }];
  });
  const principal = state.distributionPayments.flatMap(payment => {
    const batch = state.distributions.find(row => row.id === payment.batchId && row.eventType === '债权本金' && row.status === '支付完成');
    const schedule = state.debtSchedules.find(row => row.id === batch?.debtScheduleId && row.offeringId === batch?.offeringId);
    const snapshot = state.holderSnapshots.find(row => row.id === batch?.holderSnapshotId && row.offeringId === batch?.offeringId && row.recordDate === batch?.recordDate && row.instrumentVersion === schedule?.instrumentVersion);
    const line = batch?.items?.find(row => row.holderId === payment.holderId && row.status === '支付完成');
    const fixed = snapshot?.lines.find(row => row.holderId === payment.holderId && row.investorId === line?.investorId && row.rights === line?.basis);
    const holder = state.holders.find(row => row.id === payment.holderId && row.investorId === line?.investorId && row.orderId === fixed?.orderId);
    const order = state.orders.find(row => row.id === holder?.orderId && row.status === '已完成' && row.requestKey);
    const investor = state.investors.find(row => row.id === line?.investorId && row.requestKey?.startsWith('joint:'));
    const publication = state.publications.find(row => row.offeringId === batch?.offeringId);
    const slug = publication?.confirmedOffering?.issuer?.slug;
    const accountId = investor?.requestKey?.slice('joint:'.length);
    const channelPath = accountId?.slice(0, accountId.lastIndexOf(':'));
    if (!batch || !schedule || !snapshot || !line || !fixed || !holder || !order || !investor || !publication || !slug || !accountId || !channelPath ||
      !['/m', `/v/${slug}`].includes(channelPath) || order.investorId !== investor.id || order.offeringId !== batch.offeringId ||
      payment.status !== '已支付' || payment.amount !== line.amount || !Number.isFinite(payment.amount) || payment.amount <= 0 ||
      !Number.isFinite(fixed.rights) || fixed.rights <= 0 || payment.amount > fixed.rights) return [];
    return [{ id: `joint-principal:${payment.id}`, paymentId: payment.id, batchId: batch.id,
      principalBasisId: schedule.id, holderSnapshotId: snapshot.id, principalBasisU: fixed.rights,
      publicationId: publication.id, accountId, channelPath, requestId: order.requestKey,
      orderId: `mock-${order.requestKey}`, offeringId: `${slug}--${batch.offeringId}`, issuerId: slug,
      kind: 'principal' as const, period: batch.period, recordDate: batch.recordDate,
      amountCents: Math.round(payment.amount * 100), amountU: payment.amount, paidAt: payment.at }];
  });
  return [...incomes, ...principal];
}

export function submitJointListingApplication(storage: Pick<Storage, 'getItem' | 'setItem'>, publicationId: string, offeringId: string, issuerSlug: string, at: string): boolean {
  const id = `${issuerSlug}--${offeringId}`;
  const raw = JSON.parse(storage.getItem(JOINT_TEST_APPLICATIONS) || '[]') as unknown;
  if (!Array.isArray(raw) || !publicationId || !offeringId || !issuerSlug) return false;
  if (raw.some(row => row?.offeringId === id && row?.publicationId === publicationId)) return false;
  storage.setItem(JOINT_TEST_APPLICATIONS, JSON.stringify([...raw, { offeringId: id, publicationId, requestedAt: at }]));
  return true;
}
