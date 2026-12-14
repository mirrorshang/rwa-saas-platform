import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tokenManagementFixture } from "../src/tokenManagementFixture.ts";
import { tokenContractInventory, tokenTransactions } from "../src/tokenManagementQuery.ts";
import { serializeIssuerState } from "../src/issuerModule01.ts";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  output = path.join(root, ".candidate-cache", process.env.TOKEN_EVIDENCE || "token-final");
await fs.mkdir(output, { recursive: true });
const { chromium } =
  await import("file:///C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs");
const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  }),
  context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  }),
  page = await context.newPage();
page.setDefaultTimeout(8000);
const state = tokenManagementFixture(),
  raw = serializeIssuerState(state);
await context.addInitScript(
  ({ raw }) => {
    if (
      location.origin === "http://127.0.0.1:5195" &&
      !localStorage.getItem("rwa-v11-demo-issuer-active")
    ) {
      localStorage.setItem("rwa-v11-demo-issuer-active", "token-isolated");
      localStorage.setItem("rwa-issuer-state-v4", raw);
      localStorage.setItem("rwa-v11-demo-business-date", "2026-12-12");
    }
  },
  { raw },
);
const errors = [],
  cases = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const url = (p) => "http://127.0.0.1:5195" + p,
  go = (p) => page.goto(url(p)),
  click = (name) => page.getByRole("button", { name, exact: true }).click(),
  body = () => page.locator("main").innerText();
const run = async (id, fn) => {
  if (process.env.TOKEN_CASES && !process.env.TOKEN_CASES.split(",").includes(id)) return;
  try {
    await fn();
    cases.push({ id, status: "PASS" });
    console.log(id + " PASS");
  } catch (e) {
    cases.push({ id, status: "FAIL", error: String(e) });
    console.log(id + " FAIL " + String(e));
    await page.screenshot({ path: path.join(output, id + "-failure.png"), fullPage: true });
  }
};
const groups = tokenContractInventory(state),
  shared = groups.find((g) => g.offerings.some((o) => o.id === "FCO-ACTIVE")),
  atomic = tokenTransactions(state).find((t) => t.sourceRefs.includes("TOK-3009"));
const contractUrl = (id) =>
  "/token?record=contract-detail&id=" +
  encodeURIComponent(id) +
  "&tab=" +
  encodeURIComponent("合约管理");
const transactionUrl = (id) =>
  "/token?record=token-transaction-detail&id=" +
  encodeURIComponent(id) +
  "&tab=" +
  encodeURIComponent("交易记录");
try {
  await go("/token");
  await page.getByRole("heading", { name: "合约管理", exact: true, level: 1 }).waitFor();
  await run("NAV-two-and-legacy", async () => {
    await click("Token 管理");
    assert.equal(await page.getByRole("button", { name: "Token 操作", exact: true }).count(), 0);
    assert.equal(
      await page.getByRole("button", { name: "链上记录与对账", exact: true }).count(),
      0,
    );
    await click("交易记录");
    assert.equal(await page.locator("thead th").count(), 8);
    for (const old of ["Token 操作", "链上记录与对账"]) {
      await go("/token?tab=" + encodeURIComponent(old));
      await page.getByRole("heading", { name: "交易记录", exact: true, level: 1 }).waitFor();
      assert.ok(decodeURIComponent(page.url()).includes("交易记录"));
    }
  });
  await run("CONTRACT-seven-scope-and-copy", async () => {
    await go("/token");
    assert.equal(await page.locator("thead th").count(), 7);
    await page.getByRole("textbox", { name: "Token关键词" }).fill(shared.contract.symbol);
    await click("查询");
    assert.equal(await page.locator("tbody tr").count(), 1);
    assert.ok((await page.locator("tbody tr").innerText()).includes("3 期"));
    await page
      .getByRole("button", { name: "复制 " + shared.contract.address, exact: true })
      .click();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      shared.contract.address,
    );
    assert.equal(await page.locator('a[href*="etherscan"]').count(), 0);
    await click("查看详情");
    await page.getByRole("heading", { name: "01 Token合约", exact: true }).waitFor();
    assert.equal(await page.locator(".token-source-table tbody tr").count(), 3);
    for (const title of ["02 认购合约", "03 投后分配合约"])
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
    assert.equal(await page.locator(".contract-grid").count(), 0);
    await page.reload();
    assert.equal(await page.locator(".token-source-table tbody tr").count(), 3);
    await click("返回来源");
    await page.getByRole("heading", { name: "合约管理", exact: true, level: 1 }).waitFor();
    assert.equal(
      await page.getByRole("textbox", { name: "Token关键词" }).inputValue(),
      shared.contract.symbol,
    );
  });
  await run("CONTRACT-related-transactions", async () => {
    await go(contractUrl(shared.id));
    await click("查看全部关联交易");
    await page.getByRole("heading", { name: "交易记录", exact: true, level: 1 }).waitFor();
    assert.equal(
      await page.getByRole("combobox", { name: "交易合约范围" }).inputValue(),
      shared.id,
    );
    for (const line of await page.locator("tbody tr").allInnerTexts())
      assert.ok(shared.offerings.some((o) => line.includes(o.id)));
  });
  await run("ATOMIC-one-transaction-two-events-history", async () => {
    await go("/token?tab=" + encodeURIComponent("交易记录") + "&search=" + atomic.hash);
    assert.equal(await page.locator("tbody tr").count(), 1);
    assert.ok((await page.locator("tbody tr").innerText()).includes("20,000"));
    await click("查看详情");
    await page.getByRole("heading", { name: "02 资产变动及业务结果", exact: true }).waitFor();
    assert.equal(await page.locator(".token-event h4").count(), 2);
    assert.ok((await body()).includes("Token Mint"));
    assert.ok((await body()).includes("企业USDT到账"));
    const history = page.locator("summary").filter({ hasText: "事件时历史与当前权益" });
    await history.click();
    assert.ok((await body()).includes("200"));
    assert.ok((await body()).includes("0 Token"));
    await page.locator("summary").filter({ hasText: "事件Log、区块、原意图及同步依据" }).click();
    assert.ok((await body()).includes("Log Index"));
    await page.reload();
    assert.ok(page.url().includes(encodeURIComponent(atomic.id)));
  });
  await run("CROSS-module-nav-and-back", async () => {
    await go(transactionUrl(atomic.id));
    const order = state.tokens.find((t) => t.id === "TOK-3009").orderId;
    await click("认购订单 " + order);
    assert.ok(
      (
        await page
          .locator(".app-shell")
          .innerText()
          .catch(() => body())
      ).includes("认购订单"),
    );
    await page.getByRole("heading", { name: new RegExp(order + " ·") }).waitFor();
    const active = await page
      .locator(".sidebar")
      .innerText()
      .catch(() => page.locator("body").innerText());
    assert.ok(active.includes("投资者与认购"));
    assert.ok(page.url().includes("/investors"));
    await page.goBack();
    await page.getByRole("heading", { name: "01 交易基本信息", exact: true }).waitFor();
    await page.reload();
    assert.ok(page.url().includes("/token"));
  });
  await run("FILTER-page-empty-and-seconds", async () => {
    await go("/token?tab=" + encodeURIComponent("交易记录"));
    assert.ok((await page.locator("tbody tr").count()) <= 12);
    await click("下一页");
    assert.ok(page.url().includes("page=2"));
    await page.reload();
    assert.ok((await page.locator(".token-pagination").innerText()).includes("2 /"));
    await click("重置");
    await page.getByRole("textbox", { name: "Token关键词" }).fill("NO-MATCH-TOKEN-073");
    await click("查询");
    await page.getByRole("heading", { name: "暂无匹配数据", exact: true }).waitFor();
    await click("重置");
    const times = await page.locator("tbody time").allInnerTexts();
    assert.ok(times.some((t) => /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(t)));
  });
  await run("PENDING-legacy-token-and-invalid", async () => {
    await go("/token?tab=" + encodeURIComponent("交易记录"));
    await click("待处理与业务记录");
    assert.ok((await body()).includes("不作为已发生链上交易"));
    assert.ok((await page.locator("tbody tr").count()) > 0);
    await go("/token?record=token-detail&id=TOK-3009");
    await page.getByRole("heading", { name: "01 交易基本信息", exact: true }).waitFor();
    assert.equal(
      await page
        .locator(".token-breadcrumb")
        .innerText()
        .then((s) => s.includes("交易记录")),
      true,
    );
    await go(contractUrl("CONTRACT:SBO-EQ-NEW"));
    await page.getByRole("heading", { name: "01 Token合约", exact: true }).waitFor();
    await go(transactionUrl("FOREIGN-PAYMENT"));
    await page.getByRole("heading", { name: "无法加载此交易", exact: true }).waitFor();
    await go("/token?record=token-detail&id=FOREIGN-TOKEN");
    await page.getByRole("heading", { name: "无法加载此业务对象", exact: true }).waitFor();
    await go(contractUrl("FOREIGN-CONTRACT"));
    await page.getByRole("heading", { name: "合约未找到", exact: true }).waitFor();
  });
  await run("DISTRIBUTION-shared-and-tenant", async () => {
    const p = state.distributionPayments.find((p) => p.status === "已支付"),
      tx = tokenTransactions(state).find((t) => t.sourceRefs.includes(p.id));
    await go(transactionUrl(tx.id));
    assert.ok((await body()).includes("支付方式"));
    assert.ok(!(await body()).includes("FOREIGN"));
    assert.ok((await body()).includes(p.batchId));
  });
  await run("FILTER-type-status-date", async () => {
    await go("/token?tab=" + encodeURIComponent("交易记录"));
    await page.getByRole("combobox", { name: "交易类型" }).selectOption("认购退款");
    await page.getByRole("combobox", { name: "交易状态" }).selectOption("失败");
    await page.locator("summary").filter({ hasText: "更多筛选" }).click();
    await page.getByRole("textbox", { name: "交易开始日期" }).fill("2026-12-11");
    await page.getByRole("textbox", { name: "交易结束日期" }).fill("2026-12-11");
    await click("查询");
    assert.ok((await page.locator("tbody tr").count()) > 0);
    for (const line of await page.locator("tbody tr").allInnerTexts()) {
      assert.ok(line.includes("认购退款"));
      assert.ok(line.includes("失败"));
      assert.ok(line.includes("2026-12-11"));
    }
    await click("重置");
  });
  await run("SOURCE-missing-identity-not-success", async () => {
    const original = await page.evaluate(() => localStorage.getItem("rwa-issuer-state-v4"));
    const legacy = structuredClone(state);
    delete legacy.tokenQueryEvidence;
    await page.evaluate(
      (raw) => localStorage.setItem("rwa-issuer-state-v4", raw),
      serializeIssuerState(legacy),
    );
    await go("/token?record=token-detail&id=TOK-3009");
    await page.getByRole("heading", { name: "01 交易基本信息", exact: true }).waitFor();
    assert.ok((await body()).includes("Token合约身份、接收钱包或Mint区块缺源"));
    assert.ok((await body()).includes("20,000 USDT"));
    await page.evaluate((raw) => localStorage.setItem("rwa-issuer-state-v4", raw), original);
    await go("/token");
  });
  await run("UI-1280-1440-screenshots", async () => {
    for (const width of [1280, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const [name, route] of [
        ["contracts", "/token"],
        ["transactions", "/token?tab=" + encodeURIComponent("交易记录")],
        ["contract-detail", contractUrl(shared.id)],
        ["transaction-detail", transactionUrl(atomic.id)],
      ]) {
        await go(route);
        await page.locator(".token-module").first().waitFor();
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
        await page.screenshot({
          path: path.join(output, name + "-" + width + ".png"),
          fullPage: true,
        });
      }
    }
  });
  await run("CONSOLE", async () => assert.deepEqual(errors, []));
} finally {
  await fs.writeFile(
    path.join(output, "results.json"),
    JSON.stringify(
      {
        at: new Date().toISOString(),
        cases,
        errors,
        isolated: true,
        source: "explicit test contract identities; original user Sandbox untouched",
      },
      null,
      2,
    ),
  );
  await browser.close();
  console.log(
    JSON.stringify({
      pass: cases.filter((c) => c.status === "PASS").length,
      fail: cases.filter((c) => c.status === "FAIL").length,
      output,
    }),
  );
}
if (cases.some((c) => c.status === "FAIL")) process.exitCode = 1;
