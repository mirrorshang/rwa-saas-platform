import test from "node:test";
import assert from "node:assert/strict";
import { formatResidentialMoney, normalizedResidentialDetails, residentialMoney, residentialMoneyIssue } from "./assetMoney.ts";
import { publicAssetFacts } from "./v11PublishedDisclosure.ts";

test("required reference monthly net rent accepts an actual zero while unknown stays missing", () => {
  const asset = { moneySchemaVersion: 2, details: { netRentCurrency: "USDT" } };
  assert.match(residentialMoneyIssue(asset, "netRent", true), /参考月净租金/);
  assert.equal(residentialMoneyIssue({ ...asset, details: { ...asset.details, netRentAmount: "0" } }, "netRent", true), null);
  assert.equal(residentialMoneyIssue(asset, "monthlyRent", false), null);
  assert.ok(residentialMoneyIssue({ ...asset, details: { ...asset.details, netRentAmount: "-1" } }, "netRent", true));
});

test("historical residential amounts preserve explicit currencies without conversion or location inference", () => {
  const asset = { subtype: "住宅物业", location: "Dubai", moneySchemaVersion: 1, details: {
    agreedPriceAmount: "2000000", agreedPriceCurrency: "AED",
    appraisalAmount: "1900000", appraisalCurrency: "AED",
    monthlyRentAmount: "10000", monthlyRentCurrency: "AED",
    netRentAmount: "8500", netRentCurrency: "AED",
  }, publicFields: ["netRentAmount", "monthlyRentAmount"] };
  assert.deepEqual(residentialMoney(asset, "netRent"), { amount: 8500, currency: "AED" });
  assert.equal(formatResidentialMoney(asset, "netRent"), "AED 8,500");
  assert.deepEqual(["agreedPrice", "appraisal", "monthlyRent", "netRent"].map(kind => residentialMoneyIssue(asset, kind, kind !== "netRent")), [null, null, null, null]);
  assert.deepEqual(publicAssetFacts(asset).filter(x => x.key.endsWith("Amount")).map(x => x.value), ["AED 2000000", "AED 1900000", "AED 10000", "AED 8500"]);
});

test("V1.1 residential amounts accept USDT and reject foreign currency", () => {
  const asset = { moneySchemaVersion: 2, details: { agreedPriceAmount: "100000", agreedPriceCurrency: "USDT" } };
  assert.equal(residentialMoneyIssue(asset, "agreedPrice", true), null);
  assert.equal(formatResidentialMoney(asset, "agreedPrice"), "USDT 100,000");
  assert.match(residentialMoneyIssue({ ...asset, details: { ...asset.details, agreedPriceCurrency: "AED" } }, "agreedPrice", true), /USDT/);
});

test("zero and missing net rent differ; missing does not inherit contract rent", () => {
  const base = { moneySchemaVersion: 1, details: { monthlyRentAmount: "10000", monthlyRentCurrency: "USD" } };
  assert.equal(formatResidentialMoney(base, "netRent"), "未提供");
  assert.equal(residentialMoneyIssue(base, "netRent", false), null);
  const zero = { ...base, details: { ...base.details, netRentAmount: "0", netRentCurrency: "USD" } };
  assert.equal(formatResidentialMoney(zero, "netRent"), "USD 0");
  assert.equal(residentialMoneyIssue(zero, "netRent", false), null);
  assert.match(residentialMoneyIssue({ ...base, details: { ...base.details, netRentAmount: "8500" } }, "netRent", false), /币种/);
  assert.match(residentialMoneyIssue({ ...base, details: { ...base.details, netRentAmount: "8500", netRentCurrency: "INVALID" } }, "netRent", false), /币种/);
});

test("historical CNY fields retain their exact CNY meaning", () => {
  const details = { agreedPriceCny: "2000000", appraisalCny: "1900000", monthlyRentCny: "8000", netRentCny: "0" };
  assert.deepEqual(residentialMoney({ details }, "netRent"), { amount: 0, currency: "CNY" });
  assert.equal(formatResidentialMoney({ details }, "netRent"), "CNY 0");
  const next = normalizedResidentialDetails(details);
  assert.equal(next.netRentAmount, "0");
  assert.equal(next.netRentCurrency, "CNY");
  assert.equal(next.netRentCny, "0");
  assert.deepEqual(publicAssetFacts({ subtype: "住宅物业", details, publicFields: ["netRentCny"] }).map(x => x.value), ["1900000", "8000", "0"]);
  assert.deepEqual(publicAssetFacts({ subtype: "住宅物业", details: { ...details, netRentAmount: "8500", netRentCurrency: "AED" }, moneySchemaVersion: 1, publicFields: ["netRentCny"] }).filter(x => x.key === "netRentCny"), []);
});
