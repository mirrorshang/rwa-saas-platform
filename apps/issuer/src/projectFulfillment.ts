import type {AppState,Distribution} from './data.ts';
import {contractPlan,type ContractRow} from './fulfillmentTerms.ts';
import {createDebtSchedule} from './issuerModule05.ts';
import {reconstructHolders} from './holderHistory.ts';
import {batchOperationView} from './distributionOperations.ts';
import {debtPrincipalView} from './postInvestmentLifecycle.ts';
import {isPublished} from './projectCentered.ts';
export type FulfillmentTask={key:string;offeringId:string;offeringIds:string[];kind:ContractRow['kind']|'dividend'|'verify';title:string;from:string;to:string;recordDate:string;dueDate:string;status:string;amount?:number;batchId?:string;reportId?:string;eventId?:string;issue?:string;overdue:boolean;needsAction:boolean;future:boolean;complete:boolean;action:string};
export function prepareFulfillment(state:AppState):AppState{
 let next=state;
 for(const o of state.offerings){if(isPublished(state,o)&&o.confirmationSnapshot?.instrument.type==='债权'&&!next.debtSchedules.some(s=>s.offeringId===o.id)){const r=createDebtSchedule(next,o.id,(state.sandboxClock||'2026-12-14')+'T00:00:00+08:00');if(r.changed)next=r.state;}}
 return next;
}
function eligibility(state:AppState,id:string,date:string):{rights?:number;issue?:string}{
 if(!state.holders.some(h=>h.offeringId===id&&!!h.effectiveAt&&h.effectiveAt.slice(0,10)<=date)&&!state.orders.some(o=>o.offeringId===id&&o.created<=date&&["已完成","待交付"].includes(o.status)))return {rights:0};
 try{const s=state.holderSnapshots.find(s=>s.offeringId===id&&s.recordDate===date),lines=s?.lines||reconstructHolders(state,id,date).lines;return {rights:lines.reduce((n,l)=>n+l.rights,0)};}catch(e){return {issue:String(e).replace(/^Error: /,'')};}
}
export function fulfillmentTasks(state:AppState):FulfillmentTask[]{
 const tasks:FulfillmentTask[]=[],seen=new Set<string>(),clock=state.sandboxClock;
 const attach=(t:FulfillmentTask,b:Distribution)=>{
  const v=batchOperationView(state,b);t.batchId=b.id;t.amount=b.gross;t.status=v.status;t.complete=!v.needsAction;t.needsAction=v.needsAction;t.issue=v.issue||undefined;t.action=v.action;t.future=false;
  if(t.kind==='principal'&&v.status==='已完成'&&!state.debtCompletions.some(c=>c.offeringId===t.offeringId)){t.complete=false;t.needsAction=true;t.status='待核对清偿';t.action='继续清偿流程';}
  if(t.kind==='principal'&&state.debtCompletions.some(c=>c.offeringId===t.offeringId)){t.complete=true;t.needsAction=false;t.status='已完成';t.issue=undefined;t.action='查看清偿结果';}
  // Investor-only Claim never creates an enterprise overdue reminder.
  t.overdue=t.needsAction&&!t.issue&&!!t.dueDate&&t.dueDate<clock&&t.kind!=='review';
 };
 for(const o of state.offerings.filter(o=>isPublished(state,o))){
  const ins=o.confirmationSnapshot?.instrument;
  if(!ins){tasks.push({key:o.id+':missing',offeringId:o.id,offeringIds:[o.id],kind:'verify',title:'核对固定合同依据',from:'',to:'',recordDate:'',dueDate:'',status:'异常 / 待核实',issue:'缺少发行确认时固定权益版本，请核对原合同资料',needsAction:true,future:false,complete:false,overdue:false,action:'查看合同资料'});continue;}
  const plan=contractPlan(ins);
  if(plan.issue){tasks.push({key:o.id+':terms',offeringId:o.id,offeringIds:[o.id],kind:'verify',title:'核对履约日期',from:'',to:'',recordDate:'',dueDate:'',status:'异常 / 待核实',issue:plan.issue,needsAction:true,future:false,complete:false,overdue:false,action:'查看合同资料'});}
  for(const r of plan.rows){
   const review=r.kind==='review',key=review?o.assetId+':review:'+r.key:o.id+':'+r.kind+':'+r.key;if(seen.has(key))continue;seen.add(key);
   const days=Math.ceil((Date.parse(r.dueDate)-Date.parse(clock))/86400000),future=days>(r.kind==='principal'?30:7);
   const t:FulfillmentTask={...r,key,offeringId:o.id,offeringIds:review?state.offerings.filter(x=>x.assetId===o.assetId&&isPublished(state,x)).map(x=>x.id):[o.id],title:({rent:'租金收益分配',interest:'债权月度付息',principal:'到期本金偿还',review:'股息审议提醒'} as const)[r.kind],status:future?'未到处理时间':days>0?'即将到期':'待核算',needsAction:!future,complete:false,future,overdue:false,action:review?'核对股息安排':'核对并试算'};
   let b:Distribution|undefined;
   if(review){
    const ack=state.fulfillmentReviews?.find(x=>x.key===key),decision=state.distributions.find(b=>b.equityDividend?.assetId===o.assetId&&b.equityDividend.resolutionDate>=r.dueDate&&b.equityDividend.resolutionDate.slice(0,7)===r.dueDate.slice(0,7));
    if(ack||decision){t.complete=true;t.needsAction=false;t.future=false;t.status=decision?'已录入有效决议':'本期已审议';t.action='查看审议结果';}
    if(!t.complete&&days<=0){t.status='待审议';t.action='处理分红审议';}tasks.push(t);continue;
   }
   if(r.kind==='rent'){
    const report=state.rentReports.find(x=>x.offeringId===o.id&&x.periodFrom===r.from&&x.periodTo===r.to)||state.rentReports.find(x=>x.offeringId===o.id&&!x.periodFrom&&r.from===x.period+'-01'&&r.to===x.recordDate);
    if(report){t.reportId=report.id;b=state.distributions.find(x=>x.reportId===report.id&&x.status!=='已作废');if(report.noPayable){t.complete=true;t.needsAction=false;t.future=false;t.status='本期无应付';t.amount=0;t.action='查看核算依据';}else if(!future){t.status=report.status==='已确认'?'待核算':report.status==='待确认'?'待确认收益':'资料待核验';t.action=report.status==='已确认'?'核对并试算':report.status==='待确认'?'核对收益来源':'查看收益依据';}}
    else if(!future){t.status='待上报';t.action='上报实际租金';}
   }else{
    const event=state.debtInterestEvents.find(e=>e.offeringId===o.id&&e.period===r.key);
    t.eventId=event?.id;b=state.distributions.find(x=>x.offeringId===o.id&&x.status!=='已作废'&&(r.kind==='principal'?x.eventType==='债权本金':x.interestEventId===event?.id&&!!event));
   }
   if(b){attach(t,b);}
   else if(!t.complete&&!future){
    if(r.recordDate>clock){t.status='即将到期';t.action='查看处理日期';t.needsAction=false;}
    else{const e=eligibility(state,o.id,r.recordDate);if(e.issue){t.issue=e.issue;t.status='异常 / 待核实';t.action='核对历史依据';}
     else if(!e.rights){
       t.needsAction=false;t.future=days>0;t.complete=!t.future;
       t.status='暂无有效权益';t.action=t.future?'查看计划':'查看核算依据';
       if(t.complete)t.amount=0;
      }
     else{t.overdue=r.dueDate<clock;t.needsAction=true;if(r.kind==='principal')t.amount=debtPrincipalView(state,o.id).outstanding;}
    }
   }
   tasks.push(t);
  }
 }
 // Preserve historical batches and sources that predate structured date fields.
 for(const b of state.distributions){
  if(b.status==='已作废'||tasks.some(t=>t.batchId===b.id))continue;
  const ids=[...new Set([b.offeringId,...(b.items||[]).map(l=>l.offeringId).filter((id):id is string=>!!id)])];
  const t:FulfillmentTask={key:'batch:'+b.id,offeringId:b.offeringId,offeringIds:ids,kind:b.eventType==='债权本金'?'principal':b.eventType==='股息分配'?'dividend':b.eventType==='债权利息'?'interest':'rent',title:b.eventType||'历史分配',from:b.period,to:'',recordDate:b.recordDate,dueDate:b.equityDividend?.paymentDate||state.debtInterestEvents.find(e=>e.id===b.interestEventId)?.dueDate||'',status:'',needsAction:false,complete:false,future:false,overdue:false,action:''};attach(t,b);tasks.push(t);
 }
 for(const r of state.rentReports){if(tasks.some(t=>t.reportId===r.id)||state.distributions.some(b=>b.reportId===r.id))continue;tasks.push({key:'report:'+r.id,offeringId:r.offeringId,offeringIds:[r.offeringId],kind:'rent',title:'租金收益核算',from:r.periodFrom||r.period,to:r.periodTo||'',recordDate:r.recordDate,dueDate:'',reportId:r.id,status:r.noPayable?'本期无应付':r.status==='已确认'?'待核算':'待确认收益',amount:r.noPayable?0:undefined,needsAction:!r.noPayable,complete:!!r.noPayable,future:false,overdue:false,action:r.noPayable?'查看核算依据':r.status==='已确认'?'核对并试算':'核对收益来源'});}
 return tasks.sort((a,b)=>Number(!!b.issue)-Number(!!a.issue)||Number(b.overdue)-Number(a.overdue)||Number(b.needsAction)-Number(a.needsAction)||Number(a.future)-Number(b.future)||a.dueDate.localeCompare(b.dueDate)||a.key.localeCompare(b.key));
}
