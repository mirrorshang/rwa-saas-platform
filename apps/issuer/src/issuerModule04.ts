import { debtBatchError } from "./debtEntitlements.ts";
import { distributionHistoryError } from "./holderHistory.ts";
import type { AppState, BusinessFile, Distribution, RentReport } from "./data.ts";
import { nextNumericId } from "./issuerModule01.ts";
import type { MockResult } from "./issuerModule03.ts";

const noChange = (state: AppState, error?: string): MockResult => ({ state, changed: false, error });
const yesChange = (state: AppState): MockResult => ({ state, changed: true });
const round6 = (value: number) => Math.round((value + Number.EPSILON) * 1_000_000) / 1_000_000;

export function createRentReport(state: AppState, input: {
  offeringId: string; period: string; recordDate: string; sourceAmountCny?: number;
  sourceAmount?: number; sourceCurrency?: string;
  exchangeRate: number; deductionsU: number; proofFile: BusinessFile; at: string;
}): MockResult {
  const offering = state.offerings.find(row => row.id === input.offeringId);
  const instrument = state.instruments.find(row => row.id === offering?.instrumentId);
  if (!offering || instrument?.type !== "收益参与权" || offering.publicationStatus !== "Sandbox 已发布") return noChange(state, "请选择已 Sandbox 发布的住宅收益 Offering");
  if (!/^\d{4}-\d{2}$/.test(input.period) || !/^\d{4}-\d{2}-\d{2}$/.test(input.recordDate) || input.recordDate.slice(0, 7) !== input.period)
    return noChange(state, "收益周期与 Record Date 不一致");
  if (state.rentReports.some(row => row.offeringId === input.offeringId && row.period === input.period)) return noChange(state, "本期租金已上报，不能重复创建");
  const sourceAmount = input.sourceAmount ?? input.sourceAmountCny;
  const sourceCurrency = input.sourceAmount === undefined && input.sourceAmountCny !== undefined ? "CNY" : input.sourceCurrency;
  if (!sourceCurrency || !/^[A-Z]{3}$/.test(sourceCurrency) || !Number.isFinite(sourceAmount) || !sourceAmount || sourceAmount <= 0 || !Number.isFinite(input.exchangeRate) || input.exchangeRate <= 0 || !Number.isFinite(input.deductionsU) || input.deductionsU < 0)
    return noChange(state, "租金、演示换算或扣除金额无效");
  const asset = state.assets.find(row => row.id === offering.assetId);
  const assetCurrency = asset?.details?.netRentCurrency || asset?.details?.monthlyRentCurrency;
  if (assetCurrency && assetCurrency !== sourceCurrency) return noChange(state, "租金上报币种与当前资产原币不一致");
  const netU = round6(sourceAmount / input.exchangeRate - input.deductionsU);
  if (netU <= 0) return noChange(state, "本期可分配净额必须大于零");
  if (!input.proofFile?.name || input.proofFile.category !== "收益依据") return noChange(state, "缺少实际租金收入证明文件引用");
  const id = nextNumericId("RPT", state.rentReports, 3000);
  const report: RentReport = { id, offeringId: input.offeringId, period: input.period, recordDate: input.recordDate,
    sourceAmount, sourceCurrency, ...(sourceCurrency === "CNY" ? { sourceAmountCny: sourceAmount } : {}),
    exchangeRate: input.exchangeRate, deductionsU: input.deductionsU,
    netU, proofFile: structuredClone(input.proofFile), status: input.proofFile.status === "可引用" ? "待确认" : "资料待扫描",
    environment: "Sandbox", createdAt: input.at };
  return yesChange({ ...state, rentReports: [...state.rentReports, report] });
}

export function scanRentReportProof(state: AppState, reportId: string): MockResult {
  const report = state.rentReports.find(row => row.id === reportId);
  if (!report) return noChange(state, "租金上报不存在");
  if (report.proofFile.status === "可引用") return noChange(state);
  if (report.proofFile.status !== "待扫描") return noChange(state, "证明文件状态不可扫描");
  return yesChange({ ...state, rentReports: state.rentReports.map(row => row.id === reportId
    ? { ...row, proofFile: { ...row.proofFile, status: "可引用" }, status: "待确认" } : row) });
}

export function confirmRentReport(state: AppState, reportId: string, at: string): MockResult {
  const report = state.rentReports.find(row => row.id === reportId);
  if (!report) return noChange(state, "租金上报不存在");
  if (report.status === "已确认") return noChange(state);
  if (report.status !== "待确认" || report.proofFile.status !== "可引用") return noChange(state, "收益依据尚未可引用");
  return yesChange({ ...state, rentReports: state.rentReports.map(row => row.id === reportId
    ? { ...row, status: "已确认", confirmedAt: at } : row) });
}

export function splitBySnapshot(amount: number, lines: { holderId: string; investorId: string; rights: number }[]) {
  const totalMicro = Math.round(amount * 1_000_000);
  const totalRights = lines.reduce((sum, line) => sum + line.rights, 0);
  if (!Number.isSafeInteger(totalMicro) || totalMicro <= 0 || !Number.isFinite(totalRights) || totalRights <= 0 || lines.some(line => !Number.isFinite(line.rights) || line.rights <= 0))
    throw new Error("金额或快照权益无效");
  const shares = lines.map(line => Math.floor(totalMicro * line.rights / totalRights));
  const remainder = totalMicro - shares.reduce((sum, value) => sum + value, 0);
  const winner = lines.map((line, index) => ({ index, rights: line.rights, id: line.holderId }))
    .sort((a, b) => b.rights - a.rights || a.id.localeCompare(b.id))[0].index;
  shares[winner] += remainder;
  return lines.map((line, index) => ({ holderId: line.holderId, investorId: line.investorId,
    basis: line.rights, amount: shares[index] / 1_000_000, status: "待确认" }));
}

export function createRentBatch(state: AppState, reportId: string, at: string, paymentMethod: "push" | "claim" = "push"): MockResult {
  if (!["push", "claim"].includes(paymentMethod)) return noChange(state, "请选择有效的批次支付安排");
  const report = state.rentReports.find(row => row.id === reportId);
  if (!report || report.status !== "已确认") return noChange(state, "请先确认实际租金上报");
  const offering = state.offerings.find(row => row.id === report.offeringId);
  const snapshot = state.holderSnapshots.find(row => row.offeringId === report.offeringId && row.recordDate === report.recordDate);
  if (!offering || !snapshot || snapshot.environment !== "Sandbox" || snapshot.instrumentVersion !== offering.instrumentVersion)
    return noChange(state, "缺少对应 Record Date 的固定持有人快照或权益版本不符");
  if (state.distributions.some(row => row.offeringId === report.offeringId && row.eventType === "租金收益" && row.period === report.period && row.status !== "已作废"))
    return noChange(state, "同一 Offering 和收益周期已有分配批次");
  let items: NonNullable<Distribution["items"]>;
  try { items = splitBySnapshot(report.netU, snapshot.lines); }
  catch (error) { return noChange(state, String(error)); }
  const id = nextNumericId("DST", state.distributions, 1000);
  const batch: Distribution = { id, offeringId: report.offeringId, period: report.period, recordDate: report.recordDate,
    gross: report.netU, status: "待复核", recipients: items.length, eventType: "租金收益", instrumentId: offering.instrumentId,
    reportId: report.id, holderSnapshotId: snapshot.id, calculationStatus: "已计算", paymentStatus: "未发起",
    paymentMethod, ...(paymentMethod === "claim" ? { fundingStatus: "未备付" as const } : {}),
    sourceAmount: report.sourceAmount ?? report.sourceAmountCny, sourceCurrency: report.sourceCurrency ?? "CNY", exchangeRate: report.exchangeRate,
    proofFile: structuredClone(report.proofFile), items };
  const historyError = distributionHistoryError(state, batch);
  if (historyError) return noChange(state, historyError);
  return yesChange({ ...state, distributions: [...state.distributions, batch] });
}

export function confirmRentBatch(state: AppState, batchId: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionHistoryError(state, batch); if (historyError) return noChange(state, historyError); }
  if (!batch || batch.eventType !== "租金收益" || !batch.reportId || !batch.holderSnapshotId) return noChange(state, "住宅租金批次不存在");
  if (batch.status === "已确认" || batch.status === "支付完成") return noChange(state);
  if (batch.status !== "待复核") return noChange(state, "批次状态不允许确认");
  const report = state.rentReports.find(row => row.id === batch.reportId);
  const snapshot = state.holderSnapshots.find(row => row.id === batch.holderSnapshotId);
  const offering = state.offerings.find(row => row.id === batch.offeringId);
  if (report?.status !== "已确认" || report.period !== batch.period || report.recordDate !== batch.recordDate
    || report.offeringId !== batch.offeringId || report.netU !== batch.gross
    || snapshot?.recordDate !== batch.recordDate || snapshot?.offeringId !== batch.offeringId
    || !offering || snapshot.instrumentVersion !== offering.instrumentVersion)
    return noChange(state, "收益上报或持有人快照引用失效");
  if (batch.items?.length !== snapshot.lines.length || batch.items.some(line => !snapshot.lines.some(holder =>
    holder.holderId === line.holderId && holder.investorId === line.investorId && holder.rights === line.basis)))
    return noChange(state, "分配明细与固定持有人快照不一致");
  if (round6(batch.items?.reduce((sum, line) => sum + line.amount, 0) || 0) !== batch.gross) return noChange(state, "分配明细与总额不一致");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, status: "已确认", items: row.items?.map(line => ({ ...line, status: "待支付" })) } : row) });
}

/** External funding result for an existing Claim batch; no investor event or payment is created here. */
export function fundClaimBatch(state: AppState, batchId: string, at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionHistoryError(state, batch); if (historyError) return noChange(state, historyError); }
  if (batch) { const error = debtBatchError(state, batch); if (error) return noChange(state, error); }
  const snapshot = state.holderSnapshots.find(row => row.id === batch?.holderSnapshotId);
  if (!batch || batch.paymentMethod !== "claim" || batch.status !== "已确认" || batch.fundingStatus !== "未备付"
    || batch.paymentStatus !== "未发起" || !Number.isFinite(Date.parse(at))
    || !snapshot || snapshot.offeringId !== batch.offeringId || snapshot.recordDate !== batch.recordDate
    || !batch.items?.length || batch.items.length !== snapshot.lines.length
    || batch.items.some(line => line.status !== "待支付" || !Number.isFinite(line.amount) || line.amount <= 0
      || !snapshot.lines.some(holder => holder.holderId === line.holderId && holder.investorId === line.investorId && holder.rights === line.basis))
    || Math.round(batch.items.reduce((sum, line) => sum + line.amount, 0) * 1e6) !== Math.round(batch.gross * 1e6)
    || state.distributionPayments.some(row => row.batchId === batchId))
    return noChange(state, "领取批次未确认、快照不一致或已有支付记录，不能备付");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, fundingStatus: "已备付", fundedAt: at } : row) });
}

/** The original investor request is recorded once; later outcomes resolve that same request. */
export function recordClaimRequest(state: AppState, batchId: string, holderId: string, requestId: string, at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionHistoryError(state, batch); if (historyError) return noChange(state, historyError); }
  if (batch) { const error = debtBatchError(state, batch); if (error) return noChange(state, error); }
  const line = batch?.items?.find(row => row.holderId === holderId);
  const snapshot = state.holderSnapshots.find(row => row.id === batch?.holderSnapshotId && row.offeringId === batch?.offeringId && row.recordDate === batch?.recordDate);
  if (!batch || !line || !snapshot || batch.paymentMethod !== "claim" || batch.fundingStatus !== "已备付"
    || batch.status !== "已确认" || line.status !== "待支付" || line.claimRequestId
    || !requestId.trim() || !Number.isFinite(Date.parse(at))
    || !snapshot.lines.some(row => row.holderId === holderId && row.investorId === line.investorId && row.rights === line.basis)
    || state.distributionPayments.some(row => row.batchId === batchId && row.holderId === holderId))
    return noChange(state, "原领取请求与已备付批次不匹配");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, items: row.items?.map(item => item.holderId === holderId
      ? { ...item, status: "处理中" as const, claimRequestId: requestId, claimState: "processing" as const, claimAt: at } : item) } : row) });
}

export function recordClaimOutcome(state: AppState, batchId: string, holderId: string, requestId: string,
  outcome: "paid" | "failed" | "unknown", at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionHistoryError(state, batch); if (historyError) return noChange(state, historyError); }
  if (batch) { const error = debtBatchError(state, batch); if (error) return noChange(state, error); }
  const line = batch?.items?.find(row => row.holderId === holderId);
  if (!batch || !line || batch.paymentMethod !== "claim" || batch.fundingStatus !== "已备付"
    || !["已确认", "支付完成"].includes(batch.status) || line.claimRequestId !== requestId || !requestId.trim()
    || !Number.isFinite(Date.parse(at)) || !["processing", "unknown"].includes(line.claimState || "")
    || (line.claimState === "unknown" && outcome === "unknown")
    || state.investorIncomes.some(row => row.batchId === batchId && row.holderId === holderId))
    return noChange(state, "领取结果须对应原处理中的请求");
  const intentId = `claim:${requestId}`;
  const previous = state.distributionPayments.find(row => row.batchId === batchId && row.holderId === holderId);
  if (previous && (previous.intentId !== intentId || previous.status !== "Unknown")) return noChange(state);
  const paymentId = previous?.id || nextNumericId("DPA", state.distributionPayments, 3000);
  const payment = { id: paymentId, batchId, holderId, intentId, amount: line.amount,
    status: (outcome === "paid" ? "已支付" : outcome === "failed" ? "失败" : "Unknown") as "已支付" | "失败" | "Unknown",
    environment: "Sandbox" as const, at };
  const payments = previous ? state.distributionPayments.map(row => row.id === previous.id ? payment : row)
    : [...state.distributionPayments, payment];
  const items = batch.items!.map(row => row.holderId === holderId
    ? { ...row, status: (outcome === "paid" ? "支付完成" : outcome === "failed" ? "失败" : "Unknown") as "支付完成" | "失败" | "Unknown",
      claimState: outcome, claimAt: at } : row);
  const paidCount = items.filter(row => row.status === "支付完成").length;
  const paymentStatus = paidCount === items.length ? "支付完成" : paidCount > 0 ? "部分成功"
    : items.some(row => row.status === "Unknown") ? "Unknown"
      : items.some(row => row.status === "失败") ? "失败" : "未发起";
  const incomes = outcome === "paid" && batch.eventType !== "债权本金"
    ? [...state.investorIncomes, { id: nextNumericId("INC", state.investorIncomes, 3000), batchId,
      holderId, investorId: line.investorId, paymentId, amount: line.amount,
      status: "Sandbox 模拟到账" as const, at }] : state.investorIncomes;
  return yesChange({ ...state, distributionPayments: payments, investorIncomes: incomes,
    distributions: state.distributions.map(row => row.id === batchId ? { ...row, items, paymentStatus,
      status: paymentStatus === "支付完成" ? "支付完成" : "已确认",
      paidAt: paymentStatus === "支付完成" ? at : row.paidAt } : row) });
}

export function payMockDistributionLine(state: AppState, batchId: string, holderId: string,
  intentId: string, outcome: "success" | "failed" | "unknown", at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionHistoryError(state, batch); if (historyError) return noChange(state, historyError); }
  if (batch) { const error = debtBatchError(state, batch); if (error) return noChange(state, error); }
  const line = batch?.items?.find(row => row.holderId === holderId);
  if (!batch || !line || !["已确认", "支付完成"].includes(batch.status)) return noChange(state, "批次尚未确认或收款明细不存在");
  if (batch.paymentMethod === "claim") return noChange(state, "领取批次须处理投资者原 Claim 请求，不能执行直接支付");
  if (state.distributionPayments.some(row => row.batchId === batchId && row.holderId === holderId && row.status === "已支付")) return noChange(state);
  if (line.status === "支付完成" || state.investorIncomes.some(row => row.batchId === batchId && row.holderId === holderId)) return noChange(state);
  if (!intentId.trim()) return noChange(state, "支付意图编号不能为空");
  const previous = state.distributionPayments.find(row => row.batchId === batchId && row.holderId === holderId && row.intentId === intentId);
  if (previous && previous.status !== "Unknown") return noChange(state);
  if (!previous && state.distributionPayments.some(row => row.batchId === batchId && row.holderId === holderId && row.status === "Unknown")) return noChange(state, "原支付结果 Unknown，必须查询原意图");
  if (previous && outcome === "unknown") return noChange(state);
  const paymentId = previous?.id || nextNumericId("DPA", state.distributionPayments, 3000);
  const status = outcome === "success" ? "已支付" : outcome === "failed" ? "失败" : "Unknown";
  const payment = { id: paymentId, batchId, holderId, intentId, amount: line.amount,
    status: status as "已支付" | "失败" | "Unknown", environment: "Sandbox" as const, at };
  const payments = previous ? state.distributionPayments.map(row => row.id === paymentId ? payment : row)
    : [...state.distributionPayments, payment];
  const updatedLines = batch.items!.map(row => row.holderId === holderId
    ? { ...row, status: outcome === "success" ? "支付完成" : status } : row);
  const paidCount = updatedLines.filter(row => row.status === "支付完成").length;
  const paymentStatus = paidCount === updatedLines.length ? "支付完成" : paidCount > 0 ? "部分成功"
    : updatedLines.some(row => row.status === "Unknown") ? "Unknown"
      : updatedLines.some(row => row.status === "失败") ? "失败" : "未发起";
  const incomes = outcome === "success" && batch.eventType !== "债权本金"
    ? [...state.investorIncomes, { id: nextNumericId("INC", state.investorIncomes, 3000), batchId,
      holderId, investorId: line.investorId, paymentId, amount: line.amount,
      status: "Sandbox 模拟到账" as const, at }] : state.investorIncomes;
  return yesChange({ ...state, distributionPayments: payments, investorIncomes: incomes,
    distributions: state.distributions.map(row => row.id === batchId
      ? { ...row, items: updatedLines, paymentStatus,
        status: paymentStatus === "支付完成" ? "支付完成" : "已确认",
        paidAt: paymentStatus === "支付完成" ? at : row.paidAt } : row) });
}
