import {issuerEpoch} from './issuerPresentation.ts';
import type { AppState,Activity } from './data.ts';
import { inIssuerPeriod } from './fundsSummary.ts';
const hash=(s:string)=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16);};
/** Observe committed local transitions. This does not infer or backfill initial historical actions. */
export function recordBusinessChanges(before:AppState,next:AppState,at=new Date().toISOString()):AppState {
  if(before===next)return next;
  const bulkImport=before.company?.registration!==next.company?.registration||next.assets.length>before.assets.length+1||next.offerings.length>before.offerings.length+1;
  if(!bulkImport){
    // Only an actual new commit / confirmation transition gets a timestamp. Never backfill old rows.
    const distributions=next.distributions.map(row=>{
      const prior=before.distributions.find(b=>b.id===row.id);
      if(!prior)return {...row,createdAt:row.createdAt||at};
      if(prior.status==='待复核'&&row.status==='已确认'&&!row.confirmedAt)return {...row,confirmedAt:at};
      return row;
    });
    if(distributions.some((b,i)=>b!==next.distributions[i]))next={...next,distributions};
  }
  const logs:Activity[]=[];
  const add=(module:string,object:string,action:string,result:string,sourceRef:string,signature:string,offeringId?:string)=>{
    const id='AUD-'+hash([module,object,action,signature].join('|'));
    if(next.activities.some(a=>a.id===id)||logs.some(a=>a.id===id))return;
    logs.push({id,time:at,module,object,action,result,sourceRef,offeringId,actor:'企业管理员 / 系统Sandbox',version:next.offerings.find(o=>o.id===offeringId)?.instrumentVersion,reason:result==='Unknown'?'原任务结果待核实':undefined});
  };
  if(bulkImport){
    add('演示数据','当前企业','载入独立模拟场景','已载入（不补造历史）','当前用户显式载入',JSON.stringify([next.assets.map(a=>a.id),next.offerings.map(o=>o.id)]));
  }else{
    const collections:[keyof AppState,string,string][]=[['rentReports','收益与分配','租金上报'],['debtSchedules','收益与分配','生成债息计划'],['holderSnapshots','收益与分配','冻结Record Date快照'],['distributions','收益与分配','分配批次'],['distributionPayments','收益与分配','支付结果'],['tokens','Token管理','Token操作'],['debtCompletions','收益与分配','清偿完成'],['issuanceTasks','资产与发行','原发行任务结果']];
    for(const [key,module,label]of collections){
      const old=before[key] as {id:string}[],rows=next[key] as {id:string;[key:string]:unknown}[];
      for(const row of rows){const prior=old.find(r=>r.id===row.id) as typeof row|undefined;
        if(prior&&JSON.stringify(prior)===JSON.stringify(row))continue;
        const status=String(row.status||row.paymentStatus||'已记录'),offeringId=String(row.offeringId||next.distributions.find(b=>b.id===row.batchId)?.offeringId||'');
        const action=key==='distributions'?!prior?'创建分配批次':prior.status!==row.status?'分配确认 / 状态结果':prior.fundingStatus!==row.fundingStatus?'备付结果':'分配支付 / 原请求状态':key==='tokens'?String(row.operation||label):label+(prior?'状态更新':'');
        add(module,row.id,action,status,String(row.intentId||row.reportId||row.holderSnapshotId||row.id),JSON.stringify(row),offeringId);
      }
    }
  }
  return logs.length?{...next,activities:[...next.activities,...logs]}:next;
}
export function auditRejectedAttempt(state:AppState,module:string,object:string,action:string,reason:string,at=new Date().toISOString()):AppState {
  return {...state,activities:[...state.activities,{id:'AUD-ATTEMPT-'+hash(at+module+object+action+reason),time:at,module,object,action,result:'拒绝',reason,sourceRef:object,actor:'企业管理员 / Sandbox'}]};
}
export type LogQuery={module?:string;action?:string;result?:string;from?:string;to?:string;search?:string};
export function operationLogRows(state:AppState,query:LogQuery={}):Activity[] {
  const rows=[...state.activities,...state.mockEvents.map(e=>({id:'MOCK-'+e.id,time:e.time,module:'业务事件',object:e.offeringId,action:e.type,result:e.result,sourceRef:e.id,actor:'系统Sandbox'}))];
  const seen=new Set<string>();return rows.filter(a=>{if(seen.has(a.id))return false;seen.add(a.id);return (!query.module||a.module===query.module)&&(!query.action||a.action===query.action)&&(!query.result||a.result===query.result)&&(!(query.from||query.to)||inIssuerPeriod(a.time,query.from,query.to))&&(!query.search||[a.object,a.sourceRef,a.action].join(' ').toLowerCase().includes(query.search.toLowerCase()));}).sort((a,b)=>issuerEpoch(b.time)-issuerEpoch(a.time)||a.id.localeCompare(b.id));
}
