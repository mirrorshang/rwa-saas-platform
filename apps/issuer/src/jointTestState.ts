import { contractPlan } from './fulfillmentTerms.ts';
import { demoHostEnabled, testHostEnabled } from './testHost.ts';
import type { AppState, BusinessFile } from './data.ts';
import { buildPublishedOfferingDisclosure, publishedEscrow } from './v11PublishedDisclosure.ts';
import { fundClaimBatch, recordClaimOutcome, recordClaimRequest } from './issuerModule04.ts';
import { advanceSandboxIssuance, resolveSandboxIssuance } from './issuerModule02.ts';
import { equityOrderMoney } from './issuerModule03.ts';
import { ensureProjects } from './issuerModule01.ts';
import { distributionSafetyError } from './distributionSafety.ts';
import { DIRECT_EQUITY_SUBTYPE, equityCapital } from './directEquity.ts';
import { equityDividendClaimReady } from './equityDividend.ts';
import { jointEquityAnnouncements } from './equityAnnouncement.ts';

export const JOINT_TEST_ENABLED = 'rwa-v11-joint-enabled';
export const JOINT_TEST_PUBLICATIONS = 'rwa-v11-joint-publications';
export const JOINT_TEST_EQUITY_ANNOUNCEMENTS = 'rwa-v11-joint-equity-announcements';
export const JOINT_TEST_EQUITY_CAPITAL = 'rwa-v11-joint-equity-capital';
export const JOINT_TEST_EQUITY_ORDERS = 'rwa-v11-joint-equity-orders';
export const JOINT_TEST_APPLICATIONS = 'rwa-v11-joint-applications';
export const JOINT_TEST_INCOME = 'rwa-v11-joint-income';
export const JOINT_TEST_CLAIM_EVENTS = 'rwa-v11-joint-claim-events';
export const JOINT_TEST_HISTORY_STATUS = 'rwa-v11-joint-history-status';
export const JOINT_TEST_CLAIM_BATCHES = 'rwa-v11-joint-claim-batches';
export const JOINT_TEST_CLAIM_FUNDING = 'rwa-v11-joint-claim-funding';
export const JOINT_TEST_CLAIM_OUTCOMES = 'rwa-v11-joint-claim-outcomes';
export const JOINT_TEST_ISSUER_OUTCOMES = 'rwa-v11-joint-issuer-outcomes';

export function jointTestEnabled(storage: Pick<Storage, 'getItem'>, hostname: string, capability = testHostEnabled()): boolean {
  return demoHostEnabled() || (capability && (hostname === '127.0.0.1' || hostname === 'localhost') && storage.getItem(JOINT_TEST_ENABLED) === '1');
}

export function syncJointIssuerOutcomes(state: AppState, storage: Pick<Storage, 'getItem'>): AppState {
  let raw: unknown;
  try { raw = JSON.parse(storage.getItem(JOINT_TEST_ISSUER_OUTCOMES) || '[]'); } catch { return state; }
  if (!Array.isArray(raw)) return state;
  let next = state;
  for (const value of raw) {
    const row = value as Record<string, unknown>;
    if (!row || typeof row.id !== 'string' || typeof row.targetId !== 'string' || typeof row.at !== 'string' || typeof row.result !== 'string'
        || next.mockEvents.some(event => event.id === row.id)) continue;
    const before = next;
    if (row.action === 'kyb' && next.company && next.kybStatus === '审核中' && next.kybApplication === row.targetId) {
      const statuses = { approved: '已通过', rejected: '未通过', needsMore: '待补件' } as const;
      const status = statuses[row.result as keyof typeof statuses];
      if (!status) continue;
      next = {
        ...next, kybStatus: status, kybStep: 5,
        wallets: status === '已通过' && !next.wallets.length
          ? [{ id: `WAL-MPC-${next.company?.registration || row.targetId}`, name: '企业 MPC 钱包',
            type: 'MPC 钱包', address: '0x1111111111111111111111111111111111111111',
            network: 'OP Mainnet', status: '生成中', isDefault: true }]
          : next.wallets,
      };
    }
    if (row.action === 'plan' && next.kybStatus === '已通过' && next.company?.registration === row.targetId && row.expectedPlan === next.plan) {
      const plans = { standard: 'Standard', free: 'Free', grace: '宽限期', expired: '已到期' } as const;
      const plan = plans[row.result as keyof typeof plans];
      if (!plan || next.plan === plan || !/^\d{4}-\d{2}-\d{2}T/.test(row.at)) continue;
      next = { ...next, plan, planEnd: plan === 'Standard' ? `${Number(row.at.slice(0, 4)) + 1}${row.at.slice(4, 10)}` : next.planEnd };
    }
    if (row.action === 'wallet' && ['ready', 'failed', 'unknown'].includes(row.result)
        && next.kybStatus === '已通过' && next.wallets.some(wallet => wallet.id === row.targetId && ['生成中', '待验证'].includes(wallet.status))) {
      const status = row.result === 'ready' ? '已验证' : row.result === 'failed' ? '验证失败' : '待核实';
      next = { ...next, wallets: next.wallets.map(wallet => wallet.id === row.targetId ? { ...wallet, status } : wallet) };
    }
    if (row.action === 'file' && ['ready', 'failed'].includes(row.result)) {
      const candidates = [
        ...next.assets.flatMap(item => item.files || []),
        ...next.instruments.flatMap(item => [...(item.files || []), ...(item.spv ? [item.spv.registrationFile, item.spv.assetAuthorityFile, item.spv.rightsFile] : [])]),
        ...next.offerings.flatMap(item => item.disclosureFiles || []),
        ...next.distributions.flatMap(item => item.proofFile ? [item.proofFile] : []),
        ...next.rentReports.map(item => item.proofFile), ...next.mockEvidenceFiles,
      ].filter(file => file.id === row.targetId && file.status === '待扫描');
      if (candidates.length !== 1) continue;
      const scan = (file: BusinessFile): BusinessFile =>
        file.id === row.targetId && file.status === '待扫描'
          ? { ...file, status: row.result === 'ready' ? '可引用' : '失败' } : file;
      const assets = next.assets.map(asset => ({ ...asset, files: asset.files?.map(scan) }));
      const instruments = next.instruments.map(instrument => ({
        ...instrument, files: instrument.files?.map(scan),
        spv: instrument.spv ? { ...instrument.spv,
          registrationFile: scan(instrument.spv.registrationFile),
          assetAuthorityFile: scan(instrument.spv.assetAuthorityFile),
          rightsFile: scan(instrument.spv.rightsFile) } : undefined,
      }));
      const offerings = next.offerings.map(offering => ({ ...offering, disclosureFiles: offering.disclosureFiles?.map(scan) }));
      const distributions = next.distributions.map(batch => {
        const proof = batch.proofFile;
        if (!proof || proof.id !== row.targetId || proof.status !== '待扫描') return batch;
        return { ...batch, proofFile: scan(proof), status: row.result === 'ready' && !batch.blockedReason ? '待复核' as const : batch.status };
      });
      const rentReports = next.rentReports.map(report => report.proofFile.id === row.targetId && report.proofFile.status === '待扫描'
        ? { ...report, proofFile: scan(report.proofFile), status: row.result === 'ready' ? '待确认' as const : report.status } : report);
      const mockEvidenceFiles = next.mockEvidenceFiles.map(scan);
      if (JSON.stringify([assets, instruments, offerings, distributions, rentReports, mockEvidenceFiles])
          !== JSON.stringify([next.assets, next.instruments, next.offerings, next.distributions, next.rentReports, next.mockEvidenceFiles]))
        next = ensureProjects({ ...next, assets, instruments, offerings, distributions, rentReports, mockEvidenceFiles });
    }
    if (row.action === 'issuance-execute' && row.result === 'processing') {
      const task = next.issuanceTasks.find(item => item.id === row.targetId);
      if (task && task.readinessFingerprint && task.readinessFingerprint === row.expectedFingerprint)
        next = advanceSandboxIssuance(next, task.offeringId, row.at).state;
    }
    if (row.action === 'issuance-result' && ['success', 'failed', 'unknown'].includes(row.result)) {
      const task = next.issuanceTasks.find(item => item.id === row.targetId);
      if (task && task.readinessFingerprint && task.readinessFingerprint === row.expectedFingerprint)
        next = resolveSandboxIssuance(next, task.offeringId, row.result as 'success' | 'failed' | 'unknown', row.at).state;
    }
    if (next !== before) next = { ...next, mockEvents: [...next.mockEvents, {
      id: row.id, offeringId: row.targetId, type: '企业服务结果', result: '已记录', time: row.at,
      detail: `原申请或服务对象 ${row.targetId} 的外部结果已回传`,
    }] };
  }
  return next;
}

/** Local browser test only: the fixed Issuer publication is authoritative; the sale status remains dynamic. */
export function jointPublications(state: AppState) {
  return state.publications.flatMap(publication => {
    const offering = state.offerings.find(row => row.id === publication.offeringId);
    if (!offering || offering.publicationStatus !== 'Sandbox 已发布') return [];
    try {
      const dto = buildPublishedOfferingDisclosure(publication);
      return [{ dto, sale: {
        escrow: publishedEscrow(state, dto),
        status: offering.subscriptionStatus,
        capacity: Math.max(0, offering.tokens - state.orders.filter(order => order.offeringId === offering.id && order.status !== '已取消' && !state.investors.find(investor => investor.id === order.investorId)?.requestKey?.startsWith('joint:')).reduce((sum, order) => sum + order.requested, 0)),
        businessDate: state.sandboxClock,
      } }];
    } catch {
      return [];
    }
  });
}

export function publishJointState(storage: Pick<Storage, 'getItem' | 'setItem'>, state: AppState, finalCandidate = false): void {
  if (/^\d{4}-\d{2}-\d{2}$/.test(state.sandboxClock) && storage.getItem('rwa-v11-demo-business-date') !== state.sandboxClock)
    storage.setItem('rwa-v11-demo-business-date', state.sandboxClock);
  const slug = state.publications[0]?.confirmedOffering?.issuer?.slug || state.portal.slug;
  const previous = (key: string): any[] => {
    try { const rows = JSON.parse(storage.getItem(key) || '[]'); return Array.isArray(rows) ? rows : []; }
    catch { return []; }
  };
  const preserve = (key: string) => previous(key).filter(row => row?.issuerId !== slug);
  const raw = JSON.stringify([
    ...previous(JOINT_TEST_PUBLICATIONS).filter(row => row?.dto?.issuer?.slug !== slug),
    ...jointPublications(state),
  ]);
  if (storage.getItem(JOINT_TEST_PUBLICATIONS) !== raw) storage.setItem(JOINT_TEST_PUBLICATIONS, raw);
  const announcements = JSON.stringify([
    ...previous(JOINT_TEST_EQUITY_ANNOUNCEMENTS).filter(row => row?.issuerSlug !== slug),
    ...jointEquityAnnouncements(state),
  ]);
  if (storage.getItem(JOINT_TEST_EQUITY_ANNOUNCEMENTS) !== announcements) storage.setItem(JOINT_TEST_EQUITY_ANNOUNCEMENTS, announcements);
  const equityCapitalRows = JSON.stringify([
    ...preserve(JOINT_TEST_EQUITY_CAPITAL),
    ...state.publications.flatMap(publication => {
      const offering = state.offerings.find(row => row.id === publication.offeringId && row.publicationStatus === 'Sandbox 已发布' && row.equity);
      const asset = state.assets.find(row => row.id === offering?.assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
      if (!offering || !asset || !slug) return [];
      const capital = equityCapital(state, asset.id, state.sandboxClock);
      return [{ issuerId: slug, offeringId: `${slug}--${offering.id}`, assetId: asset.id, asOf: state.sandboxClock,
        issuedShares: capital?.issued ?? null, registeredShares: capital?.registered ?? null,
        externalShares: capital?.external ?? null }];
    }),
  ]);
  if (storage.getItem(JOINT_TEST_EQUITY_CAPITAL) !== equityCapitalRows) storage.setItem(JOINT_TEST_EQUITY_CAPITAL, equityCapitalRows);
  const equityOrders = JSON.stringify([
    ...previous(JOINT_TEST_EQUITY_ORDERS).filter(row => row?.issuerId !== slug),
    ...state.orders.flatMap(order => {
      const offering = state.offerings.find(row => row.id === order.offeringId && (finalCandidate || row.equity));
      const publication = state.publications.find(row => row.offeringId === offering?.id);
      const investor = state.investors.find(row => row.id === order.investorId);
      const accountId = investor?.requestKey?.startsWith('joint:') ? investor.requestKey.slice(6) : '';
      if (!offering || !publication || !accountId || !order.requestKey) return [];
      const holder = state.holders.find(row => row.orderId === order.id && row.registration === '登记有效');
      const token = state.tokens.find(row => row.orderId === order.id && row.operation === 'Mint / 交付');
      const money = equityOrderMoney(state, order.id)!;
      return [{ issuerId: slug, accountId, requestId: order.requestKey,
        issuerOrderId: order.id, businessDate: order.created, localOrderId: `mock-${order.requestKey}`, offeringId: `${slug}--${offering.id}`,
        publicationId: publication.id, units: order.requested, amountCents: Math.round(order.amount * 100),
        payment: order.payment === '最终匹配' ? 'matched' : 'broadcast',
        allocatedUnits: order.confirmed || 0, allocation: order.confirmed ? 'confirmed' : 'pending',
        registration: holder ? 'confirmed' : 'pending', registeredAt: holder?.effectiveAt,
        delivery: token ? 'confirmed' : 'pending', deliveredAt: token?.time,
        refundDueCents: Math.round(money.refundDue * 100),
        refund: money.refundDue ? order.refundStatus === '处理中' ? 'processing'
          : order.refundStatus === '已核实到账' ? 'confirmed' : 'under-review' : 'none' }];
    }),
  ]);
  if (storage.getItem(JOINT_TEST_EQUITY_ORDERS) !== equityOrders) storage.setItem(JOINT_TEST_EQUITY_ORDERS, equityOrders);
  const incomeRows = jointPaidIncomes(state), claimRows = jointClaimEvents(state);
  const income = JSON.stringify([...preserve(JOINT_TEST_INCOME), ...incomeRows]);
  if (storage.getItem(JOINT_TEST_INCOME) !== income) storage.setItem(JOINT_TEST_INCOME, income);
  const claims = JSON.stringify([...preserve(JOINT_TEST_CLAIM_EVENTS), ...claimRows]);
  if (storage.getItem(JOINT_TEST_CLAIM_EVENTS) !== claims) storage.setItem(JOINT_TEST_CLAIM_EVENTS, claims);
  const batches = JSON.stringify([...preserve(JOINT_TEST_CLAIM_BATCHES), ...jointClaimBatches(state)]);
  if (storage.getItem(JOINT_TEST_CLAIM_BATCHES) !== batches) storage.setItem(JOINT_TEST_CLAIM_BATCHES, batches);
  const visiblePayments = new Set([...incomeRows.map(row => row.paymentId), ...claimRows.map(row => row.transactionReference)]);
  const visibleClaims = new Set(claimRows.map(row => row.id));
  // Seeded Issuer-only holders have no V account or claim history.
  const relevant = (holderId:string) => !finalCandidate || state.investors.some(i =>
    i.id === state.holders.find(h=>h.id===holderId)?.investorId && i.requestKey?.startsWith('joint:'));
  const history = JSON.stringify({ unavailable: claimRows.some(row => 'historyUnavailable' in row && row.historyUnavailable)
    || state.distributionPayments.some(row => relevant(row.holderId) && !visiblePayments.has(row.id))
    || state.distributions.some(batch => batch.items?.some(line => relevant(line.holderId) && line.claimRequestId && !visibleClaims.has(`joint-claim:${batch.id}:${line.holderId}`))) });
  if (storage.getItem(JOINT_TEST_HISTORY_STATUS) !== history) storage.setItem(JOINT_TEST_HISTORY_STATUS, history);
}

/** Console discovery only; the Issuer state remains authoritative for the funding transition. */
export function jointClaimBatches(state: AppState) {
  return state.distributions.flatMap(batch => {
    if (batch.paymentMethod !== 'claim' || !batch.calculationStatus || !batch.items?.length) return [];
    const publication = state.publications.find(row => row.offeringId === batch.offeringId);
    if (!publication) return [];
    return [{ batchId: batch.id, offeringId: batch.offeringId, publicationId: publication.id,
      issuerId: publication.confirmedOffering?.issuer?.slug,
      eventType: batch.eventType, status: batch.status, fundingStatus: batch.fundingStatus || '未备付',
      amountU: batch.gross, recipients: batch.items.length }];
  });
}

/** Apply only the external funding result for an already confirmed original Claim batch. */
export function syncJointClaimFunding(state: AppState, storage: Pick<Storage, 'getItem'>): AppState {
  let raw: unknown;
  try { raw = JSON.parse(storage.getItem(JOINT_TEST_CLAIM_FUNDING) || '[]'); } catch { return state; }
  if (!Array.isArray(raw)) return state;
  let next = state;
  for (const value of raw) {
    const row = value as Record<string, unknown>;
    if (typeof row?.batchId !== 'string' || typeof row.publicationId !== 'string' || typeof row.at !== 'string') continue;
    const batch = next.distributions.find(item => item.id === row.batchId);
    const publication = next.publications.find(item => item.id === row.publicationId && item.offeringId === batch?.offeringId);
    if (!publication) continue;
    const result = fundClaimBatch(next, row.batchId, row.at);
    if (result.changed) next = result.state;
  }
  return next;
}

/** Read the investor's original local request, then apply only results for that same Issuer line. */
export function syncJointClaimRequests(state: AppState, storage: Pick<Storage, 'getItem'>): AppState {
  let outcomes: unknown;
  try { outcomes = JSON.parse(storage.getItem(JOINT_TEST_CLAIM_OUTCOMES) || '[]'); } catch { outcomes = []; }
  let next = state;
  for (const source of jointClaimEvents(next)) {
    if ('historyUnavailable' in source && source.historyUnavailable) continue;
    let raw: unknown;
    try { raw = JSON.parse(storage.getItem(`rwa-mock-distribution:${encodeURIComponent(source.id)}`) || 'null'); } catch { continue; }
    const item = raw as Record<string, unknown> | null;
    if (!item || item.id !== source.id || item.method !== 'claim' || item.state !== 'processing'
      || typeof item.requestId !== 'string' || !item.requestId.trim()
      || item.accountId !== source.accountId || item.channelPath !== source.channelPath
      || item.orderId !== source.orderId || item.offeringId !== source.offeringId
      || item.sourceBatchId !== source.batchId || item.sourceHolderId !== source.holderId
      || item.sourcePublicationId !== source.publicationId || item.sourceAmountMicroU !== Math.round(source.amountU * 1e6)
      || item.kind !== source.kind || item.grossCents !== source.amountCents
      || (source.kind === 'principal' && (item.principalBasisId !== source.principalBasisId
        || item.sourcePrincipalBasisMicroU !== Math.round((source.principalBasisU || 0) * 1e6)))) continue;
    if (source.state === 'claimable') {
      const at = typeof item.updatedAt === 'string' ? item.updatedAt : '';
      const result = recordClaimRequest(next, source.batchId, source.holderId, item.requestId, at);
      if (result.changed) next = result.state;
    }
    const current = jointClaimEvents(next).find(row => row.id === source.id);
    if (!current || current.claimRequestId !== item.requestId || !['processing', 'unknown'].includes(current.state)
      || !Array.isArray(outcomes)) continue;
    const match = outcomes.find(value => {
      const row = value as Record<string, unknown>;
      return row?.eventId === source.id && row?.requestId === item.requestId
        && ['paid', 'failed', 'unknown'].includes(String(row?.action)) && typeof row?.at === 'string';
    }) as { action: 'paid' | 'failed' | 'unknown'; at: string } | undefined;
    if (match) {
      const result = recordClaimOutcome(next, source.batchId, source.holderId, item.requestId, match.action, match.at);
      if (result.changed) next = result.state;
    } else if (demoHostEnabled() && current.state === 'processing') {
      const key = `rwa-demo-claim-outcome:${source.accountId}`;
      const chosen = storage.getItem(key);
      const action = chosen === 'failed' || chosen === 'unknown' ? chosen : 'paid';
      const result = recordClaimOutcome(next, source.batchId, source.holderId, item.requestId, action, new Date().toISOString());
      if (result.changed) {
        next = result.state;
        if ('removeItem' in storage && typeof storage.removeItem === 'function') storage.removeItem(key);
      }
    }
  }
  return next;
}

/** Only confirmed, funded Issuer Claim lines can become investor claimable events. */
function currentJointClaimEvents(state: AppState) {
  return state.distributions.flatMap(batch => {
    if (batch.paymentMethod !== 'claim' || batch.fundingStatus !== '已备付' || !['已确认', '支付完成'].includes(batch.status)
      || !batch.holderSnapshotId || !batch.items?.length || !['租金收益', '债权利息', '债权本金', '股息分配'].includes(batch.eventType || '')
      || !equityDividendClaimReady(batch, state.sandboxClock)
      || (batch.claimProvision&&(!batch.claimProvision.openedAt||batch.claimProvision.scope!==batch.id||batch.claimProvision.source!=='sandbox-original-batch'||batch.claimProvision.fundedMicro<Math.round(batch.gross*1e6)))) return [];
    const snapshot = state.holderSnapshots.find(row => row.id === batch.holderSnapshotId && row.offeringId === batch.offeringId && row.recordDate === batch.recordDate);
    const publication = state.publications.find(row => row.offeringId === batch.offeringId);
    const slug = publication?.confirmedOffering?.issuer?.slug;
    const schedule = batch.eventType === '债权本金' ? state.debtSchedules.find(row => row.id === batch.debtScheduleId && row.offeringId === batch.offeringId && row.instrumentVersion === snapshot?.instrumentVersion) : undefined;
    if (!snapshot || !publication || !slug || (batch.eventType === '债权本金' && !schedule)) return [];
    const safetyError = distributionSafetyError(state, batch);
    if (safetyError) return [];
    const fixed = publication.confirmedOffering?.instrument;
    const dueDate = batch.equityDividend?.paymentDate || (fixed && contractPlan(fixed).rows.find(r=>
      r.recordDate===batch.recordDate && r.kind===(batch.eventType==='租金收益'?'rent':batch.eventType==='债权利息'?'interest':'principal'))?.dueDate);
    return batch.items.flatMap(line => {
      const lineOfferingId = batch.equityDividend ? line.offeringId : batch.offeringId;
      const lineSnapshot = batch.equityDividend ? state.holderSnapshots.find(row => batch.equityDividend!.snapshotIds.includes(row.id)
        && row.offeringId === lineOfferingId && row.recordDate === batch.recordDate) : snapshot;
      const linePublication = batch.equityDividend ? state.publications.find(row => row.offeringId === lineOfferingId) : publication;
      const lineSlug = linePublication?.confirmedOffering?.issuer?.slug;
      if (!lineSnapshot || !linePublication || !lineSlug) return [];
      if (safetyError && (!line.claimRequestId || !["processing", "unknown", "failed", "paid"].includes(line.claimState || ""))) return [];
      if (line.claimRequestId && !["processing", "unknown", "failed", "paid"].includes(line.claimState || "")) return [];
      const fixed = lineSnapshot.lines.find(row => row.holderId === line.holderId && row.investorId === line.investorId && row.rights === line.basis);
      const holder = state.holders.find(row => row.id === line.holderId && row.investorId === line.investorId && row.orderId === fixed?.orderId && row.offeringId === lineOfferingId && ['登记有效', '模拟已清偿'].includes(row.registration));
      const order = state.orders.find(row => row.id === holder?.orderId && row.investorId === line.investorId && row.offeringId === lineOfferingId && row.status === '已完成' && row.requestKey);
      const investor = state.investors.find(row => row.id === line.investorId && row.requestKey?.startsWith('joint:'));
      const accountId = investor?.requestKey?.slice('joint:'.length);
      const channelPath = accountId?.slice(0, accountId.lastIndexOf(':'));
      const payment = state.distributionPayments.find(row => row.batchId === batch.id && row.holderId === line.holderId && row.intentId === `claim:${line.claimRequestId}`);
      if (!fixed || !holder || !order || !investor || !accountId || !channelPath || !['/m', `/v/${lineSlug}`].includes(channelPath)
        || !['待支付', '处理中', 'Unknown', '失败', '支付完成'].includes(line.status)
        || (line.claimState === 'paid' && payment?.status !== '已支付')
        || (line.claimState === 'unknown' && payment?.status !== 'Unknown')
        || (line.claimState === 'failed' && payment?.status !== '失败')
        || !Number.isSafeInteger(Math.round(line.amount * 1e6)) || line.amount <= 0 || (schedule && line.amount > fixed.rights)) return [];
      const stateValue = line.claimState === 'paid' ? 'paid' : line.claimState === 'failed' ? 'failed'
        : line.claimState === 'unknown' ? 'unknown' : line.claimState === 'processing' ? 'processing' : 'claimable';
      return [{ id: `joint-claim:${batch.id}:${line.holderId}`, batchId: batch.id, holderId: line.holderId,
        holderSnapshotId: lineSnapshot.id, principalBasisId: schedule?.id, principalBasisU: schedule ? fixed.rights : undefined,
        publicationId: linePublication.id, accountId, channelPath, orderId: `mock-${order.requestKey}`,
        orderRequestId: order.requestKey, claimRequestId: line.claimRequestId, state: stateValue,
        offeringId: `${lineSlug}--${lineOfferingId}`, issuerId: lineSlug,
        kind: batch.eventType === '债权本金' ? 'principal' : batch.eventType === '债权利息' ? 'interest' : batch.eventType === '股息分配' ? 'dividend' : 'participation',
        period: batch.period, recordDate: batch.recordDate, dueDate,
        amountCents: Math.max(batch.equityDividend ? 1 : 0, Math.round(line.amount * 100)), amountU: line.amount,
        fundedAt: batch.fundedAt, updatedAt: line.claimAt || batch.fundedAt, transactionReference: payment?.id }];
    });
  });
}

/** Existing requests and payment facts remain readable when calculation sources need recovery. */
export function jointClaimEvents(state: AppState) {
  const current = currentJointClaimEvents(state);
  const visible = new Set(current.map(row => row.id));
  const historical = state.distributions.flatMap(batch => {
    if (batch.paymentMethod !== 'claim' || !['租金收益', '债权利息', '债权本金', '股息分配'].includes(batch.eventType || '')) return [];
    return (batch.items || []).flatMap(line => {
      const lineOfferingId = batch.equityDividend ? line.offeringId : batch.offeringId;
      const publications = state.publications.filter(row => row.offeringId === lineOfferingId);
      const publication = publications.length === 1 ? publications[0] : undefined;
      const slug = publication?.confirmedOffering?.issuer?.slug;
      if (!publication || !slug) return [];
      const id = `joint-claim:${batch.id}:${line.holderId}`;
      if (visible.has(id) || !line.claimRequestId) return [];
      const holders = state.holders.filter(row => row.id === line.holderId && row.investorId === line.investorId && row.offeringId === lineOfferingId);
      const holder = holders.length === 1 ? holders[0] : undefined;
      const orders = state.orders.filter(row => row.id === holder?.orderId && row.investorId === line.investorId && row.offeringId === lineOfferingId && row.status === '已完成' && row.requestKey);
      const investors = state.investors.filter(row => row.id === line.investorId && row.requestKey?.startsWith('joint:'));
      if (!holder || orders.length !== 1 || investors.length !== 1) return [];
      const order = orders[0], accountId = investors[0].requestKey!.slice('joint:'.length);
      const channelPath = accountId.slice(0, accountId.lastIndexOf(':'));
      if (!['/m', `/v/${slug}`].includes(channelPath)) return [];
      const payments = state.distributionPayments.filter(row => row.batchId === batch.id && row.holderId === line.holderId);
      if (payments.length > 1) return [];
      const payment = payments[0];
      if (payment && (payment.intentId !== `claim:${line.claimRequestId}` || payment.environment !== 'Sandbox'
        || !['已支付', '失败', 'Unknown'].includes(payment.status))) return [];
      const amount = payment?.amount ?? line.amount, at = payment?.at || line.claimAt;
      if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 1e6))
        || !at || !Number.isFinite(Date.parse(at))) return [];
      const stateValue = payment?.status === '已支付' ? 'paid' : payment?.status === '失败' ? 'failed'
        : payment?.status === 'Unknown' ? 'unknown' : line.claimState === 'processing' ? 'processing' : 'unknown';
      const lineSnapshot = batch.equityDividend ? state.holderSnapshots.find(row => batch.equityDividend!.snapshotIds.includes(row.id) && row.offeringId === lineOfferingId) : undefined;
      return [{ id, batchId: batch.id, holderId: line.holderId, holderSnapshotId: lineSnapshot?.id || batch.holderSnapshotId,
        principalBasisId: batch.eventType === '债权本金' ? batch.debtScheduleId : undefined, principalBasisU: undefined,
        publicationId: publication.id, accountId, channelPath, orderId: `mock-${order.requestKey}`,
        orderRequestId: order.requestKey, claimRequestId: line.claimRequestId, state: stateValue,
        offeringId: `${slug}--${lineOfferingId}`, issuerId: slug,
        kind: batch.eventType === '债权本金' ? 'principal' : batch.eventType === '债权利息' ? 'interest' : batch.eventType === '股息分配' ? 'dividend' : 'participation',
        period: batch.period, recordDate: batch.recordDate, dueDate: batch.equityDividend?.paymentDate,
        amountCents: Math.max(batch.equityDividend ? 1 : 0, Math.round(amount * 100)), amountU: amount,
        fundedAt: batch.fundedAt, updatedAt: at, transactionReference: payment?.id, historyUnavailable: true as const }];
    });
  });
  return [...current, ...historical];
}

/** Issuer's paid income ledger is projected read-only to the matching browser-created order. */
export function jointPaidIncomes(state: AppState) {
  const incomes = state.investorIncomes.flatMap(income => {
    const batch = state.distributions.find(row => row.id === income.batchId);
    if (batch?.paymentMethod === 'claim') return [];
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
    if (batch?.paymentMethod === 'claim') return [];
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
  const visible = new Set(principal.map(row => row.paymentId));
  const historicalPrincipal = state.distributionPayments.flatMap(payment => {
    if (visible.has(payment.id) || payment.status !== '已支付' || payment.environment !== 'Sandbox'
      || !Number.isFinite(payment.amount) || payment.amount <= 0 || !Number.isSafeInteger(Math.round(payment.amount * 1e6))
      || !Number.isFinite(Date.parse(payment.at))) return [];
    const batches = state.distributions.filter(row => row.id === payment.batchId && row.eventType === '债权本金' && row.paymentMethod !== 'claim');
    if (batches.length !== 1) return [];
    const batch = batches[0];
    const holders = state.holders.filter(row => row.id === payment.holderId && row.offeringId === batch.offeringId);
    if (holders.length !== 1) return [];
    const holder = holders[0];
    const orders = state.orders.filter(row => row.id === holder.orderId && row.investorId === holder.investorId
      && row.offeringId === batch.offeringId && row.status === '已完成' && row.requestKey);
    const investors = state.investors.filter(row => row.id === holder.investorId && row.requestKey?.startsWith('joint:'));
    const publications = state.publications.filter(row => row.offeringId === batch.offeringId);
    if (orders.length !== 1 || investors.length !== 1 || publications.length !== 1
      || state.distributionPayments.filter(row => row.id === payment.id).length !== 1) return [];
    const order = orders[0], publication = publications[0], slug = publication.confirmedOffering?.issuer?.slug;
    const accountId = investors[0].requestKey!.slice('joint:'.length);
    const channelPath = accountId.slice(0, accountId.lastIndexOf(':'));
    if (!slug || !['/m', `/v/${slug}`].includes(channelPath)) return [];
    return [{ id: `joint-principal:${payment.id}`, paymentId: payment.id, batchId: batch.id,
      principalBasisId: undefined, holderSnapshotId: batch.holderSnapshotId, principalBasisU: undefined,
      publicationId: publication.id, accountId, channelPath, requestId: order.requestKey,
      orderId: `mock-${order.requestKey}`, offeringId: `${slug}--${batch.offeringId}`, issuerId: slug,
      kind: 'principal' as const, period: batch.period, recordDate: batch.recordDate,
      amountCents: Math.round(payment.amount * 100), amountU: payment.amount, paidAt: payment.at, historyUnavailable: true as const }];
  });
  return [...incomes, ...principal, ...historicalPrincipal];
}

export function submitJointListingApplication(storage: Pick<Storage, 'getItem' | 'setItem'>, publicationId: string, offeringId: string, issuerSlug: string, at: string): boolean {
  const id = `${issuerSlug}--${offeringId}`;
  const raw = JSON.parse(storage.getItem(JOINT_TEST_APPLICATIONS) || '[]') as unknown;
  if (!Array.isArray(raw) || !publicationId || !offeringId || !issuerSlug) return false;
  const exists = raw.some(row => row?.offeringId === id && row?.publicationId === publicationId);
  if (!exists) storage.setItem(JOINT_TEST_APPLICATIONS, JSON.stringify([...raw, { offeringId: id, publicationId, requestedAt: at }]));
  if (demoHostEnabled()) {
    const decisions = JSON.parse(storage.getItem('rwa-v11-joint-listings') || '[]') as unknown;
    if (Array.isArray(decisions) && !decisions.some(row => row?.offeringId === id && row?.publicationId === publicationId)) {
      storage.setItem('rwa-v11-joint-listings', JSON.stringify([...decisions, {
        offeringId: id, publicationId, channel: 'M', review: '已批准', publication: '已上架', reviewedAt: at,
      }]));
    }
  }
  return !exists;
}
