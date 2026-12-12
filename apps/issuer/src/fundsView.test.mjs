import test from "node:test";
import assert from "node:assert/strict";
import { demoState } from "./data.ts";
import { receiptView, refundView } from "./fundsView.ts";

const addr = (digit) => `0x${digit.repeat(40)}`;
const hash = (digit) => `0x${digit.repeat(64)}`;

function receiptFixture() {
  const state = demoState();
  const payment = state.payments[0];
  const order = state.orders.find(row => row.id === payment.orderId);
  const offering = state.offerings.find(row => row.id === order.offeringId);
  const holder = state.holders.find(row => row.orderId === order.id);
  offering.confirmationSnapshot = { ...offering.confirmationSnapshot, walletAddress: addr("a") };
  holder.effectiveAt = "2026-10-08T14:25:00Z";
  state.allocations.push({ id: "ALL-1", orderId: order.id, offeringId: offering.id,
    investorId: order.investorId, quantity: order.confirmed, rights: order.confirmed,
    status: "已配售", environment: "Sandbox", createdAt: "2026-10-08T14:25:00Z" });
  payment.intentId = "INT-1";
  payment.fundsEvidence = {
    paymentIntentId: "INT-1", escrowContract: addr("b"), tokenAddress: addr("c"),
    chainId: 10, escrowTxHash: hash("1"), escrowFinal: true,
    escrowAmountMinor: 120_000_000_000, deliveryIntentId: "DEL-1",
    deliveryTxHash: hash("2"), mintTxHash: hash("2"), mintLogIndex: 3,
    transferLogIndex: 4, transferTokenAddress: addr("c"), transferFrom: addr("b"),
    transferTo: addr("a"), transferAmountMinor: 120_000_000_000,
    releaseAmountMinor: 120_000_000_000, transferChainId: 10, deliveryFinal: true,
  };
  return { state, payment };
}

test("legacy payment match never proves escrow or issuer receipt", () => {
  const state = demoState();
  const view = receiptView(state, state.payments[0]);
  assert.equal(view.escrowStatus, "待核实");
  assert.equal(view.receivedAmountMinor, 0);
});

test("same final transaction and fixed wallet prove receipt once", () => {
  const { state, payment } = receiptFixture();
  assert.equal(receiptView(state, payment).receivedAmountMinor, 120_000_000_000);
  for (const key of ["deliveryFinal", "transferTo", "transferFrom", "transferTokenAddress", "transferChainId", "releaseAmountMinor", "mintTxHash", "transferLogIndex"]) {
    const copy = structuredClone(state);
    if (key === "deliveryFinal") copy.payments[0].fundsEvidence[key] = false;
    else if (key === "transferLogIndex") copy.payments[0].fundsEvidence[key] = undefined;
    else copy.payments[0].fundsEvidence[key] = key === "releaseAmountMinor" ? 1 : "mismatch";
    assert.equal(receiptView(copy, copy.payments[0]).receivedAmountMinor, 0, key);
  }
});

test("duplicate transfer log is held for reconciliation instead of double counted", () => {
  const { state, payment } = receiptFixture();
  const duplicate = { ...payment, id: "PAY-DUP", fundsEvidence: { ...payment.fundsEvidence } };
  state.payments.push(duplicate);
  assert.equal(receiptView(state, payment).receivedAmountMinor, 0);
  assert.equal(receiptView(state, duplicate).receivedAmountMinor, 0);
});

test("a transfer that differs from actual allocation times frozen price cannot prove receipt", () => {
  const { state, payment } = receiptFixture();
  payment.fundsEvidence.transferAmountMinor = 1_000_000;
  payment.fundsEvidence.releaseAmountMinor = 1_000_000;
  assert.equal(receiptView(state,payment).receivedAmountMinor,0);
});

test("subsequent evidenced principal settlement preserves historical issuer receipt", () => {
  const { state, payment } = receiptFixture();
  const holder = state.holders.find(h => h.orderId === payment.orderId);
  holder.registration = '模拟已清偿';
  holder.settledAt = '2026-12-01T08:00:00Z';
  payment.fundsEvidence.deliveryConfirmedAt = '2026-10-08T15:00:00Z';
  assert.equal(receiptView(state,payment).receivedAmountMinor,120_000_000_000);
  holder.settledAt = '2026-10-01T08:00:00Z';
  assert.equal(receiptView(state,payment).receivedAmountMinor,0);
});

test("refund Unknown is not success and final transfer requires original reference", () => {
  const payment = { id: "PAY-1", orderId: "ORD-1", expected: 1, received: 1, status: "最终匹配", time: "now",
    fundsEvidence: { paymentIntentId: "INT-1", payerAddress: addr("a"), escrowContract: addr("b"), tokenAddress: addr("c"), chainId: 10, escrowTxHash: hash("1"), escrowFinal: true, escrowAmountMinor: 1_000_000 },
    refundEvidence: { refundIntentId: "REF-1", originalPaymentId: "PAY-1", authorizationRef: "AUTH-1", status: "unknown",
      amountMinor: 1_000_000, recipient: addr("a"), txHash: hash("3"), transferLogIndex: 0,
      chainId: 10, transferTokenAddress: addr("c"), transferFrom: addr("b"), transferTo: addr("a"), transferAmountMinor: 1_000_000, final: true } };
  assert.equal(refundView(payment).refundedAmountMinor, 0);
  payment.refundEvidence.status = "refunded";
  assert.equal(refundView(payment).refundedAmountMinor, 1_000_000);
  payment.refundEvidence.originalPaymentId = "OTHER";
  assert.equal(refundView(payment).refundedAmountMinor, 0);
  payment.refundEvidence.originalPaymentId = "PAY-1";
  payment.refundEvidence.transferTokenAddress = addr("d");
  assert.equal(refundView(payment).refundedAmountMinor, 0);
});

test("refund eligibility and attempt history do not imply money returned", () => {
  const payment = { id: "PAY-2", orderId: "ORD-2", expected: 2, received: 2, status: "金额不符", time: "now",
    refundEvidence: { refundIntentId: "REF-2", originalPaymentId: "PAY-2", eligibility: "eligible",
      authorizationRef: "AUTH-2", status: "unknown", amountMinor: 2_000_000,
      attempts: [{ number: 1, txHash: hash("4"), status: "unknown", at: "now" }] } };
  const view = refundView(payment);
  assert.equal(view.eligibility, "可申请平台授权");
  assert.equal(view.attempts.length, 1);
  assert.equal(view.refundedAmountMinor, 0);
});
