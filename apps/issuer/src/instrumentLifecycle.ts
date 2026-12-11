import type { AppState, Instrument } from "./data.ts";

export function instrumentDeleteIssue(state: AppState, instrumentId: string): string | null {
  const current = state.instruments.find(row => row.id === instrumentId);
  if (!current) return "权益结构不存在";
  if (!["Draft", "Preparing", "Ready"].includes(current.status)) return "当前权益状态不允许删除";
  if (state.projects.some(row => row.instrumentId === instrumentId)) return "已有发行项目引用，不能删除权益结构";
  if (state.offerings.some(row => row.instrumentId === instrumentId)) return "已有发行方案或历史记录，不能删除权益结构";
  return null;
}

export function deleteUnreferencedInstrument(state: AppState, instrumentId: string): { state: AppState; error?: string } {
  const error = instrumentDeleteIssue(state, instrumentId);
  if (error) return { state, error };
  return { state: {
    ...state,
    instruments: state.instruments.filter(row => row.id !== instrumentId),
    instrumentVersionHistory: (state.instrumentVersionHistory || []).filter(row => row.instrumentId !== instrumentId),
  } };
}

/** New versions retain the same ID and capacity ledger; confirmed Offerings keep their own frozen snapshot. */
export function saveInstrumentVersion(state: AppState, next: Instrument, expectedVersion?: string, createHistoricalVersion = false): { state: AppState; error?: string } {
  const current = state.instruments.find(row => row.id === next.id);
  if (expectedVersion === undefined) {
    if (current || state.instruments.some(row => row.assetId === next.assetId)) return { state, error: "该资产已有权益结构" };
    return { state: { ...state, instruments: [next, ...state.instruments] } };
  }
  if (!current || current.version !== expectedVersion) return { state, error: "权益版本已变化，请刷新后核对" };
  if (!["Draft", "Preparing", "Ready", "Active"].includes(current.status)) return { state, error: "当前权益状态不允许编辑" };
  const confirmed = state.offerings.some(row => row.instrumentId === next.id && row.confirmed);
  if (confirmed && !createHistoricalVersion) return { state, error: "当前权益版本已有确认发行引用，请从更多操作创建新版本" };
  if (current.status === "Active" && !createHistoricalVersion) return { state, error: "当前权益已发布，请创建新版本" };
  if (next.assetId !== current.assetId || next.id !== current.id) return { state, error: "权益所属资产不可变更" };
  const match = /^v(\d+)$/.exec(expectedVersion);
  if (!match || next.version !== `v${Number(match[1]) + 1}`) return { state, error: "权益新版本编号无效" };
  if (confirmed && (next.tokenCap !== current.tokenCap || next.used !== current.used || next.totalRights !== current.totalRights))
    return { state, error: "已发行权益的共享容量与授权总量不能改变或重置" };
  if (next.tokenCap < next.used) return { state, error: "新版本容量小于已占用额度" };
  const history = state.instrumentVersionHistory || [];
  if (history.some(row => row.instrumentId === current.id && row.version === expectedVersion)) return { state, error: "历史权益版本重复，请核对" };
  return { state: {
    ...state,
    instrumentVersionHistory: [...history, { instrumentId: current.id, version: expectedVersion, snapshot: structuredClone(current) }],
    instruments: state.instruments.map(row => row.id === current.id ? { ...next, status: current.status === "Draft" ? "Draft" as const : "Preparing" as const } : row),
  } };
}
