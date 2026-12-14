import test from "node:test";
import assert from "node:assert/strict";
import { assetValueBasis, assetValueDisplay } from "./assetValue.ts";

test("住宅列表取第三方评估，历史原币不伪装为 USDT", () => {
  const asset = { subtype: "住宅物业", details: { agreedPriceAmount: "100000", agreedPriceCurrency: "USDT", appraisalAmount: "95000", appraisalCurrency: "USDT", appraisalDate: "2026-11-28" } };
  assert.equal(assetValueDisplay(asset), "USDT 95,000");
  assert.match(assetValueBasis(asset), /第三方评估价值.*2026-11-28/);
  assert.equal(assetValueDisplay({ ...asset, details: { appraisalAmount: "1900000", appraisalCurrency: "CNY" } }), "CNY 1,900,000");
});

test("债权未偿本金为零时仍如实显示，不回退合同本金", () => {
  const asset = { subtype: "单笔企业借款债权", value: 400000, details: { principal: "400000", outstanding: "0", outstandingCheckedAt: "2026-12-01" } };
  assert.equal(assetValueDisplay(asset), "0 USDT");
  assert.match(assetValueBasis(asset), /未偿还本金.*2026-12-01/);
  assert.equal(assetValueDisplay({ ...asset, details: { principal: "400000" } }), "未提供");
});

test("其他模板无估值依据时留空，不推断资产价值", () => {
  assert.equal(assetValueDisplay({ subtype: "非上市企业普通股权", value: 1000000, details: {} }), "未提供");
  assert.equal(assetValueDisplay({ subtype: "非上市企业普通股权", details: { valuation: "500000", valuationDate: "2026-12-01" } }), "500,000 USDT");
});
