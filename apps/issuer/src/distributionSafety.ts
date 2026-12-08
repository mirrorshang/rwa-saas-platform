import type { AppState, Distribution } from "./data.ts";
import { distributionHistoryError } from "./holderHistory.ts";
import { debtBatchError } from "./debtEntitlements.ts";

/** Money mutations and new Claim availability use the same source checks. */
export function distributionSafetyError(state: AppState, batch: Distribution): string | undefined {
  return distributionHistoryError(state, batch) || debtBatchError(state, batch);
}
