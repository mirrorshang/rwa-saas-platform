import type { Asset } from "./data.ts";

// Historical values remain readable; new V1.1 records use USDT only.
export const assetCurrencies = ["USDT", "AED", "CNY", "USD", "EUR", "GBP", "HKD", "SGD"] as const;
export type AssetCurrency = typeof assetCurrencies[number];
export const isAssetCurrency = (value: unknown): value is AssetCurrency =>
  typeof value === "string" && assetCurrencies.includes(value as AssetCurrency);

export const residentialMoneyFields = {
  agreedPrice: { amount: "agreedPriceAmount", currency: "agreedPriceCurrency", legacy: "agreedPriceCny", label: "资产约定价格" },
  appraisal: { amount: "appraisalAmount", currency: "appraisalCurrency", legacy: "appraisalCny", label: "第三方评估金额" },
  monthlyRent: { amount: "monthlyRentAmount", currency: "monthlyRentCurrency", legacy: "monthlyRentCny", label: "合同月租金" },
  netRent: { amount: "netRentAmount", currency: "netRentCurrency", legacy: "netRentCny", label: "参考月净租金" },
} as const;
export type ResidentialMoneyKind = keyof typeof residentialMoneyFields;

/** Legacy CNY values remain CNY; no conversion or location-based currency inference occurs. */
export function residentialMoney(asset: Pick<Asset, "details">, kind: ResidentialMoneyKind) {
  const details = asset.details || {};
  const field = residentialMoneyFields[kind];
  const current = details[field.amount];
  const legacy = details[field.legacy];
  const amount = current !== undefined && current !== "" ? current : legacy;
  const currency = current !== undefined && current !== "" ? details[field.currency] : legacy !== undefined ? "CNY" : undefined;
  if (amount === undefined || amount === null || String(amount).trim() === "" || !isAssetCurrency(currency) || !Number.isFinite(Number(amount)) || Number(amount) < 0) return null;
  return { amount: Number(amount), currency };
}

export function residentialMoneyIssue(asset: Pick<Asset, "details" | "moneySchemaVersion">, kind: ResidentialMoneyKind, required: boolean): string | null {
  const details = asset.details || {};
  const field = residentialMoneyFields[kind];
  const amount = details[field.amount];
  const currency = details[field.currency];
  if (asset.moneySchemaVersion === 2 && (amount !== undefined && amount !== "" || required) && currency !== "USDT")
    return `${field.label}仅支持 USDT`;
  if (asset.moneySchemaVersion === 1 && (amount === undefined || amount === "" || !isAssetCurrency(currency))) return required ? `${field.label}须填写金额及币种` : amount !== undefined && amount !== "" || currency ? `${field.label}金额与币种须同时填写` : null;
  const money = residentialMoney(asset, kind);
  if (!money) return required ? `${field.label}须填写有效金额及币种` : amount !== undefined && amount !== "" || details[field.legacy] !== undefined ? `${field.label}金额无效` : null;
  if (required && kind !== "netRent" && money.amount <= 0) return `${field.label}必须大于 0`;
  return null;
}

export function formatResidentialMoney(asset: Pick<Asset, "details">, kind: ResidentialMoneyKind): string {
  const value = residentialMoney(asset, kind);
  return value ? `${value.currency} ${value.amount.toLocaleString("en-US")}` : "未提供";
}

export function normalizedResidentialDetails(details: Record<string, string>): Record<string, string> {
  const next = { ...details };
  for (const field of Object.values(residentialMoneyFields)) {
    if (next[field.amount] === undefined && next[field.legacy] !== undefined) {
      next[field.amount] = next[field.legacy];
      next[field.currency] = "CNY";
    }
  }
  return next;
}
