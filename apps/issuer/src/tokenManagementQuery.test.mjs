import test from "node:test";
import assert from "node:assert/strict";
import { acceptanceSandbox } from "./acceptanceSandbox.ts";
import { appendFinalClosureScenarios } from "./finalClosureScenarios.ts";
import {
  tokenContractInventory,
  tokenTransactions,
  tokenEventTime,
} from "./tokenManagementQuery.ts";
test("明确同一兼容权益三期只显示一个Token合约；无身份不按名称合并，普通草稿排除", () => {
  const s = appendFinalClosureScenarios(acceptanceSandbox()),
    ids = ["FCO-PUBLISHED", "FCO-ACTIVE", "FCO-PAUSED"];
  s.tokenQueryEvidence = {
    environment: "Sandbox",
    issuerRegistration: s.company.registration,
    contracts: [
      {
        id: "TEST-TOKEN",
        kind: "token",
        instrumentId: "FCI-RE",
        compatibleVersions: [s.offerings.find((o) => o.id === ids[0]).instrumentVersion],
        offeringIds: ids,
        chainId: 10,
        address: "0x" + "1".repeat(40),
        sourceRef: "明确测试身份",
        status: "已部署",
      },
    ],
    observations: [],
  };
  const rows = tokenContractInventory(s),
    group = rows.find((r) => r.contract?.id === "TEST-TOKEN");
  assert.equal(group.offerings.length, 3);
  assert.ok(!rows.some((r) => r.offerings.some((o) => o.id === "SBO-EQ-DRAFT")));
  assert.equal(rows.filter((r) => r.instrument?.id === "SBI-SBA-EQ-1").length, 2);
});

test("原子交付按Hash一行，Mint/实际Transfer各Log；重复观察不重复金额，历史清偿不改变历史成功", () => {
  const s = acceptanceSandbox(),
    p = s.payments.find((p) => p.orderId === s.tokens.find((t) => t.id === "TOK-3009").orderId),
    hash = p.fundsEvidence.deliveryTxHash;
  const rows = tokenTransactions(s).filter((t) => t.hash === hash.toLowerCase());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "发行交付及资金释放");
  assert.equal(rows[0].usdtMinor, 20000e6);
  assert.equal(rows[0].tokenAmount, undefined); // 原生历史无独立Token身份/区块，不用资金证据补造。
  assert.equal(rows[0].events.length, 2);
  assert.equal(s.holders.find((h) => h.orderId === p.orderId).tokens, 0);
  s.payments.push({ ...structuredClone(p), id: "TOKEN-DUP" });
  const duplicate = tokenTransactions(s).find((t) => t.hash === hash.toLowerCase());
  assert.equal(duplicate.usdtMinor, 20000e6);
  assert.equal(duplicate.events.length, 2);
});
test("时间按UTC+8精确到原有秒；分钟、日期历史不补零，跨午夜转换准确", () => {
  assert.equal(tokenEventTime("2026-12-13T16:00:07Z"), "2026-12-14 00:00:07");
  assert.equal(tokenEventTime("2026-12-14 09:23"), "2026-12-14 09:23（仅分钟）");
  assert.equal(tokenEventTime("2026-12-14"), "2026-12-14（仅日期）");
  assert.equal(tokenEventTime(), "未记录");
});

import { tokenManagementFixture } from "./tokenManagementFixture.ts";
import { parseIssuerState, serializeIssuerState } from "./issuerModule01.ts";
import { emptyState } from "./data.ts";
test("隔离三类合约夹具通过原资料校验；本企业共享分配范围无外部记录，旧资金/清偿数不变", () => {
  const s = tokenManagementFixture();
  assert.equal(parseIssuerState(serializeIssuerState(s), "v4", emptyState).issue, undefined);
  const rows = tokenContractInventory(s),
    three = rows.find((r) => r.offerings.some((o) => o.id === "FCO-ACTIVE"));
  assert.equal(three.offerings.length, 3);
  const tx = tokenTransactions(s);
  assert.ok(tx.some((t) => t.type === "股息支付" && t.scope === "transaction"));
  assert.ok(tx.some((t) => t.type === "本金偿还" && t.scope === "transaction"));
  assert.ok(!JSON.stringify(tx).includes("FOREIGN"));
  const h = s.holders.find((h) => h.orderId === s.tokens.find((t) => t.id === "TOK-3009").orderId);
  assert.equal(h.tokens, 0);
});
test("失败、Unknown、缺Hash请求不计实际金额；普通钱包转账及内部登记不伪装交易", () => {
  const s = tokenManagementFixture(),
    p = s.payments.find((p) => p.fundsEvidence?.escrowFinal);
  p.status = "失败";
  const row = tokenTransactions(s).find(
    (t) => t.hash === p.fundsEvidence.escrowTxHash.toLowerCase(),
  );
  assert.equal(row.status, "失败");
  assert.equal(row.usdtMinor, undefined);
  assert.ok(tokenTransactions(s).some((t) => t.scope === "pending" && t.type === "合约部署"));
  assert.ok(!tokenTransactions(s).some((t) => t.type === "有效登记" || t.type === "企业普通转账"));
});

test("处置同一Log重复观察只计一次；同原子Mint的Token数量冲突不得显示成功合计", () => {
  const s = tokenManagementFixture(),
    t = s.tokens.find((t) => t.operation.includes("处置")),
    copy = { ...t, id: "TOKEN-OBSERVED-TWICE" };
  s.tokens.push(copy);
  const obs = s.tokenQueryEvidence.observations.find(
    (o) => o.source === "token" && o.sourceId === t.id,
  );
  s.tokenQueryEvidence.observations.push({ ...obs, sourceId: copy.id });
  const g = tokenContractInventory(s).find((g) => g.offerings.some((o) => o.id === t.offeringId));
  assert.equal(g.disposed, t.amount);
  const mint = s.tokens.find((t) => t.id === "TOK-3009");
  mint.amount += 1;
  const transaction = tokenTransactions(s).find((r) => r.sourceRefs.includes(mint.id));
  assert.ok(transaction.issues.some((i) => i.includes("冲突")));
  assert.equal(transaction.tokenAmount, undefined);
});

test("R2 未核验Token事件不得进入已确认成功数量，资金事件独立核验", () => {
  const s = tokenManagementFixture(),
    t = s.tokens.find((t) => t.id === "SBT-TRANSFER-1");
  s.holders.find((h) => h.id === t.sourceHolderId).effectiveAt = undefined;
  const row = tokenTransactions(s).find((r) => r.sourceRefs.includes(t.id));
  assert.equal(row.events[0].verified, false);
  assert.equal(row.tokenAmount, undefined);
  assert.notEqual(row.status, "已确认");
});

test("R2 同Hash跨期支付按筛选期次显示金额，一Hash一行且整笔授权详情保留", () => {
  const s = tokenManagementFixture(),
    b = s.distributions.find((b) => b.id === "DST-1003"),
    p = s.distributionPayments.find((p) => p.batchId === b.id);
  const obs = s.tokenQueryEvidence.observations.find(
    (o) => o.source === "distribution-payment" && o.sourceId === p.id,
  );
  for (const [i, line] of b.items.filter((l) => l.offeringId === "SBO-EQ-NEW").entries()) {
    const id = "CROSS-PAY-" + i;
    s.distributionPayments.push({ ...p, id, holderId: line.holderId, amount: line.amount });
    s.tokenQueryEvidence.observations.push({ ...obs, sourceId: id, logIndex: 4 + i });
  }
  const all = tokenTransactions(s).find((t) => t.hash === obs.txHash),
    old = tokenTransactions(s, ["SBO-EQ-OLD"]).find((t) => t.hash === obs.txHash),
    next = tokenTransactions(s, ["SBO-EQ-NEW"]).find((t) => t.hash === obs.txHash);
  assert.equal(all.usdtMinor, 130e6);
  assert.equal(old.usdtMinor, 100e6);
  assert.equal(next.usdtMinor, 30e6);
  assert.equal(old.events.length, 1);
  assert.equal(next.events.length, 2);
  assert.equal(all.events.length, 3);
  assert.equal(tokenTransactions(s, ["FOREIGN"]).length, 0);
});

import { tokenProductDemo } from "./tokenDemoData.ts";
test("R2 可访问演示复用原模型，三轮同权益90 Token，正常事件完整且各类支付可查", () => {
  const s = tokenProductDemo();
  assert.equal(parseIssuerState(serializeIssuerState(s), "v4", emptyState).issue, undefined);
  const g = tokenContractInventory(s).find((g) => g.offerings.some((o) => o.id === "SBO-RE-NEXT"));
  assert.equal(g.offerings.length, 3);
  assert.equal(g.minted, 90);
  assert.equal(g.current, 90);
  assert.equal(
    new Set(
      g.offerings.map(
        (o) =>
          s.tokenQueryEvidence.contracts.find(
            (c) => c.kind === "subscription" && c.offeringIds.includes(o.id),
          ).address,
      ),
    ).size,
    3,
  );
  const tx = tokenTransactions(s);
  assert.ok(tx.every((t) => t.issues.length === 0));
  assert.ok(tx.every((t) => t.events.every((e) => e.verified)));
  const dividend = tx.find((t) => t.type === "股息支付");
  assert.equal(new Set(dividend.events.map((e) => e.blockNumber)).size, 1);
  assert.equal(new Set(dividend.events.map((e) => e.at)).size, 1);
  for (const kind of [
    "股息支付",
    "债权利息支付",
    "本金偿还",
    "租金收益支付",
    "认购退款",
    "Token转让",
  ])
    assert.ok(tx.some((t) => t.type === kind));
  assert.equal(
    s.payments.find(
      (p) => p.orderId === s.orders.find((o) => o.requestKey === "TOKEN-DEMO-ORDER").id,
    ).fundsEvidence.transferAmountMinor,
    2200e6,
  );
  const x = tokenProductDemo("exceptions");
  assert.ok(tokenTransactions(x).some((t) => t.issues.some((i) => i.includes("冲突"))));
});

test("R2 Mint缺独立身份、接收地址或区块时不能计入已确认Token，USDT到账独立保留", () => {
  const s = tokenManagementFixture();
  s.tokenQueryEvidence.observations = s.tokenQueryEvidence.observations.filter(
    (o) => !(o.source === "token" && o.sourceId === "TOK-3009"),
  );
  const t = tokenTransactions(s).find((t) => t.sourceRefs.includes("TOK-3009"));
  assert.equal(t.events.find((e) => e.kind === "Token Mint").verified, false);
  assert.equal(t.tokenAmount, undefined);
  assert.equal(t.usdtMinor, 20000e6);
  assert.notEqual(t.status, "已确认");
  assert.equal(
    tokenContractInventory(s).find((g) => g.offerings.some((o) => o.id === "SBO-DEBT-B")).minted,
    undefined,
  );
});
