import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { acceptanceSandbox } from "../src/acceptanceSandbox.ts";
import { serializeIssuerState } from "../src/issuerModule01.ts";
import { tokenProductDemo } from "../src/tokenDemoData.ts";
import { tokenTransactions, tokenContractInventory } from "../src/tokenManagementQuery.ts";
import { chromium } from "file:///C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  output = process.env.TOKEN_EVIDENCE_DIR || path.join(root, ".candidate-cache", "token-r2-final");
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({
    headless: true,
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  }),
  context = await browser.newContext({
    viewport: { width: 1920, height: 919 },
    permissions: ["clipboard-read", "clipboard-write"],
  }),
  original = await context.newPage();
const userRaw = serializeIssuerState(acceptanceSandbox());
await context.addInitScript(
  ({ raw, origin }) => {
    if (
      location.origin === origin &&
      !localStorage.getItem("TOKEN-R2-ISOLATED-SEED")
    ) {
      localStorage.setItem("TOKEN-R2-ISOLATED-SEED", "yes");
      localStorage.setItem("rwa-issuer-state-v4", raw);
      localStorage.setItem("rwa-v11-demo-issuer-active", "token-r2-original");
      localStorage.setItem("rwa-v11-demo-business-date", "2026-12-12");
    }
  },
  { raw: userRaw, origin: process.env.ISSUER_TEST_ORIGIN || "http://127.0.0.1:5195" },
);
const cases = [],
  errors = [];
context.on("page", (p) => {
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
});
let page = original;
original.setDefaultTimeout(9000);
const run = async (id, fn) => {
  if (process.env.TOKEN_R2_CASES && !process.env.TOKEN_R2_CASES.split(",").includes(id)) return;
  try {
    await fn();
    cases.push({ id, status: "PASS" });
    console.log(id + " PASS");
  } catch (e) {
    cases.push({ id, status: "FAIL", error: String(e) });
    console.log(id + " FAIL " + e);
    await page
      .screenshot({ path: path.join(output, id + "-failure.png"), fullPage: true })
      .catch(() => {});
  }
};
const origin = process.env.ISSUER_TEST_ORIGIN || "http://127.0.0.1:5195",
  url = (p) => origin + p,
  go = (p) => page.goto(url(p)),
  click = (name) => page.getByRole("button", { name, exact: true }).click();
const s = tokenProductDemo(),
  groups = tokenContractInventory(s),
  three = groups.find((g) => g.offerings.some((o) => o.id === "SBO-RE-NEXT")),
  all = tokenTransactions(s),
  delivery = all.find((t) => t.sourceRefs.includes("TOK-3009")),
  dividend = all.find((t) => t.type === "股息支付"),
  refund = all.find((t) => t.type === "认购退款");
const list = "/token?tab=" + encodeURIComponent("合约管理"),
  txlist = "/token?tab=" + encodeURIComponent("交易记录"),
  contract = list + "&record=contract-detail&id=" + encodeURIComponent(three.id),
  detail = (t) => txlist + "&record=token-transaction-detail&id=" + encodeURIComponent(t.id);
const screenshot = async (name) => {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(60);
  await page.screenshot({ path: path.join(output, name + ".png"), fullPage: true });
};
let baseline;
await run("ENTRY-normal-popup-original-protected", async () => {
  await original.goto(url(list));
  await original.getByRole("link", { name: "体验完整演示" }).waitFor();
  await original.waitForTimeout(300);
  baseline = await original.evaluate(() =>
    JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())),
  );
  const popup = context.waitForEvent("page");
  await original.getByRole("link", { name: "体验完整演示" }).click();
  page = await popup;
  await page.getByText("Token 产品演示 · 完整正常场景", { exact: true }).waitFor();
  assert.equal(await page.locator("tbody tr").count(), 6);
  assert.equal(await page.getByRole("button", { name: "演示助手", exact: true }).count(), 0);
  assert.equal(
    await original.evaluate(() =>
      JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())),
    ),
    baseline,
  );
});
await run("CONTRACT-one-equity-three-rounds-two-peer-regions", async () => {
  await go(contract);
  assert.equal(await page.locator(".token-section-heading h2").count(), 2);
  assert.deepEqual(await page.locator(".token-section-heading h2").allTextContents(), [
    "Token 合约",
    "认购合约",
  ]);
  assert.equal(await page.locator(".token-subscription-table tbody tr").count(), 3);
  assert.equal(await page.locator(".token-detail h1").count(), 1);
  assert.equal(await page.getByRole("button", { name: "返回列表", exact: true }).count(), 1);
  assert.ok(!(await page.locator(".token-detail").innerText()).includes("共享分配合约"));
  const styles = await page
    .locator(".token-section-heading h2")
    .evaluateAll((ns) =>
      ns.map((n) => ({
        font: getComputedStyle(n).fontSize,
        weight: getComputedStyle(n).fontWeight,
      })),
    );
  assert.deepEqual(styles[0], styles[1]);
  assert.ok((await page.locator(".token-metrics").innerText()).includes("90 Token"));
});
await run("COPY-and-subscription-expanded", async () => {
  const button = page.getByRole("button", { name: "复制 " + three.contract.address, exact: true });
  await button.click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), three.contract.address);
  await page.locator(".token-subscription-more summary").first().click();
  assert.ok(
    (await page.locator(".token-subscription-more").first().innerText()).includes("部署时间"),
  );
  assert.equal(
    await page
      .locator('.token-detail a[href*="etherscan"],.token-detail a[href*="optimistic"]')
      .count(),
    0,
  );
});
await run("RELATED-token-mint-and-all-distribution", async () => {
  await go(contract);
  await click("查看 Token 交易 →");
  assert.ok((await page.locator("tbody").innerText()).includes("认购交付与企业到账"));
  await go(
    list +
      "&record=contract-detail&id=" +
      encodeURIComponent(groups.find((g) => g.offerings.some((o) => o.id === "SBO-EQ-OLD")).id),
  );
  await click("查看全部关联交易");
  assert.ok((await page.locator("tbody").innerText()).includes("股息支付"));
});
await run("ATOMIC-independent-results-primary-links", async () => {
  await go(detail(delivery));
  assert.equal(await page.locator(".token-result").count(), 2);
  const text = await page.locator(".token-detail").innerText();
  assert.ok(text.includes("200 Token") && text.includes("20,000 USDT"));
  assert.equal(await page.locator(".token-section").nth(2).getByRole("button").count(), 2);
  assert.equal(await page.locator(".token-technical").getAttribute("open"), null);
  assert.equal(await page.locator(".token-result").getByText("已确认", { exact: true }).count(), 2);
});
await run("CROSS-module-and-back-filter-history", async () => {
  await go(txlist + "&kind=" + encodeURIComponent("发行交付及资金释放") + "&page=2");
  await page.getByRole("button", { name: "查看详情", exact: true }).first().click();
  await click("认购订单");
  await page.waitForURL(/record=order-detail/);
  assert.ok((await page.locator(".subnav button.active").innerText()).includes("认购订单"));
  await page.goBack();
  await page.getByRole("button", { name: "返回列表", exact: true }).click();
  assert.ok(page.url().includes("kind="));
  await page.reload();
  assert.ok((await page.locator(".subnav button.active").innerText()).includes("交易记录"));
});
await run("CROSS-round-scope-100-30-and-full-130", async () => {
  await go(txlist + "&kind=" + encodeURIComponent("股息支付") + "&offering=SBO-EQ-OLD");
  assert.ok((await page.locator("tbody").innerText()).includes("100"));
  assert.ok(!(await page.locator("tbody").innerText()).includes("130"));
  await go(txlist + "&kind=" + encodeURIComponent("股息支付") + "&offering=SBO-EQ-NEW");
  assert.ok((await page.locator("tbody").innerText()).includes("30"));
  assert.equal(await page.locator("tbody tr").count(), 1);
  await click("查看详情");
  assert.ok((await page.locator(".token-metrics").innerText()).includes("130 USDT"));
  assert.equal(await page.locator(".token-result").count(), 3);
});
await run("FILTER-date-status-keyword-empty-pagination", async () => {
  await go(txlist);
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  assert.ok(page.url().includes("page=2"));
  await page.getByLabel("Token关键词").fill("NO-MATCH");
  await click("查询");
  assert.ok((await page.locator("main").innerText()).includes("暂无匹配数据"));
  await click("重置");
  await page.locator(".token-toolbar summary").click();
  await page.getByLabel("交易开始日期").fill("2026-12-06");
  await page.getByLabel("交易结束日期").fill("2026-12-06");
  await click("查询");
  assert.ok((await page.locator("tbody").innerText()).includes("2026-12-06"));
});
await run("LEGACY-refresh-invalid-no-default", async () => {
  await go("/token?tab=" + encodeURIComponent("Token 操作") + "&record=token-detail&id=TOK-3009");
  assert.ok((await page.locator(".token-detail h1").innerText()).includes("认购交付与企业到账"));
  await page.reload();
  assert.ok((await page.locator(".subnav button.active").innerText()).includes("交易记录"));
  await go("/token?record=token-detail&id=FOREIGN-TOKEN");
  assert.ok((await page.locator("main").innerText()).includes("无法加载此业务对象"));
});
await run("EXCEPTION-separated-failed-unknown-conflict", async () => {
  await go(list);
  await click("查看异常案例");
  await page.getByText("Token 产品演示 · 独立异常案例", { exact: true }).waitFor();
  await go(txlist + "&kind=" + encodeURIComponent("发行交付及资金释放"));
  assert.ok((await page.locator("tbody").innerText()).includes("冲突"));
  await go(txlist + "&status=" + encodeURIComponent("失败"));
  assert.ok((await page.locator("tbody").innerText()).includes("失败"));
  await go(txlist + "&scope=pending");
  assert.ok((await page.locator("main").innerText()).includes("未取得链上记录"));
  await click("返回正常场景");
  assert.ok((await page.locator("main").innerText()).includes("完整正常场景"));
});
await run("UI-1920-1440-1280-final-screenshots", async () => {
  for (const width of [1920, 1440, 1280]) {
    await page.setViewportSize({ width, height: 919 });
    for (const [name, route] of [
      ["contracts", list],
      ["contract-detail", contract],
      ["transactions", txlist],
      ["delivery", detail(delivery)],
      ["distribution", detail(dividend)],
      ["refund", detail(refund)],
    ]) {
      await go(route);
      await page.waitForTimeout(60);
      await screenshot(name + "-" + width);
      const layout = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        view: innerWidth,
      }));
      assert.ok(layout.doc <= layout.view + 1, name + " page overflow");
    }
    await go(contract);
    await page.locator(".token-subscription-more summary").first().click();
    await screenshot("subscription-expanded-" + width);
    await go(detail(delivery));
    await page.getByText("更多关联记录", { exact: true }).click();
    await page.getByText("更多交易与技术信息", { exact: true }).click();
    await screenshot("more-expanded-" + width);
  }
});
await run("SOURCE-unverified-not-counted-browser", async () => {
  await go(list + "&tokenDemo=exceptions");
  await go(txlist + "&kind=" + encodeURIComponent("发行交付及资金释放"));
  const tr = page.locator("tbody tr").filter({ hasText: "冲突" }).first();
  assert.ok((await tr.innerText()).includes("待核实"));
  await tr.getByRole("button", { name: "查看详情", exact: true }).click();
  assert.ok((await page.locator(".token-detail").innerText()).includes("冲突"));
  await screenshot("exception-1440");
});
await run("TOPBAR-exit-does-not-leave-original-account", async () => {
  await click("退出");
  await page.waitForURL("**/issuer");
  assert.ok(
    (await page.evaluate(() => localStorage.getItem("rwa-v11-demo-issuer-active"))) ===
      "token-r2-original",
  );
  await go(list + "&tokenDemo=normal");
  await page.getByText("Token 产品演示 · 完整正常场景", { exact: true }).waitFor();
});
await run("STORAGE-original-identical-and-exit", async () => {
  assert.equal(
    await original.evaluate(() =>
      JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort())),
    ),
    baseline,
  );
  await click("退出演示");
  await page.waitForURL("**/issuer");
  assert.equal(
    await page.evaluate(() => sessionStorage.getItem("rwa-token-product-demo-session")),
    null,
  );
  assert.ok(
    (await page.evaluate(() => localStorage.getItem("rwa-issuer-state-v4"))) ===
      JSON.parse(baseline)["rwa-issuer-state-v4"],
    "original user state changed after exit",
  );
});
await run("CONSOLE", async () => assert.deepEqual(errors, []));
await fs.writeFile(
  path.join(output, "results.json"),
  JSON.stringify(
    {
      at: new Date().toISOString(),
      cases,
      errors,
      scope:
        "fresh Chrome context, actual popup entry; normal/exception/exit; original fixture localStorage unchanged; no user profile accessed",
    },
    null,
    2,
  ),
);
await browser.close();
if (cases.some((c) => c.status === "FAIL")) process.exitCode = 1;
