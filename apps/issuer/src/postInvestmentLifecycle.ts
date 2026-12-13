import type { AppState } from './data.ts';
import { fixedInstrument } from './postInvestmentPresentation.ts';
import { isPublished } from './projectCentered.ts';
import { holderRightsHistory } from './holderHistory.ts';

export function debtPrincipalView(state:AppState,offeringId:string) {
  const ins=fixedInstrument(state,offeringId),scope='本期平台有效登记；不代表底层借款合同全部偿清';
  const unknown=(issue:string)=>({authorized:ins?.totalRights,registered:undefined as number|undefined,paid:undefined as number|undefined,outstanding:undefined as number|undefined,issue,scope});
  if(ins?.type!=='债权')return unknown('缺少固定债权权益版本');
  const holders=state.holders.filter(h=>h.offeringId===offeringId);
  if(state.orders.some(o=>o.offeringId===offeringId&&(['已完成','待交付'].includes(o.status)||o.delivery==='模拟最终交付')&&holders.filter(h=>h.orderId===o.id).length!==1))return unknown('已登记/交付订单缺少唯一原登记，实际本金待核实');
  const original=holders.filter(h=>!h.registrationEventId),seen=new Set<string>();let registered=0;
  for(const h of original){
    const a=state.allocations.find(a=>a.id===h.allocationId&&a.offeringId===offeringId&&a.orderId===h.orderId&&a.investorId===h.investorId&&a.status==='已配售');
    if(!a||!h.effectiveAt||seen.has(a.id)||a.rights!==a.quantity*ins.totalRights/ins.tokenCap||!Number.isFinite(a.rights)||a.rights<=0)return unknown('实际登记本金来源缺失或冲突');
    seen.add(a.id);registered+=a.rights;
  }
  if(holders.some(h=>!['登记有效','模拟已清偿'].includes(h.registration)))return unknown('登记状态待核实');
  if(holders.some(h=>h.registrationEventId&&holderRightsHistory(state,h).reason))return unknown('转让登记来源不一致');
  const keys=new Map<string,string>();let paid=0;
  for(const p of state.distributionPayments){
    const b=state.distributions.find(b=>b.id===p.batchId&&b.offeringId===offeringId&&b.eventType==='债权本金');
    if(!b||p.status!=='已支付')continue;
    const line=b.items?.find(l=>l.holderId===p.holderId),snap=state.holderSnapshots.find(s=>s.id===b.holderSnapshotId&&s.offeringId===offeringId&&s.instrumentVersion===ins.version);
    if(!line||!snap||line.amount!==p.amount||p.amount<=0||!['已确认','支付完成'].includes(b.status)||!snap.lines.some(l=>l.holderId===line.holderId&&l.rights===line.basis))return unknown('本金付款与固定快照金额不一致');
    const key=`${p.batchId}:${p.holderId}`,signature=JSON.stringify([p.intentId,p.amount,p.at]);
    if(keys.has(key)){if(keys.get(key)!==signature)return unknown('同一本金存在冲突付款');continue;}
    keys.set(key,signature);paid+=p.amount;
  }
  if(!Number.isFinite(registered)||registered>ins.totalRights||paid>registered)return unknown('登记或偿还超出实际本金，须核查');
  return {authorized:Number(ins.terms?.principal||ins.totalRights),registered,paid,outstanding:registered-paid,issue:undefined,scope};
}
export function lifecycleView(state:AppState,offeringId:string) {
  const offering=state.offerings.find(o=>o.id===offeringId),ins=fixedInstrument(state,offeringId);
  if(!offering||!ins)return undefined;
  const holders=state.holders.filter(h=>h.offeringId===offeringId),batches=state.distributions.filter(b=>b.offeringId===offeringId||b.equityDividend&&b.items?.some(l=>l.offeringId===offeringId));
  if(!isPublished(state,offering)&&!holders.some(h=>['登记有效','模拟已清偿'].includes(h.registration))&&!batches.length&&!state.debtSchedules.some(s=>s.offeringId===offeringId))return undefined;
  const debt=ins.type==='债权'?debtPrincipalView(state,offeringId):undefined;
  const exception=batches.some(b=>b.blockedReason||['Unknown','失败'].includes(b.paymentStatus||''))||!!debt?.issue;
  const complete=ins.type==='债权'&&debt?.outstanding===0&&state.debtCompletions.some(c=>c.offeringId===offeringId)&&batches.every(b=>['支付完成','已作废'].includes(b.status));
  const obligations=holders.some(h=>['登记有效','模拟已清偿'].includes(h.registration))||batches.length>0||state.debtSchedules.some(s=>s.offeringId===offeringId);
  const status=!obligations?'尚未产生履约义务':exception?'待处理异常':complete?'存续完成':ins.type==='债权'&&String(ins.terms?.maturityDate||'')<=state.sandboxClock?'待清偿或终止':'存续中';
  const events=[...state.rentReports.filter(r=>r.offeringId===offeringId).map(r=>({at:r.confirmedAt||r.createdAt,text:`租金上报 ${r.id} · ${r.status}`})),...batches.map(b=>({at:b.paidAt||b.confirmedAt||b.createdAt||b.recordDate,text:`${b.eventType} ${b.id} · ${b.status}`})),...state.tokens.filter(t=>t.offeringId===offeringId).map(t=>({at:t.time,text:`${t.operation} ${t.id} · ${t.status}`}))].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.text.localeCompare(b.text));
  const next=!obligations?'查看认购情况及发布后操作':exception?'核对异常来源和原请求':complete?'暂无待办（本期平台已完成）':ins.type==='债权'?'核对利息计划、冻结快照及本息未结清事项':ins.type==='股权'?'按已有公司决议处理；无决议时暂无待办':'按合同周期上报物业净收益并核对分配';
  return {offering,ins,holders,batches,debt,status,next,latest:events[0]};
}
