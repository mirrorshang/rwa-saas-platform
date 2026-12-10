import { jointTestEnabled } from './jointTestState.ts';

export const JOINT_TEST_EQUITY_CAPITAL = 'rwa-v11-joint-equity-capital';

/** Public aggregate only. Personal holdings still come from the scoped account order. */
export function currentEquityCapital(storage: Pick<Storage, 'getItem'>, hostname: string, offeringId: string, capability?: boolean): { issuedShares: number; registeredShares: number; externalShares: number; asOf: string } | null {
  if (!jointTestEnabled(storage, hostname, capability)) return null;
  let rows: unknown;
  try { rows = JSON.parse(storage.getItem(JOINT_TEST_EQUITY_CAPITAL) || '[]'); } catch { return null; }
  if (!Array.isArray(rows)) return null;
  const matches = rows.filter(row => row && typeof row === 'object' && row.offeringId === offeringId);
  if (matches.length !== 1) return null;
  const row = matches[0] as Record<string, unknown>;
  if (![row.issuedShares, row.registeredShares, row.externalShares].every(Number.isSafeInteger)
    || Number(row.issuedShares) <= 0 || Number(row.registeredShares) < 0
    || Number(row.externalShares) < 0 || Number(row.issuedShares) !== Number(row.registeredShares) + Number(row.externalShares)
    || typeof row.asOf !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.asOf)) return null;
  return { issuedShares: Number(row.issuedShares), registeredShares: Number(row.registeredShares), externalShares: Number(row.externalShares), asOf: row.asOf };
}
