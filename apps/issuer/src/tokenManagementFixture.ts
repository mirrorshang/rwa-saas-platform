import type { AppState } from "./data.ts";
import { acceptanceSandbox } from "./acceptanceSandbox.ts";
import { appendFinalClosureScenarios } from "./finalClosureScenarios.ts";
import { fixedInstrument } from "./postInvestmentPresentation.ts";
import {
  isTxHash,
  type TokenContractBinding,
  type TokenObservation,
} from "./tokenManagementQuery.ts";
/** Independent test fixture only. Never automatically imported into an existing user's state. */
export function tokenManagementFixture(): AppState {
  const s = appendFinalClosureScenarios(acceptanceSandbox()),
    contracts: TokenContractBinding[] = [],
    observations: TokenObservation[] = [];
  const addr = (n: number) => "0x" + n.toString(16).padStart(40, "0"),
    hash = (n: number) => "0x" + n.toString(16).padStart(64, "0");
  const grouped = new Map<string, string[]>();
  for (const o of s.offerings.filter((o) => o.publicationStatus === "Sandbox 已发布")) {
    if (o.id.startsWith("FCO-") && !["FCO-PUBLISHED", "FCO-ACTIVE", "FCO-PAUSED"].includes(o.id))
      continue;
    const ins = fixedInstrument(s, o.id)!;
    const key = ins.id + ":" + ins.version;
    grouped.set(key, [...(grouped.get(key) || []), o.id]);
  }
  let sequence = 100;
  for (const ids of grouped.values()) {
    const ins = fixedInstrument(s, ids[0])!,
      id = "TEST-TC-" + sequence;
    contracts.push({
      id,
      kind: "token",
      instrumentId: ins.id,
      compatibleVersions: [ins.version],
      offeringIds: ids,
      chainId: 10,
      address: addr(sequence++),
      name: "测试权益Token " + ins.type,
      symbol: "TST" + sequence,
      standard: "ERC-20",
      status: "已部署",
      deployedAt: "2026-12-12T00:00:07Z",
      syncedAt: "2026-12-12T01:02:09Z",
      sourceRef: "隔离测试合约关系；非生产部署",
    });
    for (const oid of ids)
      contracts.push({
        id: "TEST-SUB-" + oid,
        kind: "subscription",
        offeringIds: [oid],
        chainId: 10,
        address: addr(sequence++),
        sourceRef: "隔离测试逐期认购合约",
        status: "已部署",
      });
  }
  const shared = "TEST-PLATFORM-DISTRIBUTION";
  contracts.push({
    id: shared,
    kind: "distribution",
    offeringIds: [],
    chainId: 10,
    address: addr(999),
    status: "已部署",
    sourceRef: "隔离测试平台共享分配地址",
  });
  for (const p of s.payments) {
    const o = s.orders.find((o) => o.id === p.orderId),
      sub = contracts.find(
        (c) => c.kind === "subscription" && c.offeringIds.includes(o?.offeringId || ""),
      );
    if (!sub || !p.fundsEvidence) continue;
    const e = p.fundsEvidence;
    e.escrowContract = sub.address!;
    if (e.transferFrom) e.transferFrom = sub.address;
    if (p.refundEvidence?.transferFrom) p.refundEvidence.transferFrom = sub.address;
    observations.push({
      source: "payment",
      sourceId: p.id,
      contractId: sub.id,
      chainId: 10,
      logIndex: e.paymentLogIndex,
      blockNumber: 200001,
    });
    if (p.refundEvidence)
      observations.push({
        source: "refund",
        sourceId: p.id,
        contractId: sub.id,
        chainId: 10,
        blockNumber: 200002,
      });
  }
  for (const [index, t] of s.tokens.entries()) {
    const c = contracts.find((c) => c.kind === "token" && c.offeringIds.includes(t.offeringId));
    if (!c) continue;
    const p = s.payments.find((p) => p.orderId === t.orderId),
      e = p?.fundsEvidence;
    if (!isTxHash(t.tx)) t.tx = hash(9000 + index);
    observations.push({
      source: "token",
      sourceId: t.id,
      contractId: c.id,
      chainId: 10,
      txHash: t.tx,
      logIndex: t.operation === "Mint / 交付" ? (e?.mintLogIndex ?? index + 200) : index + 200,
      blockNumber: 200010 + index,
      to: addr(5000 + index),
      confirmedAt: t.time,
    });
  }
  for (const [index, p] of s.distributionPayments.entries())
    observations.push({
      source: "distribution-payment",
      sourceId: p.id,
      contractId: shared,
      chainId: 10,
      txHash: hash(10000 + index),
      logIndex: 3,
      blockNumber: 220000 + index,
      confirmedAt: p.status === "已支付" ? p.at : undefined,
    });
  for (const [index, b] of s.distributions.entries())
    if (b.fundingStatus === "已备付")
      observations.push({
        source: "funding",
        sourceId: b.id,
        contractId: shared,
        chainId: 10,
        txHash: hash(11000 + index),
        logIndex: 2,
        blockNumber: 230000 + index,
        confirmedAt: b.fundedAt,
      });
  for (const [index, t] of s.issuanceTasks.entries()) {
    const c = contracts.find(
      (c) => c.kind === "subscription" && c.offeringIds.includes(t.offeringId),
    );
    if (c)
      observations.push({
        source: "deployment",
        sourceId: t.id,
        contractId: c.id,
        chainId: 10,
        txHash: hash(12000 + index),
        blockNumber: 240000 + index,
        confirmedAt: t.status === "已核验" ? t.updatedAt : undefined,
      });
  }
  // Deliberately irrelevant evidence must not grant access to another tenant/project.
  contracts.push({
    id: "FOREIGN-CONTRACT",
    kind: "distribution",
    offeringIds: ["FOREIGN-OFFERING"],
    chainId: 10,
    address: addr(998),
    sourceRef: "隔离负例",
  });
  observations.push({
    source: "distribution-payment",
    sourceId: "FOREIGN-PAYMENT",
    contractId: "FOREIGN-CONTRACT",
    chainId: 10,
    txHash: hash(13000),
    logIndex: 1,
  });
  s.tokenQueryEvidence = {
    environment: "Sandbox",
    issuerRegistration: s.company!.registration,
    contracts,
    observations,
  };
  return s;
}
