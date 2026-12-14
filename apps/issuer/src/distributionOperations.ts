import type {AppState,Distribution} from './data.ts';
import {distributionSafetyError} from './distributionSafety.ts';
import {equityDividendClaimReady} from './equityDividend.ts';
/** Verify already-paid debt against its pre-settlement frozen sources; this read-only projection never changes the ledger or mutation gates. */
function debtHistoryState(state:AppState,b:Distribution):AppState {
 if(!["债权利息","债权本金"].includes(b.eventType||"")||b.status!=="支付完成"||!state.holders.some(h=>h.offeringId===b.offeringId&&h.registration==="模拟已清偿"))return state;
 const principal=state.distributions.find(x=>x.offeringId===b.offeringId&&x.eventType==="债权本金"&&x.status==="支付完成"),snap=state.holderSnapshots.find(x=>x.id===principal?.holderSnapshotId);
 if(!principal?.items?.length||!snap||principal.items.some(l=>!state.distributionPayments.some(p=>p.batchId===principal.id&&p.holderId===l.holderId&&p.amount===l.amount&&p.status==="已支付"))||state.distributionPayments.some(p=>p.batchId===principal.id&&p.status==="Unknown"))return state;
 return {...state,debtCompletions:state.debtCompletions.filter(c=>c.offeringId!==b.offeringId),tokens:state.tokens.filter(t=>!(t.offeringId===b.offeringId&&t.operation==="到期模拟处置")),holders:state.holders.map(h=>{if(h.offeringId!==b.offeringId)return h;const line=snap.lines.find(l=>l.holderId===h.id);return line?{...h,rights:line.rights,tokens:line.tokens,registration:"登记有效",settledAt:undefined}:h;})};
}
export function batchOperationView(state:AppState,b:Distribution){
 const items=b.items||[],payments=state.distributionPayments.filter(p=>p.batchId===b.id);
 let issue=b.blockedReason||'',paid=0;
 const grossMicro=Math.round(b.gross*1e6);
 if(!items.length||items.some(l=>!(l.amount>0))||new Set(items.map(l=>l.holderId)).size!==items.length||items.reduce((n,l)=>n+Math.round(l.amount*1e6),0)!==grossMicro)issue||='逐人应付与批次金额缺失或不一致';
 issue||=distributionSafetyError(debtHistoryState(state,b),b)||"";
 let unknown=false;
 for(const l of items){
  const ps=payments.filter(p=>p.holderId===l.holderId),success=ps.filter(p=>p.status==='已支付');
  const keys=new Set(success.map(p=>p.intentId+':'+p.amount));
  if(keys.size>1||ps.some(p=>p.status==='Unknown')||success.some(p=>p.amount!==l.amount)){unknown=true;issue||='原支付结果待核实，请查询原请求';continue;}
  if(success.length)paid+=Math.round(l.amount*1e6);
  else if(ps.some(p=>p.status==='失败')||['failed','unknown'].includes(l.claimState||'')){issue||='存在失败或待核实的原请求，请核对后处理';unknown||=l.claimState==='unknown';}
  else if(l.status==='支付完成'||l.claimState==='paid'){unknown=true;issue||='已付标记缺少实际支付凭证';}
 }
 if(payments.some(p=>!items.some(l=>l.holderId===p.holderId))){unknown=true;issue||='支付记录不属于本批次收款人';}
 const unpaid=grossMicro-paid,proof=b.claimProvision;
 let status='待确认',action='核对并确认',complete=false,needsAction=true;
 if(b.status==='已作废'){status='已作废';action='查看历史';needsAction=false;}
 else if(issue){status='分配异常 / 待核实';action='核对异常';}
 else if(paid===grossMicro&&grossMicro>0&&b.status==='支付完成'){status='已完成';action='查看结果';complete=true;needsAction=false;}
 else if(b.status==='支付完成'){status='分配异常 / 待核实';issue='完成标记缺少足额实际付款';action='核对异常';}
 else if(b.status==='已确认'){
  if(b.paymentMethod==='claim'){
   const trusted=!!proof&&proof.source==='sandbox-original-batch'&&proof.scope===b.id&&Number.isSafeInteger(proof.fundedMicro)&&proof.fundedMicro>=0&&!!b.fundedAt&&b.fundingStatus==='已备付';
   if(!trusted){status=b.fundingStatus==='已备付'?'分配异常 / 待核实':'待备付';issue=b.fundingStatus==='已备付'?'历史备付缺少金额及领取开放依据，需核对原资金记录':'';action=issue?'核对异常':'资金备付';}
   else if(proof.fundedMicro-paid<unpaid){status='待备付';action='补足备付';issue='本批次剩余资金不足以覆盖尚未支付权益';}
   else if(!proof.openedAt){status='待开放领取';action='开放领取';}
   else if(!items.every(l=>proof.eligibleHolderIds.includes(l.holderId))||new Set(proof.eligibleHolderIds).size!==items.length){status='分配异常 / 待核实';issue='合资格投资者领取权限不完整或不匹配';action='核对异常';}
   else if(!equityDividendClaimReady(b,state.sandboxClock)){status='未到支付日';action='查看约定日期';needsAction=false;}
   else{status='分配已开放';action='查看结果';complete=true;needsAction=false;}
  }else{status=items.some(l=>l.status==='处理中')?'分配处理中':'待支付';action='直接支付';}
 }
 return {status,action,complete,needsAction,issue,exception:status==='分配异常 / 待核实'||!!issue,paid:unknown?undefined:paid/1e6,unpaid:unknown?undefined:unpaid/1e6,funded:proof?.source==='sandbox-original-batch'?proof.fundedMicro/1e6:undefined,recipients:new Set(items.map(l=>l.investorId)).size,contractComplete:b.eventType==='债权本金'?state.debtCompletions.some(c=>c.offeringId===b.offeringId):status==='已完成'};
}
