import type { AppState, Offering } from "./data.ts";

/** The list label and filter must use the same effective subscription status. */
export function effectiveOfferingStatus(offering: Offering): string {
  return (offering.subscriptionStatus || offering.status).replace(/^Sandbox /, "");
}

export function offeringDeleteIssue(state: AppState, id: string): string | null {
  const offering = state.offerings.find(row => row.id === id);
  if (!offering) return "发行方案不存在";
  if (offering.status !== "草稿" || offering.confirmed || offering.confirmationSnapshot) return "已确认发行方案不可删除";
  if (state.issuanceTasks.some(row => row.offeringId === id) || state.publications.some(row => row.offeringId === id)) return "已有发行任务或发布记录，不能删除";
  if (state.orders.some(row => row.offeringId === id)) return "已有认购订单，不能删除";
  if (state.holders.some(row => row.offeringId === id) || state.tokens.some(row => row.offeringId === id) || state.distributions.some(row => row.offeringId === id)) return "已有持有人、Token 或分配记录，不能删除";
  if (state.allocations.some(row => row.offeringId === id) || state.holderSnapshots.some(row => row.offeringId === id) || state.rentReports.some(row => row.offeringId === id) || state.debtSchedules.some(row => row.offeringId === id)) return "已有业务历史记录，不能删除";
  return null;
}

export function deleteUnreferencedOffering(state: AppState, id: string): { state: AppState; error?: string } {
  const error = offeringDeleteIssue(state, id);
  if (error) return { state, error };
  return { state: { ...state, offerings: state.offerings.filter(row => row.id !== id), readinessReports: state.readinessReports.filter(row => row.offeringId !== id) } };
}
