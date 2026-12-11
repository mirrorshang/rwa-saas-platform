import type { AppState, Asset } from "./data.ts";

/** A business reference prevents physical deletion, even when the current asset is still a draft. */
export function assetDeleteIssue(state: AppState, assetId: string): string | null {
  const asset = state.assets.find(row => row.id === assetId);
  if (!asset) return "资产不存在";
  if (!["Draft", "Preparing", "Ready"].includes(asset.status)) return "当前资产状态不允许删除";
  if (state.instruments.some(row => row.assetId === assetId)) return "已有权益结构引用，不能删除资产";
  if (state.projects.some(row => row.assetId === assetId)) return "已有发行项目引用，不能删除资产";
  if (state.offerings.some(row => row.assetId === assetId)) return "已有发行方案或历史记录，不能删除资产";
  return null;
}

export function deleteUnreferencedAsset(state: AppState, assetId: string): { state: AppState; error?: string } {
  const error = assetDeleteIssue(state, assetId);
  if (error) return { state, error };
  return { state: {
    ...state,
    assets: state.assets.filter(row => row.id !== assetId),
    assetVersionHistory: (state.assetVersionHistory || []).filter(row => row.assetId !== assetId),
  } };
}

/** Preserve the old version before replacing the editable head. Confirmed Offering snapshots stay separate. */
export function saveAssetVersion(state: AppState, next: Asset, expectedVersion?: number): { state: AppState; error?: string } {
  const current = state.assets.find(row => row.id === next.id);
  if (expectedVersion === undefined) {
    if (current) return { state, error: "资产已存在，请刷新后核对" };
    return { state: { ...state, assets: [next, ...state.assets] } };
  }
  if (!current || (current.version || 1) !== expectedVersion) return { state, error: "资产版本已变化，请刷新后核对" };
  if (!["Draft", "Preparing", "Ready"].includes(current.status)) return { state, error: "当前资产状态不允许编辑" };
  const version = expectedVersion + 1;
  if (next.version !== version) return { state, error: "资产新版本编号无效" };
  const prepared: Asset = { ...next, status: current.status === "Draft" ? "Draft" : "Preparing" };
  const history = state.assetVersionHistory || [];
  if (history.some(row => row.assetId === current.id && row.version === expectedVersion)) return { state, error: "历史资产版本重复，请核对" };
  return { state: {
    ...state,
    assetVersionHistory: [...history, { assetId: current.id, version: expectedVersion, snapshot: structuredClone(current) }],
    assets: state.assets.map(row => row.id === current.id ? prepared : row),
    instruments: state.instruments.map(row => row.assetId === current.id && row.status === "Ready"
      ? { ...row, status: "Preparing" as const, missing: [...new Set([...(row.missing || []), "上游 Asset 新版本须重新检查"])] }
      : row),
  } };
}
