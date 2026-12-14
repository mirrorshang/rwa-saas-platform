import test from "node:test";
import assert from "node:assert/strict";
import { instrumentCapacityView } from "./instrumentCapacityView.ts";

const instrument = { id: "INS", totalRights: 1000, tokenCap: 100, used: 70 };
const offering = (id, tokens, confirmed = true) => ({ id, instrumentId: "INS", name: id, status: confirmed ? "认购中" : "草稿", start: "2026-12-01", end: "2027-01-01", tokens, confirmed,
  ...(confirmed ? { instrumentVersion: "v2", confirmationSnapshot: { reservedTokens: tokens, confirmedAt: "2026-11-30T08:00:00Z" } } : {}) });
const allocation = (offeringId, quantity) => ({ offeringId, quantity });

test("逐期容量以权益单位拆分已配售、有效预留与剩余，草稿不占用", () => {
  const view = instrumentCapacityView(instrument, [offering("第一期", 50), offering("第二期", 20), offering("第三期草稿", 10, false)], [allocation("第一期", 20), allocation("第二期", 5)]);
  assert.deepEqual([view.allocatedRights, view.reservedRights, view.remainingRights], [250, 450, 300]);
  assert.deepEqual(view.lines.map(row => [row.name, row.occupiedRights, row.percent]), [["第一期", 500, 50], ["第二期", 200, 20], ["第三期草稿", 0, 0]]);
  assert.equal(view.lines[2].draft, true);
  assert.deepEqual(view.warnings, []);
});

test("释放未售容量只减一次，错配或缺快照明确提示", () => {
  const released = { ...offering("第一期", 50), releasedCapacity: 10 };
  const view = instrumentCapacityView({ ...instrument, used: 40 }, [released], [allocation("第一期", 20)]);
  assert.deepEqual([view.allocatedRights, view.reservedRights, view.remainingRights], [200, 200, 600]);
  assert.deepEqual(view.warnings, []);
  const missing = instrumentCapacityView({ ...instrument, used: 50 }, [{ ...offering("旧发行", 50), confirmationSnapshot: undefined }], []);
  assert.ok(missing.warnings.some(message => message.includes("固定容量快照")));
  const mismatch = instrumentCapacityView({ ...instrument, used: 1 }, [offering("第一期", 50)], [allocation("第一期", 60)]);
  assert.ok(mismatch.warnings.some(message => message.includes("配售、释放与确认容量不一致")));
  assert.ok(mismatch.warnings.some(message => message.includes("逐期容量合计")));
});

test("收益参与权逐期容量使用合同百分比而非 Token 数作为展示单位", () => {
  const view = instrumentCapacityView({ ...instrument, totalRights: 50, tokenCap: 1000, used: 300 }, [offering("收益首期", 300)], [allocation("收益首期", 100)]);
  assert.deepEqual([view.allocatedRights, view.reservedRights, view.remainingRights], [5, 10, 35]);
  assert.equal(view.lines[0].percent, 30);
  assert.deepEqual(view.warnings, []);
});
