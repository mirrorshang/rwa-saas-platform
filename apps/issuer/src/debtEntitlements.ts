import { actual365MonthlyInterest } from "./actual365.ts";
import type { AppState, Distribution, HolderSnapshot } from "./data.ts";
import { verifyHolderSnapshot } from "./holderHistory.ts";
import { canonicalTokenMapping, isValidIsoDate } from "./v11Instrument.ts";

export function fixedDebtBasis(state: AppState, offeringId: string) {
  const offering = state.offerings.find(o => o.id === offeringId);
  const snapshot = offering?.confirmationSnapshot;
  const instrument = snapshot?.instrument;
  if (!offering || !snapshot || !offering.confirmed || offering.publicationStatus !== "Sandbox 已发布" || instrument?.type !== "债权" || instrument.id !== offering.instrumentId || instrument.version !== offering.instrumentVersion) throw Error("缺少已确认债权 Offering 和权益版本");
  const principal = Number(instrument.terms?.principal), annualRate = Number(instrument.terms?.annualRate);
  const startDate = String(instrument.terms?.startDate || ""), maturityDate = String(instrument.terms?.maturityDate || "");
  const units = instrument.totalRights / instrument.tokenCap;
  if (!Number.isSafeInteger(principal) || principal <= 0 || principal !== instrument.totalRights || !Number.isSafeInteger(instrument.tokenCap) || instrument.tokenCap <= 0 || !Number.isSafeInteger(units) || units <= 0 || snapshot.offeringTerms.tokens !== offering.tokens || offering.tokens > instrument.tokenCap || snapshot.offeringTerms.price !== offering.price) throw Error("缺少一致的名义本金、法律权益总量或 Token 容量映射");
  if (instrument.mappingSchemaVersion === 2 || instrument.termsSchemaVersion === 2) {
    const core = instrument.files?.find(f => f.id === instrument.mappingBasisFileId && f.category === "核心协议");
    if (instrument.mappingSchemaVersion !== 2 || instrument.legalUnitsPerToken !== units || !core || core.status !== "可引用" || core.version !== instrument.mappingBasisFileVersion || !instrument.mappingConfirmedAt || instrument.terms?.tokenLegalMapping !== canonicalTokenMapping(instrument)) throw Error("缺少已确认的核心协议版本及 Token 法律权益映射");
  }
  if (instrument.terms?.interestMethod !== "Actual/365 Fixed" || instrument.terms?.frequency !== "每月付息" || !String(instrument.terms?.repayment).includes("到期一次还本") || !Number.isFinite(annualRate) || annualRate <= 0 || !isValidIsoDate(startDate) || !isValidIsoDate(maturityDate) || startDate >= maturityDate) throw Error("固定债权条款无效");
  return { offering, instrument, principal, annualRate, startDate, maturityDate, units };
}

/** Denominator is the frozen authorized legal principal, not the subset sold. */
export function debtItems(state: AppState, snapshot: HolderSnapshot, authorizedAmount: number) {
  const basis = fixedDebtBasis(state, snapshot.offeringId);
  verifyHolderSnapshot(state, snapshot);
  if (snapshot.instrumentVersion !== basis.instrument.version || snapshot.environment !== "Sandbox" || new Set(snapshot.lines.map(l => l.holderId)).size !== snapshot.lines.length || snapshot.lines.some(l => !Number.isSafeInteger(l.tokens) || l.tokens <= 0 || l.rights !== l.tokens * basis.units)) throw Error("快照本金依据与有效 Token 持仓不一致");
  const rights = snapshot.lines.reduce((n,l) => n+l.rights,0);
  const cap = Math.round(authorizedAmount * 1e6);
  if (!Number.isSafeInteger(cap) || cap <= 0 || rights > basis.principal) throw Error("授权应付金额或快照权益超限");
  // Integer arithmetic avoids losing a micro U at multiplication precision limits.
  const denominator = BigInt(basis.principal);
  const target = Number((BigInt(cap)*BigInt(rights) + denominator/2n)/denominator);
  const shares = snapshot.lines.map(l => Number(BigInt(cap)*BigInt(l.rights)/denominator));
  const winner = snapshot.lines.map((l,i)=>({ i,rights:l.rights,id:l.holderId })).sort((a,b)=>b.rights-a.rights || a.id.localeCompare(b.id))[0];
  shares[winner.i] += target - shares.reduce((n,v)=>n+v,0);
  const items = snapshot.lines.map((l,i)=>({ holderId:l.holderId, investorId:l.investorId, basis:l.rights, amount:shares[i]/1e6, status:"待确认" }));
  if (items.some(l=>l.amount<=0)) throw Error("分配金额小于最小支付单位");
  return items;
}

/** Shared gate used at confirmation, funding, request and outcome, including old unpaid batches. */
export function debtBatchError(state: AppState, batch: Distribution): string | undefined {
  if (batch.eventType !== "债权本金" && batch.eventType !== "债权利息") return undefined;
  try {
    const basis = fixedDebtBasis(state,batch.offeringId);
    const schedule = state.debtSchedules.find(s=>s.id===batch.debtScheduleId && s.offeringId===batch.offeringId);
    const snapshot = state.holderSnapshots.find(s=>s.id===batch.holderSnapshotId && s.offeringId===batch.offeringId && s.recordDate===batch.recordDate);
    if (!schedule || !snapshot || schedule.principal!==basis.principal || schedule.annualRate!==basis.annualRate || schedule.instrumentVersion!==basis.instrument.version || schedule.startDate!==basis.startDate || schedule.maturityDate!==basis.maturityDate || batch.instrumentId!==basis.instrument.id || state.debtCompletions.some(c=>c.offeringId===batch.offeringId)) throw Error("债权计划、快照或清偿状态不一致");
    const event = state.debtInterestEvents.find(e=>e.id===batch.interestEventId && e.scheduleId===schedule.id && e.recordDate===batch.recordDate && e.period===batch.period);
    if (batch.eventType==="债权本金" ? batch.recordDate!==schedule.maturityDate : !event) throw Error("本金到期日或利息事件引用无效");
    if (event) { const expectedInterest = actual365MonthlyInterest({ principal:basis.principal, annualRate:basis.annualRate, period:event.period, startDate:basis.startDate, maturityDate:basis.maturityDate }); if(event.amount!==expectedInterest.amount || event.days!==expectedInterest.days || event.accrualFrom!==expectedInterest.from || event.accrualTo!==expectedInterest.to || event.dueDate!==expectedInterest.to || event.recordDate!==new Date(Date.parse(event.dueDate+"T00:00:00Z")-86400000).toISOString().slice(0,10)) throw Error("利息事件与固定合同计息不一致"); }
    const expected=debtItems(state,snapshot,batch.eventType==="债权本金" ? basis.principal : event!.amount);
    if (!batch.items || batch.items.length!==expected.length || new Set(batch.items.map(l=>l.holderId)).size!==expected.length || batch.items.some(l=>!expected.some(e=>e.holderId===l.holderId && e.investorId===l.investorId && e.basis===l.basis && e.amount===l.amount)) || Math.round(batch.gross*1e6)!==expected.reduce((n,l)=>n+Math.round(l.amount*1e6),0)) throw Error("本金/利息分配超出固定权益上限或明细不一致");
    if (state.distributions.some(b=>b.id!==batch.id && b.offeringId===batch.offeringId && b.eventType===batch.eventType && (batch.eventType==="债权本金" || b.period===batch.period) && (b.status!=="已作废" || state.distributionPayments.some(p=>p.batchId===b.id && ["已支付","Unknown"].includes(p.status))))) throw Error("同一本金或利息义务已有批次/付款，不得重复支付");
    if (state.holders.some(h=>h.offeringId===batch.offeringId && h.registration!=="登记有效")) throw Error("持有人已清偿或处置，不能再次支付");
    for (const line of batch.items) {
      const paid=state.distributionPayments.filter(p=>p.batchId===batch.id && p.holderId===line.holderId && p.status==="已支付");
      if (paid.length>1 || paid.some(p=>p.amount!==line.amount)) throw Error("已付金额或剩余本金不一致");
    }
  } catch(e) { return String(e); }
}
