import type { AppState, Offering } from "./data.ts";
import { receiptView, refundView } from './fundsView.ts';

export const offeringPhaseLabels = { Draft:'草稿', Confirmed:'已确认', Published:'已发布', Active:'认购中', Ended:'已结束', Settling:'结算中', Completed:'已完成' } as const;
export function effectiveOfferingPhase(o: Offering): keyof typeof offeringPhaseLabels {
  if (o.phase) return o.phase;
  if (o.closedAt || o.subscriptionStatus === '已结束' || o.status === '已结束') return 'Ended';
  if (o.subscriptionStatus === 'Sandbox 认购中') return 'Active';
  if (o.publicationStatus === 'Sandbox 已发布') return 'Published';
  return o.confirmed ? 'Confirmed' : 'Draft';
}
export const offeringIsPaused = (o: Offering) => effectiveOfferingPhase(o)==='Active' && !!o.pause && !o.pause.resolvedAt;
export const effectiveOfferingEnd = (o: Offering) => o.effectiveEnd || o.end;

/** The list label and filter must use the same effective subscription status. */
export function effectiveOfferingStatus(offering: Offering): string {
  return offeringPhaseLabels[effectiveOfferingPhase(offering)] + (offeringIsPaused(offering) ? ' · 已暂停' : '');
}

export function offeringCompletionIssues(state: AppState,id: string): string[] {
  const issues: string[]=[];
  for (const order of state.orders.filter(o=>o.offeringId===id)) {
    const payments=state.payments.filter(p=>p.orderId===order.id);
    if (order.status==='已取消' && !payments.some(p=>p.status==='Unknown' || p.fundsEvidence?.escrowFinal)) continue;
    if (order.status==='已取消' && payments.length>0 && payments.every(p=>p.fundsEvidence?.escrowFinal && refundView(p).refundedAmountMinor===p.fundsEvidence.escrowAmountMinor)) continue;
    if (payments.filter(p=>p.fundsEvidence?.escrowFinal).length>1) {issues.push(`${order.id}：存在多笔或重复托管记录，须先核对原事件`);continue;}
    const payment=payments.find(p=>receiptView(state,p).receivedAmountMinor>0);
    if (!payment) {issues.push(`${order.id}：付款、配售、登记或交付尚未完成`);continue;}
    const v=receiptView(state,payment), refundDue=v.evidence!.escrowAmountMinor-v.receivedAmountMinor;
    if (refundDue>0 && refundView(payment).refundedAmountMinor!==refundDue) issues.push(`${order.id}：未配售差额退款未最终确认`);
    if (payments.some(p=>p.status==='Unknown' || p.refundEvidence?.status==='unknown' || p.refundEvidence?.status==='submitted')) issues.push(`${order.id}：原交易仍待核实或处理中`);
  }
  return issues;
}

export function transitionOffering(state:AppState,id:string,action:'deadline'|'pause'|'resume'|'end'|'settle'|'complete'|'withdraw',input:{reason:string;actor:string;at:string;end?:string}):{state:AppState;error?:string} {
  const fail=(error:string)=>({state,error});
  const off=state.offerings.find(o=>o.id===id);
  if (!off || !input.reason.trim() || !input.actor.trim() || !Number.isFinite(Date.parse(input.at))) return fail('请填写操作原因、操作人及有效时间');
  const phase=effectiveOfferingPhase(off),day=new Date(Date.parse(input.at)+8*3600000).toISOString().slice(0,10);
  let next:Offering={...off},before:string=phase,after:string=phase;
  let release=0;
  if(action==='deadline') {
    if(!['Published','Active'].includes(phase) || off.withdrawnAt) return fail('仅已发布或认购中可调整截止时间');
    if(!input.end || !/^\d{4}-\d{2}-\d{2}$/.test(input.end) || !Number.isFinite(Date.parse(input.end)) || input.end<day || input.end<=off.start || input.end===effectiveOfferingEnd(off)) return fail('请填写不同且仍有效的认购截止日期');
    const maturity=off.confirmationSnapshot?.instrument.terms?.maturityDate;
    if(maturity && input.end>maturity) return fail('认购截止日期不得超过权益到期日');
    before=effectiveOfferingEnd(off);after=input.end;next.effectiveEnd=input.end;
  } else if(action==='pause') {
    if(phase!=='Active' || offeringIsPaused(off)) return fail('仅未暂停的认购中发行可以暂停');
    next.pause={source:'issuer',reason:input.reason,at:input.at};
  } else if(action==='resume') {
    if(off.pause?.source==='system') return fail('系统风险暂停须由原风险来源解除，企业不可自行恢复');
    if(phase!=='Active' || !offeringIsPaused(off) || day<off.start || day>effectiveOfferingEnd(off)) return fail('暂停状态或认购窗口不允许恢复');
    const asset=state.assets.find(a=>a.id===off.assetId), ins=state.instruments.find(i=>i.id===off.instrumentId), wallet=state.wallets.find(w=>w.id===off.walletId);
    if(state.kybStatus!=='已通过' || state.plan!=='Standard' || !state.planEnd || state.planEnd<day || asset?.status!=='Ready' || !ins || !['Ready','Active'].includes(ins.status) || asset.version!==off.assetVersion || ins.version!==off.instrumentVersion || wallet?.status!=='已验证' || wallet.address!==off.confirmationSnapshot?.walletAddress || wallet.network!=='OP Mainnet' || off.disclosureFiles?.some(f=>f.status!=='可引用')) return fail('企业、资产、权益、钱包或披露恢复条件未通过');
    next.pause={...off.pause!,resolvedAt:input.at};
  } else if(action==='end') {
    if(phase!=='Active') return fail('仅认购中可以结束认购');
    next={...next,phase:'Ended',closedAt:input.at,status:'已结束',subscriptionStatus:'已结束'};after='Ended';
  } else if(action==='settle') {
    if(phase!=='Ended' || off.withdrawnAt) return fail('仅未撤回的已结束发行可以进入结算');
    next.phase='Settling';after='Settling';
  } else if(action==='complete') {
    if(phase!=='Settling') return fail('仅结算中可以核对发行完成');
    const issues=offeringCompletionIssues(state,id);if(issues.length) return fail(issues.join('；'));
    const allocated=state.allocations.filter(a=>a.offeringId===id).reduce((n,a)=>n+a.quantity,0);
    release=Math.max(0,off.tokens-allocated-(off.releasedCapacity||0));
    if(!state.instruments.some(i=>i.id===off.instrumentId && i.used>=release)) return fail('授权容量账本不一致，不能完成');
    next={...next,phase:'Completed',releasedCapacity:(off.releasedCapacity||0)+release};after='Completed';
  } else {
    const task=state.issuanceTasks.find(t=>t.offeringId===id);
    if(!['Confirmed','Published'].includes(phase) || off.withdrawnAt || state.orders.some(o=>o.offeringId===id) || state.holders.some(h=>h.offeringId===id) || state.tokens.some(t=>t.offeringId===id) || state.allocations.some(a=>a.offeringId===id) || state.holderSnapshots.some(a=>a.offeringId===id) || state.distributions.some(a=>a.offeringId===id) || state.rentReports.some(a=>a.offeringId===id) || state.debtSchedules.some(a=>a.offeringId===id) || (task && ['已提交','执行中','Unknown'].includes(task.status)) || (phase==='Confirmed' && task && task.status!=='失败')) return fail('已有在途任务或下游业务记录，不满足安全撤回条件');
    release=off.tokens-(off.releasedCapacity||0);
    if(!state.instruments.some(i=>i.id===off.instrumentId && i.used>=release)) return fail('容量账本不一致');
    next={...next,withdrawnAt:input.at,closedAt:input.at,phase:'Ended',status:'已结束',subscriptionStatus:'已结束',releasedCapacity:off.tokens};after='Ended';
  }
  next.lifecycleHistory=[...(off.lifecycleHistory||[]),{action,before,after,reason:input.reason.trim(),actor:input.actor,at:input.at}];
  return {state:{...state,offerings:state.offerings.map(o=>o.id===id?next:o),instruments:release?state.instruments.map(i=>i.id===off.instrumentId?{...i,used:i.used-release}:i):state.instruments}};
}

export function offeringDeleteIssue(state: AppState, id: string): string | null {
  const offering = state.offerings.find(row => row.id === id);
  if (!offering) return "发行方案不存在";
  if (effectiveOfferingPhase(offering) !== 'Draft' || offering.status !== "草稿" || offering.confirmed || offering.confirmationSnapshot) return "已确认发行方案不可删除";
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
