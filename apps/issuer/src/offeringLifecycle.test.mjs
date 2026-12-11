import test from "node:test";
import assert from "node:assert/strict";
import { emptyState } from "./data.ts";
import { deleteUnreferencedOffering, effectiveOfferingStatus, offeringDeleteIssue } from "./offeringLifecycle.ts";

const draft = { id: "OFF-1", assetId: "AST-1", instrumentId: "INS-1", name: "首期", round: "第 1 期", tokens: 10, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", status: "草稿", walletId: "W-1" };

test("list filter uses the same status as its visible label", () => {
  assert.equal(effectiveOfferingStatus({ ...draft, status: "待开始", subscriptionStatus: "Sandbox 认购中" }), "认购中");
  assert.equal(effectiveOfferingStatus(draft), "草稿");
});

test("only a pure draft can be deleted; shared project and source objects remain", () => {
  const state = { ...structuredClone(emptyState), offerings: [{ ...draft, projectId: "PRJ-1" }], projects: [{ id: "PRJ-1", assetId: "AST-1", instrumentId: "INS-1", instrumentVersion: "v1", name: "项目", status: "Draft" }] };
  assert.equal(offeringDeleteIssue(state, draft.id), null);
  const removed = deleteUnreferencedOffering(state, draft.id).state;
  assert.equal(removed.offerings.length, 0);
  assert.equal(removed.projects.length, 1, "删除草稿不级联删除发行项目");
  const withOrder = { ...state, orders: [{ id: "ORD-1", offeringId: draft.id }] };
  assert.match(offeringDeleteIssue(withOrder, draft.id), /认购订单/);
  assert.equal(deleteUnreferencedOffering(withOrder, draft.id).state, withOrder);
  const confirmed = { ...state, offerings: [{ ...draft, confirmed: true }] };
  assert.match(offeringDeleteIssue(confirmed, draft.id), /不可删除/);
});
