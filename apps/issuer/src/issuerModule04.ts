import {contractPlan} from './fulfillmentTerms.ts';
import { distributionSafetyError } from "./distributionSafety.ts";
import { equityDividendClaimReady } from "./equityDividend.ts";
import { allocateByRights } from "./distributionAmounts.ts";
import { microAmount, propertyRentAllocation, propertyRentSourceError } from './rentEntitlements.ts';
import { verifyHolderSnapshot } from './holderHistory.ts';
import { isValidIsoDate } from './v11Instrument.ts';
import type { AppState, BusinessFile, Distribution, RentReport } from "./data.ts";
import { nextNumericId } from "./issuerModule01.ts";
import type { MockResult } from "./issuerModule03.ts";

const noChange = (state: AppState, error?: string): MockResult => ({ state, changed: false, error });
const yesChange = (state: AppState): MockResult => ({ state, changed: true });
const round6 = (value: number) => Math.round((value + Number.EPSILON) * 1_000_000) / 1_000_000;

export function createRentReport(state: AppState, input: {
  offeringId: string; period: string; recordDate: string; sourceAmountCny?: number;
  sourceAmount?: number; sourceCurrency?: string;
  exchangeRate?: number; deductionsU: number; proofFile: BusinessFile; at: string;
  sourceReportId?: string; periodFrom?: string; periodTo?: string; note?: string;
}): MockResult {
  const offering = state.offerings.find(row => row.id === input.offeringId);
  const instrument = offering?.confirmationSnapshot?.instrument;
  if (!offering || instrument?.type !== "收益参与权" || offering.publicationStatus !== "Sandbox 已发布") return noChange(state, "请选择已 Sandbox 发布的住宅收益 Offering");
  const structured=Number(instrument.terms?.fulfillmentSchema)===1;
  const contractual=structured?contractPlan(instrument).rows.find(r=>r.kind==="rent"&&r.from===input.periodFrom&&r.to===input.periodTo&&r.recordDate===input.recordDate):undefined;
  if(structured&&!contractual)return noChange(state,"收益期间及登记日须与本期固定合同计划一致");
  if(!structured&&(!/^\d{4}-\d{2}$/.test(input.period)||input.recordDate.slice(0,7)!==input.period))return noChange(state,"收益周期与 Record Date 不一致");
  if(!isValidIsoDate(input.recordDate)||(!structured&&!isValidIsoDate(input.period+"-01")))return noChange(state,"收益期间或登记日无效");
  const periodFrom=input.periodFrom||input.period+"-01",periodTo=input.periodTo||new Date(Date.UTC(Number(input.period.slice(0,4)),Number(input.period.slice(5)),0)).toISOString().slice(0,10);
  if(!isValidIsoDate(periodFrom)||!isValidIsoDate(periodTo)||periodFrom>periodTo||(!structured&&(periodFrom.slice(0,7)!==input.period||periodTo.slice(0,7)!==input.period)))return noChange(state,"收益期间起止日期不一致");
  if(structured&&input.period!==(periodFrom.slice(0,7)===periodTo.slice(0,7)?periodFrom.slice(0,7):periodFrom+"～"+periodTo))return noChange(state,"收益期间标识不一致");
  if(state.rentReports.some(r=>r.offeringId===input.offeringId&&(r.periodFrom||r.period+"-01")<=periodTo&&(r.periodTo||r.recordDate)>=periodFrom))return noChange(state,"本期权益已有重叠收益来源，不能重复汇总已分配月份");
  if (state.rentReports.some(row => row.offeringId === input.offeringId && row.period === input.period)) return noChange(state, "本期租金已上报，不能重复创建");
  if (input.sourceAmountCny !== undefined || (input.sourceCurrency && input.sourceCurrency !== "USDT") || (input.exchangeRate !== undefined && input.exchangeRate !== 1))
    return noChange(state, "新租金上报仅支持 USDT；历史原币记录保留原值，不在此换算");
  const sourceAmount = input.sourceAmount;
  const sourceCurrency = "USDT";
  if (!Number.isFinite(sourceAmount) || sourceAmount === undefined || sourceAmount < 0 || (!structured && sourceAmount === 0) || !Number.isFinite(input.deductionsU) || input.deductionsU < 0)
    return noChange(state, "租金或扣除金额无效");
  const asset = state.assets.find(row => row.id === offering.assetId);
  const assetCurrency = asset?.details?.netRentCurrency || asset?.details?.monthlyRentCurrency;
  if (assetCurrency && assetCurrency !== sourceCurrency) return noChange(state, "租金上报币种与当前资产原币不一致");
  const netU = round6(sourceAmount - input.deductionsU);
  try { microAmount(sourceAmount);microAmount(input.deductionsU); }catch(e){return noChange(state,String(e));}
  if(input.deductionsU>sourceAmount)return noChange(state,'费用扣项不得超过物业总收入');
  if (netU < 0 || (!structured && netU === 0)) return noChange(state, "本期可分配净额必须大于零");
  if (!input.proofFile?.name || input.proofFile.category !== "收益依据") return noChange(state, "缺少实际租金收入证明文件引用");
  const id = nextNumericId("RPT", state.rentReports, 3000);
  const report: RentReport = { id, offeringId: input.offeringId, period: input.period, recordDate: input.recordDate,
    amountBasis:'property-net-v1',assetId:offering.assetId,sourceReportId:input.sourceReportId||id,periodFrom,periodTo,note:input.note,
    sourceAmount, sourceCurrency,
    exchangeRate: 1, deductionsU: input.deductionsU,
    netU, proofFile: structuredClone(input.proofFile), status: input.proofFile.status === "可引用" ? "待确认" : "资料待扫描",
    environment: "Sandbox", createdAt: input.at };
  const existing=state.rentReports.filter(r=>state.offerings.find(o=>o.id===r.offeringId)?.assetId===offering.assetId&&(r.periodFrom||r.period+"-01")<=periodTo&&(r.periodTo||r.recordDate)>=periodFrom);
  if(existing.length&&!input.sourceReportId)return noChange(state,'同物业同期间已有源记录，请引用原物业收益，不能复制全额池');
  if(input.sourceReportId){const source=state.rentReports.find(r=>r.id===input.sourceReportId&&r.amountBasis==='property-net-v1'&&r.assetId===offering.assetId&&r.period===input.period);if(!source||source.sourceReportId!==source.id||source.recordDate!==input.recordDate||source.netU!==netU||source.sourceAmount!==sourceAmount||source.deductionsU!==input.deductionsU||source.periodFrom!==periodFrom||source.periodTo!==periodTo)return noChange(state,'物业源记录、金额或快照日期不一致');}
  return yesChange({ ...state, rentReports: [...state.rentReports, report] });
}

/** Only unconfirmed, unshared property reports can be corrected in place. */
export function revisePendingRentReport(state:AppState, original:RentReport, input:Parameters<typeof createRentReport>[1]):MockResult {
  const report=state.rentReports.find(r=>r.id===original.id);
  if (!report || report.status!=='待确认' || report.amountBasis!=='property-net-v1' ||
      JSON.stringify(report)!==JSON.stringify(original) || report.noPayable ||
      state.distributions.some(b=>b.reportId===report.id))
    return noChange(state,'收益记录已变化，请重新核对');
  if (report.sourceReportId!==report.id || state.rentReports.some(r=>r.id!==report.id && r.sourceReportId===report.id))
    return noChange(state,'同一收益已被多个期次引用，请核对原始来源');
  if (input.offeringId!==report.offeringId || input.period!==report.period || input.recordDate!==report.recordDate ||
      input.periodFrom!==report.periodFrom || input.periodTo!==report.periodTo || input.sourceReportId)
    return noChange(state,'不能更改原期次、收益期间或登记日');
  const checked=createRentReport({...state,rentReports:state.rentReports.filter(r=>r.id!==report.id)},input);
  if (!checked.changed) return noChange(state,checked.error);
  const revised=checked.state.rentReports.at(-1)!;
  return yesChange({...state,rentReports:state.rentReports.map(r=>r.id===report.id
    ? {...revised,id:r.id,sourceReportId:r.id,createdAt:r.createdAt} : r)});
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
  return allocateByRights(amount, lines);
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
  if(report.noPayable||report.netU<=0)return noChange(state,"本期无正额应付，不创建零金额支付批次");
  const sourceError=propertyRentSourceError(state,report);if(sourceError)return noChange(state,sourceError);
  let items: NonNullable<Distribution["items"]>;
  let calculation:ReturnType<typeof propertyRentAllocation>;
  try { verifyHolderSnapshot(state,snapshot);calculation=propertyRentAllocation(offering.confirmationSnapshot!.instrument,snapshot.lines,report.netU);items=calculation.items;if(!items.length||items.some(l=>l.amount<=0))throw Error('有效比例为零或金额低于最小支付单位，不能创建正额批次'); }
  catch (error) { return noChange(state, String(error)); }
  const id = nextNumericId("DST", state.distributions, 1000);
  const batch: Distribution = { id, offeringId: report.offeringId, period: report.period, recordDate: report.recordDate,
    gross: calculation.gross, status: "待复核", recipients: items.length, eventType: "租金收益", instrumentId: offering.instrumentId,
    createdAt:at,rentBasis:{schema:'property-net-v1',assetId:offering.assetId,sourceReportId:report.sourceReportId||report.id,netMicro:Number(microAmount(report.netU)),ratioPercent:calculation.ratioPercent,targetMicro:Number(microAmount(calculation.gross))},
    reportId: report.id, holderSnapshotId: snapshot.id, calculationStatus: "已计算", paymentStatus: "未发起",
    paymentMethod, ...(paymentMethod === "claim" ? { fundingStatus: "未备付" as const } : {}),
    sourceAmount: report.sourceAmount ?? report.sourceAmountCny, sourceCurrency: report.sourceCurrency ?? "CNY", exchangeRate: report.exchangeRate,
    proofFile: structuredClone(report.proofFile), items };
  const historyError = distributionSafetyError(state, batch);
  if (historyError) return noChange(state, historyError);
  return yesChange({ ...state, distributions: [...state.distributions, batch] });
}

export function confirmRentBatch(state: AppState, batchId: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const historyError = distributionSafetyError(state, batch); if (historyError) return noChange(state, historyError); }
  if (!batch || batch.eventType !== "租金收益" || !batch.reportId || !batch.holderSnapshotId) return noChange(state, "住宅租金批次不存在");
  if (batch.status === "已确认" || batch.status === "支付完成") return noChange(state);
  if (batch.status !== "待复核") return noChange(state, "批次状态不允许确认");
  const report = state.rentReports.find(row => row.id === batch.reportId);
  const snapshot = state.holderSnapshots.find(row => row.id === batch.holderSnapshotId);
  const offering = state.offerings.find(row => row.id === batch.offeringId);
  if (report?.status !== "已确认" || report.period !== batch.period || report.recordDate !== batch.recordDate
    || report.offeringId !== batch.offeringId || !batch.rentBasis
    || snapshot?.recordDate !== batch.recordDate || snapshot?.offeringId !== batch.offeringId
    || !offering || snapshot.instrumentVersion !== offering.instrumentVersion)
    return noChange(state, "收益上报或持有人快照引用失效");
  if (batch.items?.length !== snapshot.lines.length || batch.items.some(line => !snapshot.lines.some(holder =>
    holder.holderId === line.holderId && holder.investorId === line.investorId && holder.rights === line.basis)))
    return noChange(state, "分配明细与固定持有人快照不一致");
  if (round6(batch.items?.reduce((sum, line) => sum + line.amount, 0) || 0) !== batch.gross) return noChange(state, "分配明细与总额不一致");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, status: "已确认", confirmedAt:new Date().toISOString(),items: row.items?.map(line => ({ ...line, status: "待支付" })) } : row) });
}

/** External funding result for an existing Claim batch; no investor event or payment is created here. */
export function fundClaimBatch(state: AppState, batchId: string, at: string, open = true, fundingAmount?: number): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const error = distributionSafetyError(state, batch); if (error) return noChange(state, error); }
  const snapshot = state.holderSnapshots.find(row => row.id === batch?.holderSnapshotId);
  if (!batch || batch.paymentMethod !== "claim" || batch.status !== "已确认" || batch.fundingStatus !== "未备付"
    || batch.paymentStatus !== "未发起" || !Number.isFinite(Date.parse(at))
    || (!batch.equityDividend && (!snapshot || snapshot.offeringId !== batch.offeringId || snapshot.recordDate !== batch.recordDate))
    || !batch.items?.length || (!batch.equityDividend && batch.items.length !== snapshot?.lines.length)
    || batch.items.some(line => line.status !== "待支付" || !Number.isFinite(line.amount) || line.amount <= 0
      || (!batch.equityDividend && !snapshot?.lines.some(holder => holder.holderId === line.holderId && holder.investorId === line.investorId && holder.rights === line.basis)))
    || Math.round(batch.items.reduce((sum, line) => sum + line.amount, 0) * 1e6) !== Math.round(batch.gross * 1e6)
    || state.distributionPayments.some(row => row.batchId === batchId))
    return noChange(state, "领取批次未确认、快照不一致或已有支付记录，不能备付");
  const fundedMicro=Math.round((fundingAmount??batch.gross)*1e6);if(!Number.isSafeInteger(fundedMicro)||fundedMicro<=0||fundedMicro>Math.round(batch.gross*1e6)||(open&&fundedMicro<Math.round(batch.gross*1e6)))return noChange(state,"备付金额无效或不足以开放领取");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, fundingStatus: "已备付", fundedAt: at, claimProvision:{source:"sandbox-original-batch",scope:row.id,fundedMicro,openedAt:open?at:undefined,eligibleHolderIds:open?row.items!.map(l=>l.holderId):[]} } : row) });
}

/** The original investor request is recorded once; later outcomes resolve that same request. */
export function recordClaimRequest(state: AppState, batchId: string, holderId: string, requestId: string, at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const error = distributionSafetyError(state, batch); if (error) return noChange(state, error); }
  const line = batch?.items?.find(row => row.holderId === holderId);
  const snapshot = state.holderSnapshots.find(row => row.id === batch?.holderSnapshotId && row.offeringId === batch?.offeringId && row.recordDate === batch?.recordDate);
  if (!batch || !line || (!snapshot && !batch.equityDividend) || batch.paymentMethod !== "claim" || batch.fundingStatus !== "已备付"
    || (batch.claimProvision && (!batch.claimProvision.openedAt || !batch.claimProvision.eligibleHolderIds.includes(holderId) || batch.claimProvision.scope!==batch.id || batch.claimProvision.fundedMicro < Math.round(batch.gross*1e6)))
    || batch.status !== "已确认" || line.status !== "待支付" || line.claimRequestId
    || !requestId.trim() || !Number.isFinite(Date.parse(at))
    || !equityDividendClaimReady(batch, state.sandboxClock)
    || (!batch.equityDividend && !snapshot?.lines.some(row => row.holderId === holderId && row.investorId === line.investorId && row.rights === line.basis))
    || state.distributionPayments.some(row => row.batchId === batchId && row.holderId === holderId))
    return noChange(state, "原领取请求与已备付批次不匹配");
  return yesChange({ ...state, distributions: state.distributions.map(row => row.id === batchId
    ? { ...row, items: row.items?.map(item => item.holderId === holderId
      ? { ...item, status: "处理中" as const, claimRequestId: requestId, claimState: "processing" as const, claimAt: at } : item) } : row) });
}

export function recordClaimOutcome(state: AppState, batchId: string, holderId: string, requestId: string,
  outcome: "paid" | "failed" | "unknown", at: string): MockResult {
  const batch = state.distributions.find(row => row.id === batchId);
  if (batch) { const error = distributionSafetyError(state, batch); if (error) return noChange(state, error); }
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
  if (batch) { const error = distributionSafetyError(state, batch); if (error) return noChange(state, error); }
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

export function openClaimBatch(state:AppState,batchId:string,at:string):MockResult {
 const b=state.distributions.find(b=>b.id===batchId);if(!b||b.status!=="已确认"||b.paymentMethod!=="claim")return noChange(state,"批次未确认或不采用领取安排");
 const error=distributionSafetyError(state,b);if(error)return noChange(state,error);
 if(!b.claimProvision||b.claimProvision.scope!==b.id||b.claimProvision.source!=="sandbox-original-batch"||b.claimProvision.fundedMicro<Math.round(b.gross*1e6)||b.fundingStatus!=="已备付"||!equityDividendClaimReady(b,state.sandboxClock))return noChange(state,"须足额可信备付并到达约定支付日后开放领取");
 if(b.claimProvision.openedAt)return noChange(state);if(!Number.isFinite(Date.parse(at)))return noChange(state,"开放时间无效");
 return yesChange({...state,distributions:state.distributions.map(r=>r.id===batchId?{...r,claimProvision:{...r.claimProvision!,openedAt:at,eligibleHolderIds:r.items!.map(l=>l.holderId)}}:r)});
}

export function confirmNoRentPayable(state:AppState,reportId:string,at:string):MockResult {
 const r=state.rentReports.find(r=>r.id===reportId);if(!r||r.status!=="已确认"||r.netU!==0||r.recordDate>state.sandboxClock)return noChange(state,"须核对已确认的真实零净收益及合法登记日");
 if(r.noPayable)return noChange(state);const snap=state.holderSnapshots.find(s=>s.offeringId===r.offeringId&&s.recordDate===r.recordDate),ins=state.offerings.find(o=>o.id===r.offeringId)?.confirmationSnapshot?.instrument;
 if(!snap||!ins||Number(ins.terms?.fulfillmentSchema)!==1)return noChange(state,"缺少固定合同及合法登记日名册");
 if(state.distributions.some(b=>b.reportId===reportId))return noChange(state,"已有批次，请继续原批次");
 try{verifyHolderSnapshot(state,snap);const value=propertyRentAllocation(ins,snap.lines,0);if(value.gross!==0)throw Error("无应付核算不一致");}catch(e){return noChange(state,String(e));}
 return yesChange({...state,rentReports:state.rentReports.map(x=>x.id===r.id?{...x,noPayable:{at,snapshotId:snap.id,reason:"实际物业收入扣费后净收益为零，经企业核对本期无应付"}}:x)});
}

export function supplementClaimFunding(state:AppState,id:string,at:string):MockResult {
 const b=state.distributions.find(b=>b.id===id),p=b?.claimProvision;if(!b||b.status!=="已确认"||!p||p.scope!==id||p.source!=="sandbox-original-batch"||p.openedAt||!Number.isFinite(Date.parse(at)))return noChange(state,"须核对原未开放批次及备付凭证");
 const error=distributionSafetyError(state,b);if(error)return noChange(state,error);if(p.fundedMicro>=Math.round(b.gross*1e6))return noChange(state);
 return yesChange({...state,distributions:state.distributions.map(x=>x.id===id?{...x,fundedAt:at,claimProvision:{...p,fundedMicro:Math.round(b.gross*1e6)}}:x)});
}
