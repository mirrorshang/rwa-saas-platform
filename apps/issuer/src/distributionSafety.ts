import type { AppState, Distribution } from "./data.ts";
import { distributionHistoryError } from "./holderHistory.ts";
import { debtBatchError } from "./debtEntitlements.ts";
import { equityDividendSafetyError } from "./equityDividend.ts";

/** Money mutations and new Claim availability use the same source checks. */
export function distributionSafetyError(state: AppState, batch: Distribution): string | undefined {
  if (batch.eventType === "股息分配") return equityDividendSafetyError(state, batch);
  return distributionHistoryError(state, batch) || debtBatchError(state, batch);
}
