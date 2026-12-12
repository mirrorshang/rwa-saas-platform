import type { AppState, ReadinessReport } from "./data.ts";
import { confirmIssuerOffering } from "./issuerModule01.ts";
import { checkIssuanceReadiness, submitSandboxIssuance } from "./issuerModule02.ts";

export type LaunchResult = { state: AppState; changed: boolean; error?: string };

export function conditionResultLabel(result: 'PASS'|'PENDING'|'BLOCKED'|'UNKNOWN') {
  return {PASS:'已通过',PENDING:'待补充',BLOCKED:'暂不可发行',UNKNOWN:'结果待核实'}[result];
}
function conditionResults(state:AppState,id:string,report:ReadinessReport):ReadinessReport {
  const off=state.offerings.find(o=>o.id===id),asset=state.assets.find(a=>a.id===off?.assetId),ins=state.instruments.find(i=>i.id===off?.instrumentId),wallet=state.wallets.find(w=>w.id===off?.walletId);
  const day=new Date(Date.parse(report.checkedAt)+8*3600000).toISOString().slice(0,10);
  return {...report,groups:report.groups.map(g=>{
    const unknown=g.key===1?String(state.kybStatus)==='Unknown':g.key===2?asset?.files?.some(f=>/Unknown|未知|待核实/.test(f.status)):g.key===3?ins?.files?.some(f=>/Unknown|未知|待核实/.test(f.status)):g.key===5?/Unknown|未知|待核实/.test(wallet?.status||''):g.key===6?off?.disclosureFiles?.some(f=>/Unknown|未知|待核实/.test(f.status)):false;
    const blocked=g.key===1?!!state.planEnd && state.planEnd<day:g.key===2?['Restricted','Archived'].includes(asset?.status||''):g.key===3?['Suspended','Terminating','Terminated'].includes(ins?.status||'') || !!ins && !!off && off.tokens>ins.tokenCap-ins.used && !off.confirmed:g.key===4?!!off && (off.tokens<=0 || off.price<=0 || off.end<day):g.key===5?!!wallet && wallet.network!=='OP Mainnet':false;
    const result=unknown?'UNKNOWN':blocked?'BLOCKED':g.passed?'PASS':g.reasons.some(r=>/版本.*变化|超额|超过|不一致|无效|精确|整数倍/.test(r))?'BLOCKED':'PENDING';
    return {...g,result,passed:result==='PASS'};
  })};
}

/** Read-only draft precheck. It never reserves rights or stores a confirmation snapshot. */
export function checkDraftOfferingConditions(state: AppState, id: string, now: string): ReadinessReport {
  const offering = state.offerings.find(row => row.id === id);
  if (!offering) return { offeringId: id, checkedAt: now, fingerprint: "", groups: [{ key: 4, title: "发行方案与认购规则", passed: false, reasons: ["发行方案不存在"], route: "assets" }] };
  const simulated = offering.confirmed ? { state, changed: true } : confirmIssuerOffering(state, id, offering.revision || 1, now);
  if (!simulated.changed) {
    const report = checkIssuanceReadiness(state, id, now);
    return conditionResults(state,id,{ ...report, groups: report.groups.slice(0, 6).map(row => {
      const reasons = row.key === 4
        ? [...row.reasons.filter(reason => !/尚未确认|确认快照|固定版本/.test(reason)), simulated.error || "发行方案尚未满足确认条件"]
        : row.reasons.filter(reason => !/确认快照|固定快照|固定版本/.test(reason));
      const clean=[...new Set(reasons.filter(r=>!(!offering.confirmed && /容量预留不一致|Project 关联或版本不一致/.test(r))))];
      return { ...row, reasons:clean, passed: clean.length === 0 };
    }) });
  }
  const report = checkIssuanceReadiness(simulated.state, id, now);
  return conditionResults(state,id,{ ...report, groups: report.groups.slice(0, 6) });
}

/** One user action: fresh checks, immutable confirmation, one reservation and one idempotent task. */
export function confirmAndLaunchSandboxOffering(state: AppState, id: string, expectedRevision: number, declared: boolean, now: string): LaunchResult {
  if (!declared) return { state, changed: false, error: "请阅读并确认本期企业发行责任声明" };
  if (state.issuanceTasks.some(row => row.offeringId === id)) return { state, changed: false, error: "原发行任务已存在，请查询原任务结果" };
  if (state.publications.some(row => row.offeringId === id)) return { state, changed: false, error: "本期已发布，不得重复发起" };
  const precheck=checkDraftOfferingConditions(state,id,now);
  const issue=precheck.groups.find(g=>g.result!=='PASS');
  if(issue) return {state,changed:false,error:`${conditionResultLabel(issue.result!)}：${issue.reasons.join('；')}`};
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
