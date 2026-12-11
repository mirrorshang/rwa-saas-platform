import type { Allocation, Instrument, Offering } from "./data.ts";

export interface OfferingCapacityLine {
  id: string;
  name: string;
  status: string;
  start: string;
  end: string;
  confirmedAt?: string;
  version?: string;
  draft: boolean;
  proposedTokens: number;
  allocatedRights: number;
  reservedRights: number;
  occupiedRights: number;
  percent: number;
}

export interface InstrumentCapacityView {
  lines: OfferingCapacityLine[];
  allocatedRights: number;
  reservedRights: number;
  remainingRights: number;
  allocatedPercent: number;
  reservedPercent: number;
  warnings: string[];
}

/** Display projection only. The confirmed Instrument and Offering records remain the authority. */
export function instrumentCapacityView(instrument: Instrument, offerings: Offering[], allocations: Allocation[]): InstrumentCapacityView {
  const warnings: string[] = [];
  const cap = instrument.tokenCap;
  const total = instrument.totalRights;
  if (!Number.isSafeInteger(cap) || cap <= 0 || !Number.isFinite(total) || total <= 0)
    return { lines: [], allocatedRights: 0, reservedRights: 0, remainingRights: 0, allocatedPercent: 0, reservedPercent: 0, warnings: ["权益授权量或 Token 份数无效，容量须核对"] };
  const rights = (tokens: number) => Number((tokens * total / cap).toFixed(8));
  const percent = (value: number) => Number((value / total * 100).toFixed(4));
  let allocatedTokens = 0;
  let reservedTokens = 0;
  const lines = offerings.filter(item => item.instrumentId === instrument.id).map(item => {
    const allocated = allocations.filter(row => row.offeringId === item.id).reduce((sum, row) => sum + row.quantity, 0);
    if (!item.confirmed) {
      if (allocated) warnings.push(`${item.name} 为草稿，却已有配售记录，须核对`);
      return { id: item.id, name: item.name, status: item.status, start: item.start, end: item.end, draft: true, proposedTokens: item.tokens, allocatedRights: 0, reservedRights: 0, occupiedRights: 0, percent: 0 };
    }
    const original = item.confirmationSnapshot?.reservedTokens ?? item.tokens;
    const released = item.releasedCapacity || 0;
    const effective = original - released;
    if (!item.confirmationSnapshot) warnings.push(`${item.name} 缺少固定容量快照，须核对历史发行`);
    if (!Number.isSafeInteger(effective) || effective < 0 || allocated > effective) warnings.push(`${item.name} 的配售、释放与确认容量不一致`);
    const reserved = Math.max(0, effective - allocated);
    allocatedTokens += allocated;
    reservedTokens += reserved;
    const occupied = allocated + reserved;
    return { id: item.id, name: item.name, status: item.status, start: item.start, end: item.end, confirmedAt: item.confirmationSnapshot?.confirmedAt, version: item.instrumentVersion || item.confirmationSnapshot?.instrument.version, draft: false, proposedTokens: item.tokens, allocatedRights: rights(allocated), reservedRights: rights(reserved), occupiedRights: rights(occupied), percent: percent(rights(occupied)) };
  });
  const occupiedTokens = allocatedTokens + reservedTokens;
  if (occupiedTokens > cap || occupiedTokens !== instrument.used) warnings.push("逐期容量合计与权益当前占用量不一致，须核对后继续发行");
  return {
    lines,
    allocatedRights: rights(allocatedTokens),
    reservedRights: rights(reservedTokens),
    remainingRights: rights(Math.max(0, cap - occupiedTokens)),
    allocatedPercent: percent(rights(allocatedTokens)),
    reservedPercent: percent(rights(reservedTokens)),
    warnings,
  };
}
