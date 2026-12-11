import type { AppState, ReadinessReport } from "./data.ts";
import { confirmIssuerOffering } from "./issuerModule01.ts";
import { checkIssuanceReadiness, submitSandboxIssuance } from "./issuerModule02.ts";

export type LaunchResult = { state: AppState; changed: boolean; error?: string };

/** Read-only draft precheck. It never reserves rights or stores a confirmation snapshot. */
export function checkDraftOfferingConditions(state: AppState, id: string, now: string): ReadinessReport {
  const offering = state.offerings.find(row => row.id === id);
  if (!offering) return { offeringId: id, checkedAt: now, fingerprint: "", groups: [{ key: 4, title: "发行方案与认购规则", passed: false, reasons: ["发行方案不存在"], route: "assets" }] };
  const simulated = offering.confirmed ? { state, changed: true } : confirmIssuerOffering(state, id, offering.revision || 1, now);
  if (!simulated.changed) {
    const report = checkIssuanceReadiness(state, id, now);
    return { ...report, groups: report.groups.slice(0, 6).map(row => {
      const reasons = row.key === 4
        ? [...row.reasons.filter(reason => !/尚未确认|确认快照|固定版本/.test(reason)), simulated.error || "发行方案尚未满足确认条件"]
        : row.reasons.filter(reason => !/确认快照|固定快照|固定版本/.test(reason));
      return { ...row, reasons, passed: reasons.length === 0 };
    }) };
  }
  const report = checkIssuanceReadiness(simulated.state, id, now);
  return { ...report, groups: report.groups.slice(0, 6) };
}

/** One user action: fresh checks, immutable confirmation, one reservation and one idempotent task. */
export function confirmAndLaunchSandboxOffering(state: AppState, id: string, expectedRevision: number, declared: boolean, now: string): LaunchResult {
  if (!declared) return { state, changed: false, error: "请阅读并确认本期企业发行责任声明" };
  if (state.issuanceTasks.some(row => row.offeringId === id)) return { state, changed: false, error: "原发行任务已存在，请查询原任务结果" };
  if (state.publications.some(row => row.offeringId === id)) return { state, changed: false, error: "本期已发布，不得重复发起" };
  const confirmed = confirmIssuerOffering(state, id, expectedRevision, now);
  if (!confirmed.changed) return { state, changed: false, error: confirmed.error || "本期发行方案已确认，请查询原任务" };
  const report = checkIssuanceReadiness(confirmed.state, id, now);
  const failure = report.groups.find(row => !row.passed);
  if (failure) return { state, changed: false, error: `${failure.title}：${failure.reasons.join("；")}` };
  const checked = { ...confirmed.state, readinessReports: [...confirmed.state.readinessReports.filter(row => row.offeringId !== id), report] };
  const submitted = submitSandboxIssuance(checked, id, true, now);
  if (!submitted.changed) return { state, changed: false, error: submitted.error || "发行任务未被受理" };
  return submitted;
}
