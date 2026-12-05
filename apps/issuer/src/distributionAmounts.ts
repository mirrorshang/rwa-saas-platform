/** Six decimal U amounts and legal units; multiply only as integers. */
export function allocateByRights(amount: number, lines: { holderId: string; investorId: string; rights: number }[]) {
  const micros = Math.round(amount * 1e6);
  const units = lines.map(line => Math.round(line.rights * 1e6));
  if (!Number.isSafeInteger(micros) || micros <= 0 || !lines.length
    || new Set(lines.map(line => line.holderId)).size !== lines.length
    || units.some((value, i) => !Number.isSafeInteger(value) || value <= 0 || value / 1e6 !== lines[i].rights))
    throw Error("金额或快照权益无效");
  const denominator = units.reduce((sum, value) => sum + BigInt(value), 0n);
  const shares = units.map(value => Number(BigInt(micros) * BigInt(value) / denominator));
  const winner = lines.map((line, i) => ({ i, rights: line.rights, id: line.holderId }))
    .sort((a, b) => b.rights - a.rights || a.id.localeCompare(b.id))[0].i;
  shares[winner] += micros - shares.reduce((sum, value) => sum + value, 0);
  return lines.map((line, i) => ({ holderId: line.holderId, investorId: line.investorId,
    basis: line.rights, amount: shares[i] / 1e6, status: "待确认" }));
}
