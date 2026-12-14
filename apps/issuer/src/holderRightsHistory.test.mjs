import test from "node:test";
import assert from "node:assert/strict";
import { emptyState } from "./data.ts";
import { holderRightsHistory } from "./holderHistory.ts";

function fixture() {
  const state = structuredClone(emptyState);
  state.offerings.push({ id: "OFF-1", instrumentId: "INS-1", instrumentVersion: "v1",
    confirmationSnapshot: { instrument: { id: "INS-1", version: "v1", totalRights: 100, tokenCap: 100 } } });
  const source = { id: "HOL-1", offeringId: "OFF-1", orderId: "ORD-1", investorId: "INV-1",
    rights: 10, tokens: 10, registration: "登记有效", environment: "Sandbox",
    effectiveAt: "2026-12-01T10:00:00+08:00", allocationId: "ALL-1" };
  state.holders.push(source);
  state.allocations.push({ id: "ALL-1", orderId: "ORD-1", offeringId: "OFF-1", investorId: "INV-1",
    quantity: 10, rights: 10, status: "已配售", environment: "Sandbox", createdAt: "2026-12-01T09:00:00+08:00" });
  return { state, source };
}

test("registered allocation creates a sourced before-and-after history entry", () => {
  const { state, source } = fixture();
  const view = holderRightsHistory(state, source);
  assert.equal(view.reason, "");
  assert.deepEqual(view.entries.map(row => [row.type, row.before, row.after, row.sourceRef]), [["新增登记", 0, 10, "ALL-1"]]);
});

test("confirmed transfer registration replays both holders without changing source records", () => {
  const { state, source } = fixture();
  const target = { id: "HOL-2", offeringId: "OFF-1", orderId: "ORD-2", investorId: "INV-2",
    rights: 4, tokens: 4, registration: "登记有效", environment: "Sandbox",
    effectiveAt: "2026-12-02T10:00:00+08:00", registrationEventId: "TOK-1" };
  state.holders.push(target);
  state.tokens.push({ id: "TOK-1", offeringId: "OFF-1", orderId: "ORD-2", sourceHolderId: "HOL-1",
    targetHolderId: "HOL-2", operation: "Transfer / 转让", status: "模拟确认", amount: 4,
    sequence: 1, tx: "0xdemo", time: target.effectiveAt });
  source.rights = 6;
  const before = structuredClone(state);
  assert.deepEqual(holderRightsHistory(state, source).entries.map(row => row.after), [10, 6]);
  assert.deepEqual(holderRightsHistory(state, target).entries.map(row => row.after), [4]);
  assert.deepEqual(state, before);
  state.tokens[0].time = "2026-11-30T10:00:00+08:00";
  assert.match(holderRightsHistory(state, source).reason, /待核实/);
});

test("missing or inconsistent rights evidence fails closed", () => {
  const { state, source } = fixture();
  source.rights = 11;
  assert.match(holderRightsHistory(state, source).reason, /不一致/);
  state.allocations = [];
  assert.equal(holderRightsHistory(state, source).entries.length, 0);
});

test("allocation must match the holder investor and have a positive whole quantity", () => {
  const { state, source } = fixture();
  state.allocations[0].investorId = "INV-OTHER";
  assert.equal(holderRightsHistory(state, source).entries.length, 0);
  state.allocations[0].investorId = source.investorId;
  state.allocations[0].quantity = 0.5;
  state.allocations[0].rights = 0.5;
  assert.equal(holderRightsHistory(state, source).entries.length, 0);
});
