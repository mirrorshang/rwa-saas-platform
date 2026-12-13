import test from "node:test";
import { referenceFacts } from "../test-fixtures/residential-reference.mjs";
import assert from "node:assert/strict";
import { emptyState } from "./data.ts";
import { ensureProjects } from "./issuerModule01.ts";
import { checkDraftOfferingConditions, confirmAndLaunchSandboxOffering } from "./issuerOfferingLaunch.ts";

function fixture() {
  const state = structuredClone(emptyState);
  state.company = { name: "测试企业" };
  state.kybStatus = "已通过";
  state.plan = "Standard";
  state.planEnd = "2027-11-13";
  state.assets = [{ ...structuredClone(referenceFacts), id: "AST-1", name: "北京朝阳住宅", code: "A-1", category: "房地产", subtype: "住宅物业", value: 250000, status: "Ready", updated: "today", version: 1, missing: [], files: ["权属证明", "估值依据", "租赁合同"].map((category, i) => ({ id: `FA-${i}`, name: `${i}.pdf`, category, status: "可引用" })) }];
  state.instruments = [{ id: "INS-1", assetId: "AST-1", name: "租金权益", type: "收益参与权", version: "v1", totalRights: 25000, unit: "Token", tokenCap: 25000, used: 0, status: "Ready", updated: "today", missing: [], terms: { responsibleParty: "测试企业" }, files: [{ id: "FI-1", name: "条款.pdf", category: "核心协议", status: "可引用" }] }];
  state.wallets = [{ id: "WAL-1", name: "模拟钱包", type: "Mock", address: "0x1111111111111111111111111111111111111111", network: "OP Mainnet", status: "已验证", isDefault: true }];
  state.offerings = [{ id: "OFF-1", assetId: "AST-1", instrumentId: "INS-1", name: "住宅首期", round: "第 1 期", tokens: 100, price: 10, minimum: 100, start: "2026-12-01", end: "2027-02-28", status: "草稿", walletId: "WAL-1", summary: "租金收益及风险说明", disclosureFiles: [{ id: "FO-1", name: "披露.pdf", category: "发行披露", status: "可引用" }], revision: 1 }];
  return ensureProjects(state);
}

test("draft precheck is read only; final action confirms, reserves and creates one task", () => {
  const state = fixture();
  const original = JSON.stringify(state);
  const preview = checkDraftOfferingConditions(state, "OFF-1", "2026-11-19T00:00:00Z");
  assert.equal(preview.groups.length, 6);
  assert.equal(preview.groups.every(group => group.passed), true);
  assert.equal(JSON.stringify(state), original);
  assert.equal(confirmAndLaunchSandboxOffering(state, "OFF-1", 1, false, "2026-11-19T00:00:00Z").changed, false);
  const result = confirmAndLaunchSandboxOffering(state, "OFF-1", 1, true, "2026-11-19T00:00:00Z");
  assert.equal(result.error, undefined);
  assert.equal(result.state.offerings[0].confirmed, true);
  assert.equal(result.state.instruments[0].used, 100);
  assert.equal(result.state.issuanceTasks.length, 1);
  assert.equal(confirmAndLaunchSandboxOffering(result.state, "OFF-1", 1, true, "2026-11-19T00:01:00Z").changed, false);
  assert.equal(result.state.issuanceTasks.length, 1);
});

test("invalid wallet or disclosure leaves no snapshot, reservation or task", () => {
  const state = fixture();
  state.wallets[0].status = "待验证";
  const result = confirmAndLaunchSandboxOffering(state, "OFF-1", 1, true, "2026-11-19T00:00:00Z");
  assert.equal(result.changed, false);
  assert.equal(result.state, state);
  assert.equal(state.instruments[0].used, 0);
  assert.equal(state.offerings[0].confirmationSnapshot, undefined);
  assert.equal(state.issuanceTasks.length, 0);
});
