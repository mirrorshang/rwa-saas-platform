import type { Asset } from "./data.ts";
import { formatU } from "./data.ts";
import { formatResidentialMoney } from "./assetMoney.ts";

/** A list value is shown only when the matching template has an explicit source amount. */
export function assetValueDisplay(asset: Asset): string {
  if (asset.subtype === "住宅物业") return formatResidentialMoney(asset, "appraisal");
  const raw = asset.subtype === "单笔企业借款债权" ? asset.details?.outstanding : asset.details?.valuation;
  if (raw === undefined || raw === "" || !Number.isFinite(Number(raw)) || Number(raw) < 0) return "未提供";
  return formatU(Number(raw));
}

export function assetValueBasis(asset: Asset): string {
  if (asset.subtype === "单笔企业借款债权") return `未偿还本金 · 余额核对时点 ${asset.details?.outstandingCheckedAt || "未提供"}`;
  if (["住宅物业", "写字楼", "商业商铺", "工业园/仓储物流物业"].includes(asset.subtype))
    return `第三方评估价值 · 评估日 ${asset.details?.appraisalDate || asset.details?.valuationDate || "未提供"}`;
  if (asset.subtype === "非上市企业普通股权") return `企业股权估值 · 估值日 ${asset.details?.valuationDate || "未提供"}`;
  return "无已核资产价值";
}
