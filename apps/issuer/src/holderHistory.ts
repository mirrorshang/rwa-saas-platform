import type { AppState, Distribution, Holder, HolderSnapshot } from "./data.ts";
import { isValidIsoDate } from "./v11Instrument.ts";
import { allocateByRights } from "./distributionAmounts.ts";
import { propertyRentAllocation, propertyRentSourceError } from './rentEntitlements.ts';

/** Business dates use Asia/Shanghai. A date-only source denotes that business day. */
export function businessDay(at: string): string {
  if (isValidIsoDate(at)) return at;
  if (!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(at) || !Number.isFinite(Date.parse(at))) throw Error("缺少有效事件时间及所在时区");
  return new Date(Date.parse(at) + 8 * 3600000).toISOString().slice(0, 10);
}

/** Identity of an external transfer registration; replay verifies balances. */
export function transferRegistrationFor(state: AppState, holder: Holder) {
  return state.tokens.find(t => t.id === holder.registrationEventId && t.offeringId === holder.offeringId && t.targetHolderId === holder.id && t.operation === "Transfer / 转让" && t.status === "模拟确认" && Boolean(t.tx) && t.time === holder.effectiveAt);
}

/** Read-only current-rights timeline from evidenced registration and transfer records. */
export function holderRightsHistory(state: AppState, holder: Holder) {
  const offering = state.offerings.find(row => row.id === holder.offeringId);
  const fixed = offering?.confirmationSnapshot;
  const unit = fixed && fixed.instrument.totalRights / fixed.instrument.tokenCap;
  const allocation = state.allocations.find(row => row.id === holder.allocationId && row.orderId === holder.orderId && row.offeringId === holder.offeringId);
  const isTransferRegistration = !!transferRegistrationFor(state, holder);
  const invalid = (reason: string) => ({ entries: [] as { type: string; before: number; after: number; at: string; sourceRef: string; status: string }[], reason });
  if (!fixed || !Number.isFinite(unit) || !unit || !holder.effectiveAt || holder.environment !== "Sandbox")
    return invalid("缺少固定权益版本、登记时间或 Sandbox 来源，不能重建逐笔权益历史");
  if (!isTransferRegistration && (!allocation || allocation.investorId !== holder.investorId || allocation.status !== "已配售" || allocation.environment !== "Sandbox" || allocation.rights !== allocation.quantity * unit || !Number.isSafeInteger(allocation.quantity) || allocation.quantity <= 0))
    return invalid("缺少与登记一致的配售来源，不能重建逐笔权益历史");
  const entries: { type: string; before: number; after: number; at: string; sourceRef: string; status: string }[] = [];
  let rights = isTransferRegistration ? 0 : allocation!.rights;
  if (!isTransferRegistration) entries.push({ type: "新增登记", before: 0, after: rights, at: holder.effectiveAt, sourceRef: allocation!.id, status: "Sandbox 登记" });
  const effectiveAt = Date.parse(holder.effectiveAt);
  if (!Number.isFinite(effectiveAt)) return invalid("登记生效时间无效，逐笔权益历史待核实");
  const transfers = state.tokens.filter(token => token.offeringId === holder.offeringId && token.operation === "Transfer / 转让" && (token.sourceHolderId === holder.id || token.targetHolderId === holder.id))
    .sort((a, b) => Date.parse(a.time) - Date.parse(b.time) || (a.sequence || 0) - (b.sequence || 0) || a.id.localeCompare(b.id));
  for (const token of transfers) {
    const target = state.holders.find(row => row.id === token.targetHolderId && row.offeringId === holder.offeringId);
    if (token.status !== "模拟确认" || !token.tx || !token.time || !Number.isFinite(Date.parse(token.time)) || Date.parse(token.time) < effectiveAt || !Number.isSafeInteger(token.amount) || token.amount <= 0
      || !Number.isSafeInteger(token.sequence) || !token.sequence || token.sourceHolderId === token.targetHolderId || !target || !transferRegistrationFor(state, target))
      return invalid("转让记录缺少有效登记、顺序或凭证，逐笔权益历史待核实");
    const before = rights;
    rights += (token.targetHolderId === holder.id ? 1 : -1) * token.amount * unit;
    if (rights < 0) return invalid("转让数量超过已登记权益，逐笔权益历史待核实");
    entries.push({ type: token.targetHolderId === holder.id ? "转入登记" : "转出登记", before, after: rights, at: token.time, sourceRef: token.id, status: token.status });
  }
  if (holder.registration === "模拟已清偿") {
    const completion = state.debtCompletions.find(row => row.offeringId === holder.offeringId && row.completedAt === holder.settledAt && row.environment === "Sandbox");
    const paid = state.distributionPayments.some(row => row.holderId === holder.id && row.batchId === completion?.principalBatchId && row.status === "已支付");
    if (!completion || !paid || !holder.settledAt || !Number.isFinite(Date.parse(holder.settledAt)) || Date.parse(holder.settledAt) < effectiveAt || transfers.some(token => Date.parse(token.time) > Date.parse(holder.settledAt!))) return invalid("清偿记录缺少已付本金、事件顺序或完成凭证，逐笔权益历史待核实");
    entries.push({ type: "本金清偿", before: rights, after: 0, at: holder.settledAt, sourceRef: completion.id, status: "Sandbox 已清偿" });
    rights = 0;
  }
  if (Math.abs(rights - holder.rights) > 1e-8) return invalid("来源事件与当前登记权益不一致，逐笔权益历史待核实");
  return { entries, reason: "" };
}

/** Reconstruct from source records, never from today's quantities. Unsupported changes fail closed. */
export function reconstructHolders(state: AppState, offeringId: string, recordDate: string) {
  if (!isValidIsoDate(recordDate)) throw Error("Record Date 日期无效");
  const off = state.offerings.find(o => o.id === offeringId);
  const fixed = off?.confirmationSnapshot;
  if (!off || !fixed || fixed.instrument.version !== off.instrumentVersion) throw Error("缺少固定 Offering/权益版本");
  const unit = fixed.instrument.totalRights / fixed.instrument.tokenCap;
  if (!(unit > 0) || !Number.isFinite(unit)) throw Error("缺少有效法律权益映射");
  const holders = state.holders.filter(h => h.offeringId === offeringId);
  if (holders.some(h => h.environment !== "Sandbox")) throw Error("缺少可验证的历史登记环境");
  const instant = (at: string) => { businessDay(at); return Date.parse(at.length === 10 ? at + "T00:00:00+08:00" : at); };
  for (const order of state.orders.filter(o => o.offeringId === offeringId && (o.status === "已完成" || o.status === "待交付" || o.delivery === "模拟最终交付"))) {
    if (holders.filter(h => h.orderId === order.id).length !== 1) throw Error(order.id + " 缺少唯一有效登记历史");
    if ((order.status === "已完成" || order.delivery === "模拟最终交付") && state.tokens.filter(t => t.offeringId === offeringId && t.orderId === order.id && t.operation === "Mint / 交付" && t.status === "模拟确认").length !== 1) throw Error(order.id + " 缺少唯一最终交付历史");
  }
  const evidence: string[] = [];
  const rows = new Map<string, { holderId: string; investorId: string; orderId: string; rights: number; tokens: number; day: string }>();
  const historic = new Map<string, { holderId: string; investorId: string; orderId: string; rights: number; tokens: number }>();
  for (const h of holders) {
    const a = state.allocations.find(a => a.id === h.allocationId && a.orderId === h.orderId && a.offeringId === offeringId && a.investorId === h.investorId);
    const order = state.orders.find(o => o.id === h.orderId && o.offeringId === offeringId && o.investorId === h.investorId);
    const registration = transferRegistrationFor(state, h);
    if (!h.effectiveAt || (!registration && (!a || !order || a.environment !== "Sandbox" || !Number.isSafeInteger(a.quantity) || a.quantity <= 0 || a.rights !== a.quantity * unit || order.confirmed !== a.quantity || order.payment !== "最终匹配" || !state.payments.some(p => p.orderId === order.id && p.status === "最终匹配" && p.expected === order.amount && p.received === order.amount) || instant(a.createdAt) > instant(h.effectiveAt))) || (registration && instant(registration.time) !== instant(h.effectiveAt))) throw Error(h.id + " 缺少一致的配售/转让登记、有效时间或法律权益映射依据");
    if (rows.has(h.id) || [...rows.values()].some(r => r.orderId === h.orderId)) throw Error("重复持有人或登记订单");
    const row = { holderId: h.id, investorId: h.investorId, orderId: h.orderId, rights: registration ? 0 : a!.rights, tokens: 0, day: businessDay(h.effectiveAt) };
    rows.set(h.id, row);
    if (row.day <= recordDate) { historic.set(h.id, { holderId: h.id, investorId: h.investorId, orderId: h.orderId, rights: row.rights, tokens: 0 }); evidence.push(registration ? registration.id + "@registration" : a!.id, h.id + "@" + h.effectiveAt); }
  }
  const events = state.tokens.filter(t => t.offeringId === offeringId);
  if (new Set(events.map(t => t.id)).size !== events.length) throw Error("重复历史事件 ID");
  const sequenceKeys = events.filter(t => t.operation === "Transfer / 转让").map(t => instant(t.time) + ":" + t.sequence);
  if (new Set(sequenceKeys).size !== sequenceKeys.length) throw Error("转让事件的时间/顺序冲突");
  const minted = new Set<string>();
  for (const t of [...events].sort((a,b) => instant(a.time) - instant(b.time) || (a.sequence || 0) - (b.sequence || 0) || a.id.localeCompare(b.id))) {
    const day = businessDay(t.time);
    if (!t.tx || !Number.isSafeInteger(t.amount) || t.amount <= 0) throw Error(t.id + " 缺少有效事件数量或凭据");
    if (t.operation === "Transfer / 转让") {
      const from = rows.get(t.sourceHolderId || ""), to = rows.get(t.targetHolderId || "");
      if (t.status !== "模拟确认" || !from || !to || from === to || !Number.isSafeInteger(t.sequence) || !t.sequence || instant(holders.find(h => h.id === from.holderId)!.effectiveAt!) > instant(t.time) || instant(holders.find(h => h.id === to.holderId)!.effectiveAt!) > instant(t.time) || from.tokens < t.amount || from.rights < t.amount * unit) throw Error(t.id + " 缺少有效转让双方、顺序或余额依据");
      from.tokens -= t.amount; from.rights -= t.amount * unit; to.tokens += t.amount; to.rights += t.amount * unit;
      if (day <= recordDate) { const f=historic.get(from.holderId)!, r=historic.get(to.holderId)!; f.tokens -= t.amount; f.rights -= t.amount * unit; r.tokens += t.amount; r.rights += t.amount * unit; evidence.push(t.id); }
    } else {
      const row = t.holderId ? rows.get(t.holderId) : [...rows.values()].find(r => r.orderId === t.orderId);
      if (!row || row.orderId !== t.orderId || instant(holders.find(h => h.id === row.holderId)!.effectiveAt!) > instant(t.time)) throw Error(t.id + " 缺少事件对应的有效登记");
      if (t.operation === "Mint / 交付") {
        const a = state.allocations.find(a => a.orderId === t.orderId)!;
        if (t.status !== "模拟确认" || minted.has(t.orderId) || t.amount !== a.quantity) throw Error(t.id + " 重复或不一致的 Token 交付");
        minted.add(t.orderId); row.tokens += t.amount;
        if (day <= recordDate) { historic.get(row.holderId)!.tokens += t.amount; evidence.push(t.id); }
      } else if (t.operation === "到期模拟处置") {
        if (t.status !== "模拟完成" || row.tokens !== t.amount) throw Error(t.id + " 处置数量或状态不一致");
        row.tokens = 0;
        if (day <= recordDate) { historic.get(row.holderId)!.tokens = 0; evidence.push(t.id); }
      } else throw Error(t.id + " 缺少受支持的历史事件类型依据");
    }
  }
  for (const h of holders) {
    const row = rows.get(h.id)!;
    if (h.registration === "模拟已清偿") {
      if (!h.settledAt || h.rights !== 0) throw Error(h.id + " 缺少名册清偿有效时间，不能事后补建历史 Record Date");
      if (businessDay(h.settledAt) <= recordDate) { historic.get(h.id)!.rights = 0; evidence.push(h.id + "@settled:" + h.settledAt); }
    } else if (h.registration !== "登记有效" || h.rights !== row.rights) throw Error(h.id + " 当前名册与历史权益事件不一致，缺少转让或注销依据");
    if (h.tokens !== row.tokens) throw Error(h.id + " 当前 Token 与历史交付/转让/处置事件不一致");
  }
  const lines = [...historic.values()].filter(r => r.rights > 0).sort((a,b) => a.holderId.localeCompare(b.holderId));
  if (!lines.length) throw Error("Record Date 没有有效模拟持有人");
  if (lines.reduce((n,r) => n+r.rights,0) > fixed.instrument.totalRights || lines.reduce((n,r) => n+r.tokens,0) > fixed.offeringTerms.tokens) throw Error("历史权益或 Token 超出授权容量");
  return { lines, eventEvidence: evidence, snapshotVersion: 2 as const };
}

export function verifyHolderSnapshot(state: AppState, snapshot: HolderSnapshot): void {
  const expected = reconstructHolders(state, snapshot.offeringId, snapshot.recordDate);
  const canonical = (lines: HolderSnapshot["lines"]) => JSON.stringify([...lines].sort((a,b) => a.holderId.localeCompare(b.holderId)));
  if (canonical(snapshot.lines) !== canonical(expected.lines)) throw Error("固定快照与 Record Date 历史依据不一致");
  if (snapshot.snapshotVersion === 2 && JSON.stringify(snapshot.eventEvidence) !== JSON.stringify(expected.eventEvidence)) throw Error("固定快照的事件依据已变化");
}

/** Shared fail-closed gate for every distribution and payment mutation. */
export function distributionHistoryError(state: AppState, batch: Distribution): string | undefined {
  const snapshot = state.holderSnapshots.find(row => row.id === batch.holderSnapshotId && row.offeringId === batch.offeringId && row.recordDate === batch.recordDate);
  if (!snapshot) return "缺少可验证的 Record Date 快照";
  try {
    if (snapshot.snapshotVersion !== 2 || !Array.isArray(snapshot.eventEvidence)) throw Error("快照缺少历史事件依据");
    verifyHolderSnapshot(state, snapshot);
    const offering = state.offerings.find(row => row.id === batch.offeringId);
    const instrument = offering?.confirmationSnapshot?.instrument;
    if (!offering?.confirmed || offering.publicationStatus !== "Sandbox 已发布" || !instrument
      || instrument.id !== batch.instrumentId || instrument.version !== snapshot.instrumentVersion
      || offering.instrumentVersion !== snapshot.instrumentVersion || snapshot.environment !== "Sandbox")
      throw Error("分配缺少已发布的固定权益版本");
    if (batch.eventType === "租金收益") {
      const report = state.rentReports.find(row => row.id === batch.reportId);
      if (instrument.type !== "收益参与权" || !report || report.status !== "已确认" || report.environment !== "Sandbox"
        || report.offeringId !== batch.offeringId || report.period !== batch.period || report.recordDate !== batch.recordDate
        || report.proofFile.status !== "可引用" || report.proofFile.category !== "收益依据"
        || !Number.isFinite(report.exchangeRate) || report.exchangeRate <= 0
        || !Number.isFinite(report.deductionsU) || report.deductionsU < 0)
        throw Error("收益分配缺少已确认的原始收入依据");
      const sourceAmount = report.sourceAmount ?? report.sourceAmountCny;
      const expectedNet = Math.round(((sourceAmount || 0) / report.exchangeRate - report.deductionsU + Number.EPSILON) * 1e6) / 1e6;
      if (!Number.isFinite(sourceAmount) || !sourceAmount || sourceAmount <= 0 || report.netU !== expectedNet
        || batch.sourceAmount !== sourceAmount
        || batch.sourceCurrency !== (report.sourceCurrency ?? "CNY") || batch.exchangeRate !== report.exchangeRate)
        throw Error("收益分配金额与原始收入依据不一致");
      let expected;
      if(report.amountBasis==='property-net-v1'){
        const sourceError=propertyRentSourceError(state,report,batch.id);if(sourceError)throw Error(sourceError);
        const calculation=propertyRentAllocation(instrument,snapshot.lines,report.netU);
        if(batch.gross!==calculation.gross||batch.rentBasis?.schema!=='property-net-v1'||batch.rentBasis.assetId!==offering.assetId||batch.rentBasis.sourceReportId!==(report.sourceReportId||report.id)||batch.rentBasis.netMicro!==Math.round(report.netU*1e6)||batch.rentBasis.ratioPercent!==calculation.ratioPercent||batch.rentBasis.targetMicro!==Math.round(batch.gross*1e6))throw Error('物业收益和合同绝对参与比例计算依据不一致');
        expected=calculation.items;
      } else {
        if(!['已确认','支付完成'].includes(batch.status)||batch.gross!==report.netU)throw Error('历史租金金额范围待核实，未确认草稿须重新上报');
        expected=allocateByRights(report.netU,snapshot.lines);
      }
      if (!batch.items || batch.items.length !== expected.length || new Set(batch.items.map(row => row.holderId)).size !== expected.length
        || batch.items.some(row => !expected.some(line => line.holderId === row.holderId && line.investorId === row.investorId
          && line.basis === row.basis && line.amount === row.amount)))
        throw Error("收益分配金额与历史权益比例不一致");
      if (state.distributions.some(row => row.id !== batch.id && row.offeringId === batch.offeringId
        && row.eventType === batch.eventType && row.period === batch.period
        && (row.status !== "已作废" || state.distributionPayments.some(payment => payment.batchId === row.id
          && ["已支付", "Unknown"].includes(payment.status)))))
        throw Error("同一期收益已有有效批次或未结清付款");
    } else if (!["债权本金", "债权利息"].includes(batch.eventType || "")) throw Error("不支持的资金义务类型");
    if (!batch.items?.length || batch.items.length !== snapshot.lines.length) throw Error("分配明细与历史快照不一致");
    for (const line of batch.items) {
      const holder = snapshot.lines.find(row => row.holderId === line.holderId);
      if (!holder || holder.investorId !== line.investorId || holder.rights !== line.basis || !Number.isFinite(line.amount) || line.amount <= 0) throw Error("分配明细缺少历史权益依据");
    }
    const totalMicro = Math.round(batch.gross * 1_000_000);
    const itemMicro = batch.items.reduce((sum, line) => sum + Math.round(line.amount * 1_000_000), 0);
    if (!Number.isSafeInteger(totalMicro) || totalMicro <= 0 || itemMicro !== totalMicro) throw Error("分配总额与明细不一致");
    const seenPayments = new Set<string>();
    for (const payment of state.distributionPayments.filter(row => row.batchId === batch.id)) {
      if (seenPayments.has(payment.id)) throw Error("存在重复支付记录");
      seenPayments.add(payment.id);
      const line = batch.items.find(row => row.holderId === payment.holderId);
      if (!line || payment.amount !== line.amount) throw Error("支付金额与应付明细不一致");
      if (["已支付", "Unknown"].includes(payment.status) && state.distributionPayments.filter(row => row.batchId === batch.id && row.holderId === payment.holderId && ["已支付", "Unknown"].includes(row.status)).length > 1)
        throw Error("存在重复支付结果");
    }
  } catch (error) { return String(error); }
}
