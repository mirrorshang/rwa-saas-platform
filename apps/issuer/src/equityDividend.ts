import type { AppState, BusinessFile, Distribution, HolderSnapshot } from "./data.ts";
import { DIRECT_EQUITY_SUBTYPE, equityCapital } from "./directEquity.ts";
import { businessDay, verifyHolderSnapshot } from "./holderHistory.ts";
import { createHolderSnapshot } from "./issuerModule03.ts";
import { nextNumericId } from "./issuerModule01.ts";
import type { MockResult } from "./issuerModule03.ts";

const unchanged = (state: AppState, error: string): MockResult => ({ state, changed: false, error });
const validDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value + "T00:00:00Z").toISOString().slice(0, 10) === value;
const micro = (value: string): number | undefined => {
  const parts = /^(\d+)(?:\.(\d{1,6}))?$/.exec(value.trim());
  if (!parts) return undefined;
  const amount = Number(BigInt(parts[1]) * 1_000_000n + BigInt((parts[2] || "").padEnd(6, "0")));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : undefined;
};
const positiveMicroBig = (value: string): bigint | undefined => {
  const parts = /^(\d+)(?:\.(\d{1,6}))?$/.exec(value.trim());
  if (!parts) return undefined;
  const amount = BigInt(parts[1]) * 1_000_000n + BigInt((parts[2] || "").padEnd(6, "0"));
  return amount > 0n ? amount : undefined;
};
const convertedMicroU = (originalAmount: string, rateUPerUnit: string): bigint | undefined => {
  const original = positiveMicroBig(originalAmount);
  const rate = positiveMicroBig(rateUPerUnit);
  return original && rate ? (original * rate + 500_000n) / 1_000_000n : undefined;
};
export function convertEquityDividendAmountU(originalAmount: string, rateUPerUnit: string): string | undefined {
  const amount = convertedMicroU(originalAmount, rateUPerUnit);
  if (!amount || amount > BigInt(Number.MAX_SAFE_INTEGER)) return undefined;
  const fraction = String(amount % 1_000_000n).padStart(6, "0").replace(/0+$/, "");
  return `${amount / 1_000_000n}${fraction ? `.${fraction}` : ""}`;
}

export interface EquityDividendInput {
  assetId: string; eventKey: string; title: string; period: string; resolutionDate: string;
  recordDate: string; paymentDate: string; eligibleShares: number; approvedAmountU: string;
  resolutionFile: BusinessFile; deductionsU?: Record<string, string>; at: string;
  currency?: string; originalAmount?: string; rateUPerUnit?: string;
  rateCheckedAt?: string; fxEvidence?: BusinessFile;
}

export interface EquityDividendDraft extends Omit<EquityDividendInput, 'at'> {
  id: string;
  updatedAt: string;
}

/** A draft records the decision inputs; it never fixes a shareholder snapshot before Record Date. */
export function saveEquityDividendDraft(state: AppState, input: EquityDividendInput, draftId?: string): MockResult {
  if (draftId && !state.equityDividendDrafts.some(row => row.id === draftId)) return unchanged(state, '草稿不存在');
  const asset = state.assets.find(row => row.id === input.assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
  if (!asset || !input.eventKey.trim() || !input.title.trim() || !input.period.trim()
    || !validDay(input.resolutionDate) || !validDay(input.recordDate) || !validDay(input.paymentDate)
    || input.resolutionDate > state.sandboxClock || input.paymentDate < input.recordDate
    || !Number.isSafeInteger(input.eligibleShares) || input.eligibleShares <= 0
    || !micro(input.approvedAmountU) || input.resolutionFile?.category !== '分红决议' || !input.resolutionFile.id
    || input.resolutionFile.status !== '可引用') return unchanged(state, '请核对分红决议、日期、资格股数、金额与文件');
  if (input.currency && input.currency !== 'U' && (!/^[A-Z]{3}$/.test(input.currency)
    || !input.originalAmount || !input.rateUPerUnit || !input.rateCheckedAt
    || !validDay(input.rateCheckedAt) || input.rateCheckedAt > state.sandboxClock
    || input.fxEvidence?.category !== '汇率依据' || input.fxEvidence.status !== '可引用'
    || convertedMicroU(input.originalAmount, input.rateUPerUnit) !== BigInt(micro(input.approvedAmountU)!)))
    return unchanged(state, '请核对原币金额、汇率及依据');
  if (state.distributions.some(row => row.eventType === '股息分配' && row.equityDividend?.assetId === input.assetId
    && row.equityDividend.eventKey === input.eventKey.trim() && row.status !== '已取消'))
    return unchanged(state, '该分红事项已有批次');
  if (state.equityDividendDrafts.some(row => row.id !== draftId && row.assetId === input.assetId && row.eventKey === input.eventKey.trim()))
    return unchanged(state, '该分红事项已有草稿');
  const { at, ...fields } = input;
  const draft: EquityDividendDraft = { ...structuredClone(fields), id: draftId || `EDD-${crypto.randomUUID()}`, updatedAt: at };
  return { changed: true, state: { ...state, equityDividendDrafts: draftId
    ? state.equityDividendDrafts.map(row => row.id === draftId ? draft : row)
    : [...state.equityDividendDrafts, draft] } };
}

export function deleteEquityDividendDraft(state: AppState, draftId: string): MockResult {
  if (!state.equityDividendDrafts.some(row => row.id === draftId)) return unchanged(state, '草稿不存在');
  return { changed: true, state: { ...state, equityDividendDrafts: state.equityDividendDrafts.filter(row => row.id !== draftId) } };
}

/** One evidenced corporate event covers every published RWA offering of the company. */
export function createEquityDividend(state: AppState, input: EquityDividendInput): MockResult {
  const asset = state.assets.find(row => row.id === input.assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
  if (!asset || !input.eventKey.trim() || !input.title.trim() || !input.period.trim()) return unchanged(state, "请选择普通股资产并填写分红事项、名称及期间");
  if (!validDay(input.resolutionDate) || !validDay(input.recordDate) || !validDay(input.paymentDate)
    || input.resolutionDate > input.paymentDate || input.paymentDate < input.recordDate
    || !validDay(state.sandboxClock) || input.recordDate > state.sandboxClock
    || input.resolutionDate > state.sandboxClock)
    return unchanged(state, "分红决议日、登记日或支付日无效；决议和登记日须已发生，支付日不得早于两者");
  if (input.resolutionFile?.category !== "分红决议" || input.resolutionFile.status !== "可引用" || !input.resolutionFile.id)
    return unchanged(state, "缺少可引用的有效分红决议文件");
  if (state.distributions.some(row => row.eventType === "股息分配" && row.equityDividend?.assetId === input.assetId
    && row.equityDividend.eventKey === input.eventKey.trim()
    && (row.status !== "已作废" || state.distributionPayments.some(payment => payment.batchId === row.id))))
    return unchanged(state, "同一企业的同一分红事项已有有效批次");
  const approvedMicroU = micro(input.approvedAmountU);
  const currency = input.currency || "U";
  if (currency !== "U" && (!/^[A-Z]{3}$/.test(currency) || !input.originalAmount || !input.rateUPerUnit
    || !input.rateCheckedAt || !validDay(input.rateCheckedAt) || input.rateCheckedAt > state.sandboxClock
    || input.fxEvidence?.category !== "汇率依据" || input.fxEvidence.status !== "可引用"
    || !input.fxEvidence.id || !approvedMicroU
    || convertedMicroU(input.originalAmount, input.rateUPerUnit) !== BigInt(approvedMicroU)))
    return unchanged(state, "原币分红金额、汇率、核对日、换算依据或折 U 金额不可核对");
  const capital = equityCapital(state, asset.id, input.recordDate);
  if (!approvedMicroU || !capital || !Number.isSafeInteger(input.eligibleShares)
    || input.eligibleShares <= 0 || input.eligibleShares > capital.issued
    || input.eligibleShares < capital.registered) return unchanged(state, "登记日股本、全体合资格股份数或批准金额不可核对");
  let next = state;
  const sources = state.offerings.filter(offering => offering.assetId === asset.id && offering.equity
    && state.holders.some(holder => holder.offeringId === offering.id && holder.effectiveAt
      && businessDay(holder.effectiveAt) <= input.recordDate));
  if (!sources.length) return unchanged(state, "登记日没有已登记的平台股东");
  const snapshots: HolderSnapshot[] = [];
  for (const offering of sources) {
    if (!offering.confirmed || offering.publicationStatus !== "Sandbox 已发布") return unchanged(state, "股东来源 Offering 未完成发布");
    let snapshot = next.holderSnapshots.find(row => row.offeringId === offering.id && row.recordDate === input.recordDate);
    if (!snapshot) {
      const result = createHolderSnapshot(next, offering.id, input.recordDate, input.at);
      if (!result.changed) return unchanged(state, result.error || "无法固定登记日股东快照");
      next = result.state;
      snapshot = next.holderSnapshots.at(-1);
    }
    if (!snapshot || snapshot.snapshotVersion !== 2) return unchanged(state, "缺少可验证的历史股东快照");
    try { verifyHolderSnapshot(next, snapshot); } catch (error) { return unchanged(state, String(error)); }
    snapshots.push(snapshot);
  }
  const holders = snapshots.flatMap(snapshot => snapshot.lines.map(line => ({ ...line, offeringId: snapshot.offeringId })));
  const platformShares = holders.reduce((sum, line) => sum + line.rights, 0);
  if (!Number.isSafeInteger(platformShares) || platformShares !== capital.registered || platformShares > input.eligibleShares)
    return unchanged(state, "登记日平台股数与股本及历史登记来源不一致");
  const externalShares = input.eligibleShares - platformShares;
  const all = [...holders.map(line => ({ key: line.holderId, shares: line.rights })), { key: "~external", shares: externalShares }]
    .map(row => ({ ...row,
      gross: Number(BigInt(approvedMicroU) * BigInt(row.shares) / BigInt(input.eligibleShares)),
      remainder: BigInt(approvedMicroU) * BigInt(row.shares) % BigInt(input.eligibleShares) }));
  let remainder = approvedMicroU - all.reduce((sum, row) => sum + row.gross, 0);
  for (const row of [...all].sort((a, b) => a.remainder === b.remainder ? a.key.localeCompare(b.key) : a.remainder > b.remainder ? -1 : 1)) {
    if (!remainder) break;
    row.gross += 1; remainder -= 1;
  }
  const externalGrossMicroU = all.find(row => row.key === "~external")!.gross;
  const items: NonNullable<Distribution["items"]> = [];
  let deductionsMicroU = 0;
  for (const line of holders) {
    const grossMicroU = all.find(row => row.key === line.holderId)!.gross;
    const deductionMicroU = input.deductionsU?.[line.holderId] ? micro(input.deductionsU[line.holderId]) : 0;
    if (deductionMicroU === undefined || deductionMicroU > grossMicroU || grossMicroU - deductionMicroU <= 0)
      return unchanged(state, "股东扣项无效或分配净额不足六位小数");
    deductionsMicroU += deductionMicroU;
    items.push({ holderId: line.holderId, investorId: line.investorId, offeringId: line.offeringId,
      basis: line.rights, grossMicroU, deductionMicroU, amount: (grossMicroU - deductionMicroU) / 1_000_000, status: "待复核" });
  }
  const platformGrossMicroU = approvedMicroU - externalGrossMicroU;
  const id = nextNumericId("DST", next.distributions, 1000);
  const anchor = sources[0];
  const batch: Distribution = { id, offeringId: anchor.id, instrumentId: anchor.instrumentId,
    period: input.period.trim(), recordDate: input.recordDate, gross: (platformGrossMicroU - deductionsMicroU) / 1_000_000,
    status: "待复核", recipients: items.length, eventType: "股息分配", paymentMethod: "claim",
    fundingStatus: "未备付", paymentStatus: "未发起", calculationStatus: "已计算",
    holderSnapshotId: snapshots[0].id, proofFile: structuredClone(input.resolutionFile), items,
    equityDividend: { assetId: asset.id, eventKey: input.eventKey.trim(), title: input.title.trim(),
      resolutionDate: input.resolutionDate, paymentDate: input.paymentDate, approvedMicroU,
      eligibleShares: input.eligibleShares, issuedShares: capital.issued, platformShares, externalShares,
      externalGrossMicroU, platformGrossMicroU, deductionsMicroU,
      resolutionFile: structuredClone(input.resolutionFile), capitalEvidence: structuredClone(capital.evidence),
      capitalVersion: capital.version, snapshotIds: snapshots.map(row => row.id),
      ...(currency === "U" ? {} : { originalCurrency: currency, originalAmount: input.originalAmount,
        rateUPerUnit: input.rateUPerUnit, rateCheckedAt: input.rateCheckedAt,
        fxEvidence: structuredClone(input.fxEvidence!) }) } };
  const error = equityDividendSafetyError(next, batch);
  return error ? unchanged(state, error) : { state: { ...next, distributions: [...next.distributions, batch] }, changed: true };
}

/** Verify immutable source IDs and exact six-decimal arithmetic before any money mutation. */
export function equityDividendSafetyError(state: AppState, batch: Distribution): string | undefined {
  if (batch.eventType !== "股息分配") return undefined;
  const source = batch.equityDividend;
  if (source?.originalCurrency && (source.originalCurrency === "U" || !/^[A-Z]{3}$/.test(source.originalCurrency)
    || !source.originalAmount || !source.rateUPerUnit || !source.rateCheckedAt
    || !validDay(source.rateCheckedAt) || !source.fxEvidence?.id || source.fxEvidence.category !== "汇率依据"
    || source.fxEvidence.status !== "可引用" || !Number.isSafeInteger(source.approvedMicroU)
    || convertedMicroU(source.originalAmount, source.rateUPerUnit) !== BigInt(source.approvedMicroU)))
    return "原币分红汇率、换算依据或折 U 金额不一致";
  if (!source || batch.paymentMethod !== "claim" || !source.eventKey?.trim()
    || !Array.isArray(source.snapshotIds) || !source.resolutionFile?.id || source.resolutionFile.status !== "可引用"
    || source.resolutionFile.category !== "分红决议" || !source.capitalEvidence?.id
    || !Number.isSafeInteger(source.approvedMicroU) || source.approvedMicroU <= 0
    || !Number.isSafeInteger(source.eligibleShares) || source.eligibleShares <= 0
    || !Number.isSafeInteger(source.issuedShares) || source.issuedShares < source.eligibleShares
    || !Number.isSafeInteger(source.platformShares) || source.platformShares <= 0
    || !Number.isSafeInteger(source.externalShares) || source.externalShares < 0
    || !Number.isSafeInteger(source.platformGrossMicroU) || source.platformGrossMicroU <= 0
    || !Number.isSafeInteger(source.externalGrossMicroU) || source.externalGrossMicroU < 0
    || !Number.isSafeInteger(source.deductionsMicroU) || source.deductionsMicroU < 0
    || source.platformShares + source.externalShares !== source.eligibleShares
    || source.platformGrossMicroU + source.externalGrossMicroU !== source.approvedMicroU
    || source.platformGrossMicroU - source.deductionsMicroU !== Math.round(batch.gross * 1e6)
    || !validDay(source.paymentDate) || source.paymentDate < batch.recordDate)
    return "股息决议、股本快照或六位小数金额不一致";
  if (state.distributions.some(row => row.id !== batch.id && row.eventType === "股息分配"
    && row.equityDividend?.assetId === source.assetId && row.equityDividend.eventKey === source.eventKey
    && (row.status !== "已作废" || state.distributionPayments.some(payment => payment.batchId === row.id))))
    return "同一企业分红事项存在重复有效批次";
  const snapshots = source.snapshotIds.map(id => state.holderSnapshots.find(row => row.id === id && row.recordDate === batch.recordDate));
  if (!snapshots.length || snapshots.some(row => !row || row.snapshotVersion !== 2)) return "缺少登记日历史股东快照";
  try { snapshots.forEach(row => verifyHolderSnapshot(state, row!)); } catch (error) { return String(error); }
  const lines = snapshots.flatMap(snapshot => snapshot!.lines.map(line => ({ ...line, offeringId: snapshot!.offeringId })));
  if (lines.reduce((sum, line) => sum + line.rights, 0) !== source.platformShares
    || lines.length !== batch.items?.length || new Set(lines.map(row => row.holderId)).size !== lines.length)
    return "股息明细与登记日平台股份不一致";
  const allocations = [...lines.map(line => ({ key: line.holderId, shares: line.rights })),
    { key: "~external", shares: source.externalShares }].map(row => ({ ...row,
      gross: Number(BigInt(source.approvedMicroU) * BigInt(row.shares) / BigInt(source.eligibleShares)),
      remainder: BigInt(source.approvedMicroU) * BigInt(row.shares) % BigInt(source.eligibleShares) }));
  let tail = source.approvedMicroU - allocations.reduce((sum, row) => sum + row.gross, 0);
  for (const row of [...allocations].sort((a, b) => a.remainder === b.remainder
    ? a.key.localeCompare(b.key) : a.remainder > b.remainder ? -1 : 1)) {
    if (!tail) break;
    row.gross++; tail--;
  }
  if (allocations.find(row => row.key === "~external")?.gross !== source.externalGrossMicroU)
    return "外部股东分红汇总与全体股份比例不一致";
  for (const line of batch.items || []) {
    const historic = lines.find(row => row.holderId === line.holderId);
    if (!historic || historic.investorId !== line.investorId || historic.rights !== line.basis
      || historic.offeringId !== line.offeringId || !Number.isSafeInteger(line.grossMicroU)
      || !Number.isSafeInteger(line.deductionMicroU) || line.grossMicroU! <= line.deductionMicroU!
      || Math.round(line.amount * 1e6) !== line.grossMicroU! - line.deductionMicroU!
      || allocations.find(row => row.key === line.holderId)?.gross !== line.grossMicroU)
      return "股息明细与历史股份、扣项或净额不一致";
  }
  if (batch.items!.reduce((sum, line) => sum + line.grossMicroU!, 0) !== source.platformGrossMicroU
    || batch.items!.reduce((sum, line) => sum + line.deductionMicroU!, 0) !== source.deductionsMicroU
    || batch.items!.reduce((sum, line) => sum + Math.round(line.amount * 1e6), 0) !== Math.round(batch.gross * 1e6))
    return "股息平台毛额、净额及备付金额不一致";
  return undefined;
}

export function confirmEquityDividend(state: AppState, batchId: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId && row.eventType === "股息分配");
  if (!batch || batch.status !== "待复核") return unchanged(state, "股息批次不存在或已确认");
  const error = equityDividendSafetyError(state, batch);
  if (error) return unchanged(state, error);
  return { changed: true, state: { ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, status: "已确认", items: row.items?.map(line => ({ ...line, status: "待支付" })) } : row) } };
}

export function equityDividendClaimReady(batch: Distribution, at: string): boolean {
  try { return batch.eventType !== "股息分配" || businessDay(at) >= (batch.equityDividend?.paymentDate || "9999-12-31"); }
  catch { return false; }
}
