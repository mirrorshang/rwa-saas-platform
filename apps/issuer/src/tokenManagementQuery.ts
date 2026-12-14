import type { AppState, Offering, Instrument, TokenRecord } from "./data.ts";
import { fixedInstrument } from "./postInvestmentPresentation.ts";
import { tokenRecordView } from "./tokenEvidence.ts";
import { canonicalFundPayments } from "./fundsSummary.ts";
import { receiptView, refundView } from "./fundsView.ts";
import { instrumentCapacityView } from "./instrumentCapacityView.ts";

/** Optional query evidence only: no amounts, balances, or second financial/Token ledger. */
export interface TokenContractBinding {
  id: string;
  kind: "token" | "subscription" | "distribution";
  sourceRef: string;
  chainId: number;
  address?: string;
  instrumentId?: string;
  compatibleVersions?: string[];
  offeringIds: string[];
  name?: string;
  symbol?: string;
  standard?: string;
  status?: string;
  deployedAt?: string;
  syncedAt?: string;
}
export interface TokenObservation {
  source: "token" | "payment" | "refund" | "distribution-payment" | "funding" | "deployment";
  sourceId: string;
  contractId?: string;
  chainId: number;
  txHash?: string;
  logIndex?: number;
  blockNumber?: number;
  confirmedAt?: string;
  from?: string;
  to?: string;
}
export interface TokenQueryEvidence {
  environment: "Sandbox";
  issuerRegistration: string;
  contracts: TokenContractBinding[];
  observations: TokenObservation[];
}
export const isAddress = (v?: string) => !!v && /^0x[a-f\d]{40}$/i.test(v) && !/^0x0{40}$/i.test(v);
export const isTxHash = (v?: string) => !!v && /^0x[a-f\d]{64}$/i.test(v);
const finalToken = (t: TokenRecord) => ["模拟确认", "最终确认", "模拟完成"].includes(t.status);
export function tokenEventTime(value?: string): string {
  if (!value) return "未记录";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value + "（仅日期）";
  const precision = /[T ]\d{2}:\d{2}:\d{2}/.test(value);
  const local = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value);
  const at = Date.parse(local ? value.replace(" ", "T") + "+08:00" : value);
  if (!Number.isFinite(at)) return "未记录（时间无效）";
  const d = new Date(at + 8 * 3600000).toISOString();
  return d.slice(0, 10) + " " + d.slice(11, precision ? 19 : 16) + (precision ? "" : "（仅分钟）");
}
export function queryEvidence(state: AppState): TokenQueryEvidence | undefined {
  const e = state.tokenQueryEvidence;
  if (
    !state.company ||
    !e ||
    e.environment !== "Sandbox" ||
    e.issuerRegistration !== state.company.registration ||
    !Array.isArray(e.contracts) ||
    !Array.isArray(e.observations)
  )
    return undefined;
  const ids = new Set(state.offerings.map((o) => o.id));
  return {
    ...e,
    contracts: e.contracts.filter(
      (c) =>
        c &&
        typeof c.id === "string" &&
        Array.isArray(c.offeringIds) &&
        ((c.kind === "distribution" && c.offeringIds.length === 0) ||
          c.offeringIds.some((id) => ids.has(id))),
    ),
    observations: e.observations.filter((o) => o && typeof o.sourceId === "string"),
  };
}
const eligible = (s: AppState, o: Offering) =>
  o.publicationStatus === "Sandbox 已发布" ||
  s.publications.some((p) => p.offeringId === o.id) ||
  s.issuanceTasks.some((t) => t.offeringId === o.id);
function bindingMatches(c: TokenContractBinding, o: Offering, ins?: Instrument) {
  return (
    c.kind === "token" &&
    !!c.id &&
    !!c.sourceRef &&
    c.chainId === 10 &&
    Array.isArray(c.offeringIds) &&
    c.offeringIds.includes(o.id) &&
    c.instrumentId === ins?.id &&
    Array.isArray(c.compatibleVersions) &&
    c.compatibleVersions.includes(ins?.version || "")
  );
}
export function tokenContractInventory(state: AppState) {
  const evidence = queryEvidence(state),
    bindings = evidence?.contracts || [];
  const groups = new Map<
    string,
    {
      id: string;
      contract?: TokenContractBinding;
      instrument?: Instrument;
      offerings: Offering[];
      issues: string[];
    }
  >();
  for (const o of state.offerings.filter((o) => eligible(state, o))) {
    const ins = fixedInstrument(state, o.id),
      matches = bindings.filter((c) => bindingMatches(c, o, ins));
    const c = matches.length === 1 ? matches[0] : undefined;
    // A declared stable identity and compatible instrument scope are required even with a matching address.
    const identity = c
      ? JSON.stringify([
          c.id,
          c.chainId,
          c.address?.toLowerCase(),
          c.instrumentId,
          c.compatibleVersions?.slice().sort(),
          ins?.type,
          ins?.unit,
          ins?.legalUnitsPerToken,
        ])
      : "unresolved:" + o.id;
    let g = groups.get(identity);
    if (!g) {
      g = {
        id: c
          ? "TC:" +
            encodeURIComponent(
              JSON.stringify([c.id, ins?.id, ins?.type, ins?.unit, ins?.legalUnitsPerToken]),
            )
          : "CONTRACT:" + o.id,
        contract: c,
        instrument: ins,
        offerings: [],
        issues: [],
      };
      groups.set(identity, g);
    }
    g.offerings.push(o);
    if (!c)
      g.issues.push(
        matches.length > 1 ? "本期存在冲突合约身份" : "Token合约身份缺源，按原期次独立保留",
      );
    if (c && !isAddress(c.address)) g.issues.push("合约地址未记录或无效");
  }
  return [...groups.values()]
    .map((g) => {
      const ids = new Set(g.offerings.map((o) => o.id)),
        tokens = state.tokens.filter((t) => ids.has(t.offeringId));
      let minted = 0,
        disposed = 0,
        unknown = false;
      const seen = new Map<string, string>(),
        eventKeys = new Map<string, string>();
      for (const t of tokens) {
        if (!["Mint / 交付"].includes(t.operation) && !t.operation.includes("处置")) continue;
        const observation = evidence?.observations.find(
          (o) =>
            o.source === "token" &&
            o.sourceId === t.id &&
            o.chainId === 10 &&
            o.logIndex !== undefined &&
            (!o.contractId || o.contractId === g.contract?.id),
        );
        const eventKey =
          observation && isTxHash(t.tx)
            ? observation.chainId + ":" + t.tx.toLowerCase() + ":" + observation.logIndex
            : undefined;
        const eventSignature = JSON.stringify([t.operation, t.amount, t.status]);
        if (eventKey && eventKeys.has(eventKey)) {
          if (eventKeys.get(eventKey) !== eventSignature) unknown = true;
          continue;
        }
        if (eventKey) eventKeys.set(eventKey, eventSignature);
        const key = t.operation === "Mint / 交付" ? "mint:" + t.offeringId + ":" + t.orderId : t.id,
          signature = JSON.stringify([t.tx, t.amount, t.status]);
        if (seen.has(key)) {
          if (seen.get(key) !== signature) unknown = true;
          continue;
        }
        seen.set(key, signature);
        if (
          t.operation === "Mint / 交付" &&
          (!tokenRecordView(state, t).fundsVerified ||
            !observation ||
            !g.contract ||
            !isAddress(g.contract.address) ||
            !isAddress(observation.to) ||
            !Number.isSafeInteger(observation.blockNumber))
        ) {
          unknown = true;
          continue;
        }
        if (!Number.isFinite(t.amount) || t.amount < 0 || !finalToken(t)) {
          unknown = true;
          continue;
        }
        if (t.operation === "Mint / 交付") minted += t.amount;
        else disposed += t.amount;
      }
      const holderIds = new Set<string>();
      let current = 0,
        currentUnknown = unknown;
      for (const h of state.holders.filter((h) => ids.has(h.offeringId))) {
        if (holderIds.has(h.id)) {
          currentUnknown = true;
          continue;
        }
        holderIds.add(h.id);
        if (!Number.isFinite(h.tokens) || h.tokens < 0) currentUnknown = true;
        else current += h.tokens;
      }
      if (current !== minted - disposed || disposed > minted) currentUnknown = true;
      const tasks = state.issuanceTasks.filter((t) => ids.has(t.offeringId));
      const status =
        g.contract &&
        isAddress(g.contract.address) &&
        g.contract.status === "已部署" &&
        tasks.some((t) => t.status === "已核验")
          ? "已部署"
          : tasks.some((t) => t.status === "失败")
            ? "部署失败"
            : tasks.some((t) => t.status === "Unknown")
              ? "结果待核实"
              : tasks.some((t) => ["已提交", "执行中"].includes(t.status))
                ? "部署中"
                : g.contract && isAddress(g.contract.address) && g.contract.status === "已部署"
                  ? "已部署"
                  : "身份待核实";
      const capacity = g.instrument
        ? instrumentCapacityView(g.instrument, state.offerings, state.allocations)
        : undefined;
      const issues = [
        ...g.issues,
        ...(unknown ? ["发行或处置记录存在未确认/冲突"] : []),
        ...(currentUnknown ? ["当前Token余额与有效发行/处置依据需核对"] : []),
      ];
      if (
        g.contract &&
        bindings.some(
          (c) =>
            c.id !== g.contract!.id &&
            c.kind === "token" &&
            isAddress(c.address) &&
            c.chainId === g.contract!.chainId &&
            c.address!.toLowerCase() === g.contract!.address?.toLowerCase() &&
            c.instrumentId !== g.contract!.instrumentId,
        )
      )
        issues.push("同地址关联了不同权益，不能合并身份");
      return {
        ...g,
        minted: unknown ? undefined : minted,
        disposed: unknown ? undefined : disposed,
        current: currentUnknown ? undefined : current,
        status,
        capacity,
        tasks,
        issues: [...new Set(issues)],
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
export type TokenContractRow = ReturnType<typeof tokenContractInventory>[number];
export function resolveTokenContract(state: AppState, id: string) {
  const rows = tokenContractInventory(state);
  return (
    rows.find((r) => r.id === id) ||
    rows.find((r) => r.offerings.some((o) => o.id === id.replace(/^CONTRACT:/, "")))
  );
}
export function subscriptionIdentity(state: AppState, o: Offering) {
  const bindings = (queryEvidence(state)?.contracts || []).filter(
    (c) =>
      c.kind === "subscription" &&
      c.offeringIds?.length === 1 &&
      c.offeringIds[0] === o.id &&
      c.chainId === 10,
  );
  const addresses = [
    ...new Set(
      state.payments
        .filter((p) => state.orders.some((r) => r.id === p.orderId && r.offeringId === o.id))
        .map((p) => p.fundsEvidence?.escrowContract)
        .filter(isAddress)
        .map((s) => s!.toLowerCase()),
    ),
  ];
  const contract = bindings.length === 1 ? bindings[0] : undefined,
    address = contract?.address || (addresses.length === 1 && addresses[0]) || undefined;
  const conflict =
    bindings.length > 1 ||
    addresses.length > 1 ||
    !!(contract?.address && addresses.some((a) => a !== contract.address!.toLowerCase()));
  const reused =
    !!address &&
    state.payments.some(
      (p) =>
        p.fundsEvidence?.escrowContract.toLowerCase() === address.toLowerCase() &&
        state.orders.some((r) => r.id === p.orderId && r.offeringId !== o.id),
    );
  return {
    contract,
    address: conflict ? undefined : address,
    issue: conflict
      ? "认购合约身份冲突"
      : reused
        ? "原托管地址存在跨期引用，独立认购合约关系待核实"
        : !address
          ? "认购合约地址未记录"
          : undefined,
  };
}
export function distributionIdentity(state: AppState) {
  return (queryEvidence(state)?.contracts || []).filter(
    (c) => c.kind === "distribution" && c.chainId === 10 && !!c.sourceRef,
  );
}
export interface QueryEvent {
  kind: string;
  source: string;
  sourceId: string;
  offeringIds: string[];
  chainId?: number;
  hash?: string;
  logIndex?: number;
  at?: string;
  confirmedAt?: string;
  contractId?: string;
  from?: string;
  to?: string;
  blockNumber?: number;
  tokenAmount?: number;
  usdtMinor?: number;
  requestedMinor?: number;
  status: string;
  verified: boolean;
  reason?: string;
  intentId?: string;
}
export interface TokenTransaction {
  id: string;
  hash?: string;
  chainId?: number;
  type: string;
  status: string;
  at?: string;
  confirmedAt?: string;
  offeringIds: string[];
  contractIds: string[];
  sourceRefs: string[];
  events: QueryEvent[];
  issues: string[];
  tokenAmount?: number;
  usdtMinor?: number;
  requestedMinor?: number;
  scope: "transaction" | "pending";
}
export function tokenTransactions(
  state: AppState,
  offeringScope?: readonly string[],
): TokenTransaction[] {
  const observations = queryEvidence(state)?.observations || [],
    contracts = queryEvidence(state)?.contracts || [];
  const sourceScope = (source: string, id: string) =>
    source === "token"
      ? state.tokens.filter((t) => t.id === id).map((t) => t.offeringId)
      : source === "deployment"
        ? state.issuanceTasks.filter((t) => t.id === id).map((t) => t.offeringId)
        : source === "payment" || source === "refund"
          ? state.payments
              .filter((p) => p.id === id)
              .flatMap((p) =>
                state.orders.filter((o) => o.id === p.orderId).map((o) => o.offeringId),
              )
          : source === "funding"
            ? state.distributions.filter((b) => b.id === id).map((b) => b.offeringId)
            : state.distributionPayments
                .filter((p) => p.id === id)
                .flatMap((p) =>
                  state.distributions
                    .filter((b) => b.id === p.batchId)
                    .flatMap((b) => [
                      b.offeringId,
                      ...(b.items?.map((l) => l.offeringId).filter((x): x is string => !!x) || []),
                    ]),
                );
  const observation = (source: TokenObservation["source"], id: string) => {
    const matches = observations.filter(
      (o) =>
        o.source === source &&
        o.sourceId === id &&
        o.chainId === 10 &&
        (!o.contractId ||
          contracts.some(
            (c) =>
              c.id === o.contractId &&
              ((c.kind === "distribution" && c.offeringIds.length === 0) ||
                c.offeringIds.some((id) => sourceScope(source, o.sourceId).includes(id))),
          )),
    );
    return matches.length === 1 ? matches[0] : undefined;
  };
  const events: QueryEvent[] = [];
  const add = (e: QueryEvent, obs?: TokenObservation) => {
    const chainId = e.chainId ?? obs?.chainId,
      hash = e.hash ?? obs?.txHash;
    events.push({
      ...e,
      chainId,
      at: obs?.confirmedAt ?? e.at,
      hash: isTxHash(hash) ? hash!.toLowerCase() : undefined,
      logIndex: e.logIndex ?? obs?.logIndex,
      contractId: obs?.contractId,
      blockNumber: obs?.blockNumber,
      confirmedAt: e.confirmedAt ?? obs?.confirmedAt,
      from: e.from ?? obs?.from,
      to: e.to ?? obs?.to,
    });
  };
  const payments = canonicalFundPayments(state),
    s = { ...state, payments };
  for (const p of payments) {
    const order = state.orders.find((o) => o.id === p.orderId),
      off = state.offerings.find((o) => o.id === order?.offeringId);
    if (!off) continue;
    const e = p.fundsEvidence,
      v = receiptView(s, p),
      ids = [off.id];
    add(
      {
        kind: "认购付款 / 托管",
        source: "payment",
        sourceId: p.id,
        offeringIds: ids,
        chainId: e?.chainId,
        hash: e?.escrowTxHash,
        logIndex: e?.paymentLogIndex,
        at: p.time,
        from: e?.payerAddress,
        to: e?.escrowContract,
        usdtMinor: v.escrowStatus === "已托管（最终确认）" ? e?.escrowAmountMinor : undefined,
        requestedMinor: Math.round(p.expected * 1e6),
        verified: v.escrowStatus === "已托管（最终确认）",
        status: ["失败", "已回滚", "回滚"].includes(p.status)
          ? "失败"
          : p.status === "Unknown"
            ? "结果待核实"
            : e?.escrowFinal
              ? "已确认"
              : "待确认",
        reason: e ? "" : p.status === "待付款" ? "付款请求尚未提交" : "付款链上证据缺源",
        intentId: p.intentId,
      },
      observation("payment", p.id),
    );
    if (e?.deliveryIntentId || e?.deliveryTxHash) {
      const verified = !!v.receivedAmountMinor,
        common = {
          source: "payment",
          sourceId: p.id,
          offeringIds: ids,
          chainId: e.chainId,
          at: e.deliveryConfirmedAt,
          confirmedAt: e.deliveryConfirmedAt,
          verified,
          status: e.deliveryFinal ? "已确认" : "结果待核实",
          reason: verified
            ? e.syncStatus === "异常"
              ? "链上资金已核验，业务同步异常"
              : undefined
            : "同交易Mint与实际USDT Transfer证据不完整",
          intentId: e.deliveryIntentId,
        };
      const token = state.tokens.find(
          (t) => t.orderId === order!.id && t.operation === "Mint / 交付",
        ),
        mintObservation = observation("token", token?.id || "");
      const completeIdentity =
        !!mintObservation &&
        !!contracts.find(
          (c) => c.id === mintObservation.contractId && c.kind === "token" && isAddress(c.address),
        ) &&
        isAddress(mintObservation.to) &&
        Number.isSafeInteger(mintObservation.blockNumber);
      const mintReason =
        [
          common.reason,
          ...(!completeIdentity ? ["Token合约身份、接收钱包或Mint区块缺源；资金到账单独核验"] : []),
        ]
          .filter(Boolean)
          .join("；") || undefined;
      add(
        {
          ...common,
          kind: "Token Mint",
          hash: e.mintTxHash,
          logIndex: e.mintLogIndex,
          tokenAmount: verified && completeIdentity ? v.allocation?.quantity : undefined,
          verified: verified && completeIdentity,
          reason: mintReason,
        },
        mintObservation,
      );
      add({
        ...common,
        kind: "企业USDT到账",
        hash: e.deliveryTxHash,
        chainId: e.transferChainId,
        logIndex: e.transferLogIndex,
        from: e.transferFrom,
        to: e.transferTo,
        usdtMinor: verified ? v.receivedAmountMinor : undefined,
        requestedMinor: e.transferAmountMinor,
      });
    }
    const r = p.refundEvidence;
    if (r) {
      const rv = refundView(p);
      add(
        {
          kind: "认购退款",
          source: "refund",
          sourceId: p.id,
          offeringIds: ids,
          chainId: r.chainId,
          hash: r.txHash,
          logIndex: r.transferLogIndex,
          at: r.lastUpdatedAt,
          confirmedAt: rv.refundedAmountMinor ? r.lastUpdatedAt : undefined,
          from: r.transferFrom,
          to: r.transferTo,
          usdtMinor: rv.refundedAmountMinor || undefined,
          requestedMinor: r.amountMinor,
          verified: !!rv.refundedAmountMinor,
          status: rv.refundedAmountMinor
            ? "已确认"
            : r.status === "failed"
              ? "失败"
              : r.status === "submitted"
                ? "待确认"
                : "结果待核实",
          reason: r.failureReason || (!rv.refundedAmountMinor ? "退款未最终核验" : undefined),
          intentId: r.refundIntentId,
        },
        observation("refund", p.id),
      );
      for (const attempt of r.attempts || [])
        if (isTxHash(attempt.txHash) && attempt.txHash?.toLowerCase() !== r.txHash?.toLowerCase())
          add({
            kind: "认购退款",
            source: "refund",
            sourceId: p.id + ":attempt:" + attempt.number,
            offeringIds: ids,
            chainId: r.chainId ?? e?.chainId,
            hash: attempt.txHash,
            at: attempt.at,
            requestedMinor: r.amountMinor,
            verified: false,
            status: ["failed", "reverted"].includes(attempt.status)
              ? "失败"
              : attempt.status === "submitted"
                ? "待确认"
                : "结果待核实",
            reason: "原退款意图的独立尝试；不计实际已退",
            intentId: r.refundIntentId,
          });
    }
  }
  for (const t of state.tokens) {
    const off = state.offerings.find((o) => o.id === t.offeringId);
    if (!off) continue;
    const v = tokenRecordView(state, t),
      e = v.receipt?.evidence,
      obs = observation("token", t.id);
    const kind =
      t.operation === "Mint / 交付"
        ? "Token Mint"
        : t.operation.includes("转让")
          ? "Token转让"
          : t.operation.includes("解锁")
            ? "Token解锁"
            : t.operation.includes("处置")
              ? "Token处置"
              : t.operation.includes("锁仓")
                ? "Token锁仓"
                : "其他合约控制";
    // The payment projection already contains the Mint event; attach the original Token reference there.
    const mint = events.find(
      (x) =>
        kind === "Token Mint" &&
        x.kind === "Token Mint" &&
        x.offeringIds.includes(t.offeringId) &&
        x.intentId === e?.deliveryIntentId &&
        x.hash &&
        x.hash === t.tx.toLowerCase(),
    );
    if (mint) {
      mint.sourceId += "|" + t.id;
      if (mint.tokenAmount !== undefined && mint.tokenAmount !== t.amount) {
        mint.reason = "Mint数量与原Token记录冲突";
        mint.tokenAmount = undefined;
        mint.verified = false;
      } else if (!finalToken(t) || v.sourceIssue) {
        mint.reason = v.sourceIssue || "原Token交付记录结果待核实";
        mint.tokenAmount = undefined;
        mint.verified = false;
      }
      continue;
    }
    add(
      {
        kind,
        source: "token",
        sourceId: t.id,
        offeringIds: [t.offeringId],
        chainId: kind === "Token Mint" ? e?.chainId : undefined,
        hash: isTxHash(t.tx) ? t.tx : undefined,
        logIndex: kind === "Token Mint" ? e?.mintLogIndex : undefined,
        at: t.time,
        tokenAmount: finalToken(t) ? t.amount : undefined,
        verified: finalToken(t) && !v.sourceIssue,
        status: finalToken(t)
          ? "已确认"
          : t.status === "Unknown"
            ? "结果待核实"
            : t.status.includes("失败")
              ? "失败"
              : "待确认",
        reason: kind === "Token Mint" && !v.fundsVerified ? v.reason : v.sourceIssue,
        intentId: kind === "Token Mint" ? e?.deliveryIntentId : undefined,
      },
      obs,
    );
  }
  for (const b of state.distributions) {
    const ids = [
      ...new Set([
        b.offeringId,
        ...(b.equityDividend
          ? b.items?.map((l) => l.offeringId).filter((id): id is string => !!id) || []
          : []),
      ]),
    ].filter((id) => state.offerings.some((o) => o.id === id));
    if (!ids.length) continue;
    if (b.fundingStatus === "已备付") {
      const obs = observation("funding", b.id);
      add(
        {
          kind: "分配备付",
          source: "funding",
          sourceId: b.id,
          offeringIds: ids,
          at: b.fundedAt,
          requestedMinor: Math.round(b.gross * 1e6),
          usdtMinor: obs ? Math.round(b.gross * 1e6) : undefined,
          verified: !!obs,
          status: obs ? "已确认" : "结果待核实",
          reason: obs ? undefined : "已记录备付业务结果；独立链上转账证据待核实",
        },
        obs,
      );
    }
    for (const p of state.distributionPayments.filter((p) => p.batchId === b.id)) {
      const line = b.items?.find((l) => l.holderId === p.holderId);
      if (!line) continue;
      const obs = observation("distribution-payment", p.id),
        known = p.status === "已支付" && p.amount === line.amount;
      add(
        {
          kind:
            b.eventType === "债权本金"
              ? "本金偿还"
              : b.eventType === "债权利息"
                ? "债权利息支付"
                : b.eventType === "股息分配"
                  ? "股息支付"
                  : "租金收益支付",
          source: "distribution-payment",
          sourceId: p.id,
          offeringIds: b.equityDividend && line.offeringId ? [line.offeringId] : ids,
          at: p.at,
          usdtMinor: known && obs ? Math.round(p.amount * 1e6) : undefined,
          requestedMinor: Math.round(p.amount * 1e6),
          verified: known && !!obs,
          status: p.status === "已支付" ? "已确认" : p.status === "失败" ? "失败" : "结果待核实",
          reason: !obs
            ? "仅有支付业务回执，链上来源缺失"
            : known
              ? undefined
              : "支付未成功或与原应付不一致",
          intentId: p.intentId,
        },
        obs,
      );
    }
  }
  for (const task of state.issuanceTasks) {
    if (!state.offerings.some((o) => o.id === task.offeringId)) continue;
    const obs = observation("deployment", task.id);
    add(
      {
        kind: "合约部署",
        source: "deployment",
        sourceId: task.id,
        offeringIds: [task.offeringId],
        at: obs?.confirmedAt || task.submittedAt,
        verified: task.status === "已核验" && !!obs?.txHash,
        status:
          task.status === "已核验"
            ? "已确认"
            : task.status === "失败"
              ? "失败"
              : task.status === "Unknown"
                ? "结果待核实"
                : "待确认",
        reason: obs ? task.reason : "原发布任务缺少独立部署交易证据",
        intentId: task.id,
      },
      obs,
    );
  }
  const grouped = new Map<string, QueryEvent[]>();
  for (const e of events) {
    const key =
      e.chainId && e.hash ? "TX:" + e.chainId + ":" + e.hash : "REF:" + e.source + ":" + e.sourceId;
    const rows = grouped.get(key) || [];
    rows.push(e);
    grouped.set(key, rows);
  }
  const transactions = [...grouped.entries()]
    .map(([id, rows]) => {
      const unique = new Map<string, QueryEvent>(),
        issues: string[] = [];
      for (const e of rows) {
        const key =
            e.logIndex === undefined
              ? "missing:" + e.source + ":" + e.sourceId + ":" + e.kind
              : String(e.logIndex),
          prior = unique.get(key);
        if (prior) {
          const keys = ["kind", "tokenAmount", "usdtMinor", "from", "to"] as const;
          const conflict = keys.some(
            (k) =>
              prior[k] !== undefined &&
              e[k] !== undefined &&
              String(prior[k]).toLowerCase() !== String(e[k]).toLowerCase(),
          );
          if (conflict) {
            issues.push("同一交易Log存在冲突证据");
            unique.set(key, {
              ...prior,
              verified: false,
              tokenAmount: undefined,
              usdtMinor: undefined,
              reason: "事件冲突，金额及数量不计成功",
            });
          } else {
            unique.set(key, {
              ...e,
              ...Object.fromEntries(Object.entries(prior).filter(([, v]) => v !== undefined)),
              sourceId: prior.sourceId + "|" + e.sourceId,
            });
          }
        } else unique.set(key, { ...e });
      }
      const es = [...unique.values()],
        hash = rows[0].hash,
        chainId = rows[0].chainId,
        scope = hash && chainId ? ("transaction" as const) : ("pending" as const);
      const atomic =
          es.some((e) => e.kind === "Token Mint") && es.some((e) => e.kind === "企业USDT到账"),
        type = es.some((e) => ["Token Mint", "企业USDT到账"].includes(e.kind))
          ? "发行交付及资金释放"
          : es[0].kind;
      if (
        scope === "transaction" &&
        es.some((e) => e.logIndex === undefined) &&
        type !== "合约部署"
      )
        issues.push("部分事件Log未记录，不能重复累计或宣称核对完成");
      if (chainId && chainId !== 10) issues.push("网络不是约定的OP Mainnet");
      issues.push(...es.map((e) => e.reason).filter((v): v is string => !!v));
      if (type === "发行交付及资金释放" && !atomic)
        issues.push("缺少同一原子交易的Mint或实际USDT Transfer独立事实");
      const failed = es.some((e) => e.status === "失败"),
        pending = es.some((e) => e.status === "待确认"),
        status = failed
          ? "失败"
          : es.some((e) => e.status === "结果待核实" || !e.verified)
            ? "结果待核实"
            : pending
              ? "待确认"
              : scope === "pending"
                ? "未取得链上记录"
                : "已确认";
      const conflict = issues.some((i) => i.includes("冲突")),
        tokenEvents = es.filter((e) => e.tokenAmount !== undefined),
        moneyEvents = es.filter(
          (e) => e.usdtMinor !== undefined && (atomic ? e.kind === "企业USDT到账" : true),
        );
      const validEvents =
        !failed &&
        !pending &&
        scope === "transaction" &&
        es.every((e) => e.logIndex !== undefined || e.kind === "合约部署") &&
        !conflict &&
        chainId === 10;
      const at = rows
        .map((e) => e.at)
        .filter((x): x is string => !!x)
        .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
      return {
        id,
        hash,
        chainId,
        type,
        status,
        at,
        confirmedAt: rows.find((e) => e.confirmedAt)?.confirmedAt,
        offeringIds: [...new Set(rows.flatMap((e) => e.offeringIds))],
        contractIds: [...new Set(rows.map((e) => e.contractId).filter((x): x is string => !!x))],
        sourceRefs: [...new Set(rows.flatMap((e) => e.sourceId.split("|")))],
        events: es,
        issues: [...new Set(issues)],
        tokenAmount:
          validEvents &&
          tokenEvents.length &&
          es.filter((e) => e.kind.includes("Token")).every((e) => e.verified)
            ? tokenEvents.reduce((n, e) => n + (e.tokenAmount || 0), 0)
            : undefined,
        usdtMinor:
          validEvents && moneyEvents.length && moneyEvents.every((e) => e.verified)
            ? moneyEvents.reduce((n, e) => n + (e.usdtMinor || 0), 0)
            : undefined,
        requestedMinor: rows.find((e) => e.requestedMinor !== undefined)?.requestedMinor,
        scope,
      };
    })
    .sort(
      (a, b) =>
        (Date.parse(b.at || "") || 0) - (Date.parse(a.at || "") || 0) || a.id.localeCompare(b.id),
    );
  if (!offeringScope) return transactions;
  return transactions.flatMap((t) => {
    const events = t.events.filter((e) => e.offeringIds.some((id) => offeringScope.includes(id)));
    if (!events.length) return [];
    const partial = events.some((e) => e.offeringIds.some((id) => !offeringScope.includes(id)));
    const eligible = (e: QueryEvent) =>
      e.verified &&
      e.status === "已确认" &&
      e.chainId === 10 &&
      !!e.hash &&
      (e.logIndex !== undefined || e.kind === "合约部署");
    const tokens = events.filter((e) => e.kind.includes("Token")),
      money = events.filter((e) => e.usdtMinor !== undefined);
    const blocked = t.status === "失败" || partial;
    return [
      {
        ...t,
        events,
        offeringIds: [
          ...new Set(
            events.flatMap((e) => e.offeringIds.filter((id) => offeringScope.includes(id))),
          ),
        ],
        tokenAmount:
          !blocked && tokens.length && tokens.every(eligible)
            ? tokens.reduce((n, e) => n + (e.tokenAmount || 0), 0)
            : undefined,
        usdtMinor:
          !blocked && money.length && money.every(eligible)
            ? money.reduce((n, e) => n + (e.usdtMinor || 0), 0)
            : undefined,
        requestedMinor: events.length === 1 ? events[0].requestedMinor : undefined,
        issues: partial
          ? [...t.issues, "跨期共同事件无法按本期拆分金额，请查看整笔交易及归属"]
          : t.issues,
      },
    ];
  });
}
export function resolveTokenTransaction(state: AppState, id: string) {
  return tokenTransactions(state).find((t) => t.id === id || t.sourceRefs.includes(id));
}
