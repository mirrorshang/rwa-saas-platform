/** USDT amounts in V1.1 have at most two decimal places. Convert before comparing. */
export function amountCents(value: string | number | undefined): number | null {
  const text = String(value ?? "").trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ""] = text.split(".");
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return cents > BigInt(Number.MAX_SAFE_INTEGER) ? null : Number(cents);
}

export function minimumSubscriptionIssue(price: string | number | undefined, minimum: string | number | undefined, tokens: string | number | undefined): string | null {
  const unit = amountCents(price), floor = amountCents(minimum);
  if (unit === null || unit <= 0 || floor === null || floor <= 0) return "每 Token 价格和最低认购额须为有效的正 USDT 金额，最多两位小数";
  const count = Number(tokens);
  if (!Number.isSafeInteger(count) || count <= 0) return "发行 Token 份数必须为正整数";
  if (floor % unit !== 0) return "最低认购额必须是每 Token 价格的整数倍";
  if (BigInt(floor) > BigInt(unit) * BigInt(count)) return "最低认购额不能超过本期募集目标";
  return null;
}

export function exactMinimumTokens(price: string | number | undefined, minimum: string | number | undefined): number | null {
  const unit = amountCents(price), floor = amountCents(minimum);
  return unit && floor && floor % unit === 0 ? floor / unit : null;
}
