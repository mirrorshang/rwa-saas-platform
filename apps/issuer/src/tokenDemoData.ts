import type { AppState } from "./data.ts";
import { tokenManagementFixture } from "./tokenManagementFixture.ts";
import { confirmAndLaunchSandboxOffering } from "./issuerOfferingLaunch.ts";
import { advanceSandboxIssuance, resolveSandboxIssuance } from "./issuerModule02.ts";
import {
  createMockInvestor,
  approveMockInvestorKyc,
  createMockOrder,
  recordMockPayment,
  allocateMockOrder,
  registerMockHolder,
  deliverMockTokens,
} from "./issuerModule03.ts";
import {
  payMockDistributionLine,
  recordClaimRequest,
  recordClaimOutcome,
} from "./issuerModule04.ts";
import { fixedInstrument } from "./postInvestmentPresentation.ts";
export const TOKEN_DEMO_KEY = "rwa-token-product-demo-session";
export type TokenDemoMode = "normal" | "exceptions";
/** Builds a new, explicitly fictitious tenant. Never reads or migrates a user's state. */
export function tokenProductDemo(mode: TokenDemoMode = "normal"): AppState {
  let s = tokenManagementFixture();
  if (mode === "exceptions") {
    s.tokens.find((t) => t.id === "TOK-3001")!.amount += 1;
    s.distributionPayments.find((p) => p.batchId === "DST-1003")!.amount += 1;
    return s;
  }
  const apply = (r: { state: AppState; error?: string }) => {
    if (r.error) throw Error(r.error);
    s = r.state;
  };
  const next = s.offerings.find((o) => o.id === "SBO-RE-NEXT")!;
  next.start = "2026-11-15";
  next.end = "2027-03-01";
  next.price = 110;
  next.minimum = 220;
  apply(
    confirmAndLaunchSandboxOffering(s, next.id, next.revision || 1, true, "2026-11-14T02:00:07Z"),
  );
  apply(advanceSandboxIssuance(s, next.id, "2026-11-14T02:01:07Z"));
  apply(resolveSandboxIssuance(s, next.id, "success", "2026-11-14T02:02:07Z"));
  apply(createMockInvestor(s, next.id, "林悦", "自然人", "TOKEN-DEMO-INVESTOR"));
  const investor = s.investors.find((i) => i.requestKey === "TOKEN-DEMO-INVESTOR")!;
  apply(approveMockInvestorKyc(s, investor.id));
  apply(createMockOrder(s, next.id, investor.id, 20, "TOKEN-DEMO-ORDER", "2026-11-16"));
  const order = s.orders.find((o) => o.requestKey === "TOKEN-DEMO-ORDER")!;
  apply(recordMockPayment(s, order.id, "TOKEN-DEMO-PAYMENT", "success", "2026-11-16T01:00:09Z"));
  const addr = (n: number) => "0x" + n.toString(16).padStart(40, "0"),
    hash = (n: number) => "0x" + n.toString(16).padStart(64, "0");
  s.payments.find((p) => p.orderId === order.id)!.fundsEvidence = {
    environment: "Sandbox",
    chainId: 10,
    paymentIntentId: "TOKEN-DEMO-PAYMENT",
    payerAddress: addr(55001),
    escrowContract: addr(55002),
    tokenAddress: addr(0x55d7),
    escrowTxHash: hash(55001),
    escrowFinal: true,
    escrowAmountMinor: 2200e6,
    paymentLogIndex: 0,
    observedBlock: 310001,
    confirmations: 64,
    syncStatus: "已同步",
    lastSyncedAt: "2026-11-16T01:05:09Z",
  };
  apply(allocateMockOrder(s, order.id, "2026-11-16T02:00:09Z", 20));
  apply(registerMockHolder(s, order.id, "2026-11-16T03:00:09Z"));
  apply(deliverMockTokens(s, order.id, "2026-11-16T04:00:09Z"));
  const pay = s.payments.find((p) => p.orderId === order.id)!,
    e = pay.fundsEvidence!;
  Object.assign(e, {
    deliveryIntentId: "TOKEN-DEMO-DELIVERY",
    deliveryTxHash: hash(55002),
    mintTxHash: hash(55002),
    transferTxHash: hash(55002),
    mintLogIndex: 1,
    transferLogIndex: 2,
    transferTokenAddress: e.tokenAddress,
    transferFrom: e.escrowContract,
    transferTo: s.wallets.find((w) => w.id === "SBW-MPC")!.address,
    transferAmountMinor: 2200e6,
    releaseAmountMinor: 2200e6,
    transferChainId: 10,
    deliveryFinal: true,
    deliveryConfirmedAt: "2026-11-16T04:00:09Z",
    lastSyncedAt: "2026-11-16T04:05:09Z",
  });
  const token = s.tokens.find((t) => t.orderId === order.id)!;
  token.tx = e.mintTxHash!;
  s.sandboxWalletLedger!.transactions.push({
    id: "TOKEN-DEMO-RECEIPT",
    walletId: "SBW-MPC",
    direction: "in",
    type: "subscription_proceeds_auto_receipt",
    amountMinor: 2200e6,
    from: e.transferFrom!,
    to: e.transferTo!,
    txHash: e.deliveryTxHash!,
    logIndex: 2,
    at: "2026-11-16T04:00:09Z",
    sourceRef: order.id + " / " + pay.id + " / " + e.deliveryIntentId,
    status: "Sandbox 最终确认",
  });
  const evidence = s.tokenQueryEvidence!,
    tc = evidence.contracts.find((c) => c.kind === "token" && c.offeringIds.includes("SBO-RE-A"))!;
  tc.offeringIds.push(next.id);
  evidence.contracts.push({
    id: "TOKEN-DEMO-SUB-THIRD",
    kind: "subscription",
    offeringIds: [next.id],
    chainId: 10,
    address: e.escrowContract,
    status: "已部署",
    sourceRef: "独立演示第三期认购",
  });
  evidence.observations.push(
    {
      source: "payment",
      sourceId: pay.id,
      contractId: "TOKEN-DEMO-SUB-THIRD",
      chainId: 10,
      blockNumber: 310001,
    },
    {
      source: "token",
      sourceId: token.id,
      contractId: tc.id,
      chainId: 10,
      txHash: token.tx,
      logIndex: 1,
      blockNumber: 310002,
      to: addr(55001),
      confirmedAt: token.time,
    },
    {
      source: "deployment",
      sourceId: s.issuanceTasks.find((t) => t.offeringId === next.id)!.id,
      contractId: "TOKEN-DEMO-SUB-THIRD",
      chainId: 10,
      txHash: hash(55003),
      blockNumber: 310000,
      confirmedAt: "2026-11-14T02:02:07Z",
    },
  );
  // Finish existing reviewed interest/dividend lines through their original payment function.
  for (const batchId of ["DST-1002", "DST-1003"]) {
    const b = s.distributions.find((b) => b.id === batchId)!;
    for (const line of b.items || []) {
      if (s.distributionPayments.some((p) => p.batchId === b.id && p.holderId === line.holderId))
        continue;
      if (b.paymentMethod === "claim") {
        const key = "TOKEN-DEMO-CLAIM-" + line.holderId;
        apply(recordClaimRequest(s, b.id, line.holderId, key, "2026-12-06T08:01:11Z"));
        apply(recordClaimOutcome(s, b.id, line.holderId, key, "paid", "2026-12-06T08:02:11Z"));
      } else
        apply(
          payMockDistributionLine(
            s,
            b.id,
            line.holderId,
            "TOKEN-DEMO-PAY-" + line.holderId,
            "success",
            "2026-12-06T08:02:11Z",
          ),
        );
    }
  }
  for (const [i, p] of s.distributionPayments.entries())
    if (
      !evidence.observations.some((o) => o.source === "distribution-payment" && o.sourceId === p.id)
    )
      evidence.observations.push({
        source: "distribution-payment",
        sourceId: p.id,
        contractId: "TEST-PLATFORM-DISTRIBUTION",
        chainId: 10,
        txHash: hash(56000 + i),
        logIndex: 3,
        blockNumber: 320000 + i,
        confirmedAt: p.at,
      });
  // The two equity rounds share a single authorized payment transaction, with separate logs.
  const dividend = s.distributionPayments.filter((p) => p.batchId === "DST-1003");
  for (const [i, p] of dividend.entries()) {
    const o = evidence.observations.find(
      (o) => o.source === "distribution-payment" && o.sourceId === p.id,
    )!;
    o.txHash = hash(57000);
    o.logIndex = 10 + i;
    o.blockNumber = 330000;
    o.confirmedAt = "2026-12-06T08:02:11Z";
  }
  s.offerings = s.offerings.filter((o) => !o.id.startsWith("FCO-") && !!o.publicationStatus);
  s.wallets = s.wallets.filter((w) => !w.id.startsWith("FCW-"));
  const offIds = new Set(s.offerings.map((o) => o.id));
  s.issuanceTasks = s.issuanceTasks.filter((t) => offIds.has(t.offeringId));
  s.publications = s.publications.filter((p) => offIds.has(p.offeringId));
  s.tokens = s.tokens.filter((t) => offIds.has(t.offeringId));
  const invalid = new Set(
    s.payments
      .filter(
        (p) => !p.fundsEvidence || (p.refundEvidence && p.refundEvidence.status !== "refunded"),
      )
      .map((p) => p.orderId),
  );
  s.payments = s.payments.filter((p) => !invalid.has(p.orderId));
  s.orders = s.orders.filter((o) => offIds.has(o.offeringId) && !invalid.has(o.id));
  const orderIds = new Set(s.orders.map((o) => o.id));
  s.payments = s.payments.filter((p) => orderIds.has(p.orderId));
  s.allocations = s.allocations.filter((a) => orderIds.has(a.orderId) && offIds.has(a.offeringId));
  s.holders = s.holders.filter(
    (h) =>
      offIds.has(h.offeringId) &&
      (orderIds.has(h.orderId) || s.tokens.some((t) => t.targetHolderId === h.id)),
  );
  s.holderSnapshots = s.holderSnapshots.filter((h) => offIds.has(h.offeringId));
  evidence.contracts = evidence.contracts.filter(
    (c) =>
      (c.kind === "distribution" && c.offeringIds.length === 0) ||
      c.offeringIds.some((id) => offIds.has(id)),
  );
  for (const c of evidence.contracts) {
    c.offeringIds = c.offeringIds.filter((id) => offIds.has(id));
    if (c.kind === "subscription") {
      const task = s.issuanceTasks.find((t) => t.offeringId === c.offeringIds[0]);
      c.deployedAt = task?.updatedAt || "2026-11-01T00:00:07Z";
    } else if (c.kind === "token") {
      const ins = fixedInstrument(s, c.offeringIds[0])!;
      c.deployedAt = "2026-10-01T00:00:07Z";
      c.name = ins.name.replace(/Sandbox\s*/g, "");
      c.symbol = "CG" + String(evidence.contracts.indexOf(c) + 1).padStart(3, "0");
    }
  }
  for (const a of s.assets) a.name = a.name.replace(/Sandbox\s*/g, "");
  for (const i of s.instruments) i.name = i.name.replace(/Sandbox\s*/g, "");
  for (const o of s.offerings) {
    const a = s.assets.find((a) => a.id === o.assetId)!;
    o.name = a.name + " · " + o.round;
    if (o.confirmationSnapshot) o.confirmationSnapshot.offeringTerms.name = o.name;
  }
  // These are newly constructed demo facts, with explicit event timestamps and wallets.
  for (const t of s.tokens) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(t.time)) {
      t.time = t.time + "T00:00:11Z";
      const obs = evidence.observations.find((o) => o.source === "token" && o.sourceId === t.id);
      if (obs) obs.confirmedAt = t.time;
    }
  }
  const shared = evidence.contracts.find((c) => c.kind === "distribution")!;
  for (const obs of evidence.observations) {
    if (obs.source === "distribution-payment") {
      const p = s.distributionPayments.find((p) => p.id === obs.sourceId);
      if (p) {
        obs.from = shared.address;
        obs.to = addr(60000 + s.holders.findIndex((h) => h.id === p.holderId));
      }
    }
    if (obs.source === "funding") {
      obs.from = s.wallets.find((w) => w.id === "SBW-MPC")!.address;
      obs.to = shared.address;
    }
  }
  s.company = { ...s.company!, name: "澄光资产 · 产品演示" };
  return s;
}
