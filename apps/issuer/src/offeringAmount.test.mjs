import test from "node:test";
import assert from "node:assert/strict";
import { amountCents, exactMinimumTokens, minimumSubscriptionIssue } from "./offeringAmount.ts";

test("最低认购额严格对应整数 Token，合法小数以分计算", () => {
  assert.match(minimumSubscriptionIssue("100", "150", "5"), /整数倍/);
  assert.equal(minimumSubscriptionIssue("100", "200", "5"), null);
  assert.equal(exactMinimumTokens("100", "200"), 2);
  assert.equal(amountCents("0.01"), 1);
  assert.equal(minimumSubscriptionIssue("0.29", "0.87", "3"), null);
  assert.equal(exactMinimumTokens("0.29", "0.87"), 3);
  assert.match(minimumSubscriptionIssue("0.29", "0.88", "3"), /整数倍/);
});

test("无效金额、超额和空值不能绕过发行校验", () => {
  for (const value of ["", "0", "-1", "1.001", "Infinity", "1e3", "NaN"]) {
    assert.ok(minimumSubscriptionIssue("100", value, "5"));
    assert.ok(minimumSubscriptionIssue(value, "100", "5"));
  }
  assert.match(minimumSubscriptionIssue("100", "600", "5"), /超过/);
  assert.ok(minimumSubscriptionIssue("100", "100", ""));
  assert.ok(minimumSubscriptionIssue("100", "100", "1.5"));
});
