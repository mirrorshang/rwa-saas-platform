import type {AppState} from './data.ts';
import {orderProgress} from './projectCentered.ts';
import {reportProjection,reportCsvRows,type ReportQuery} from './postInvestmentReports.ts';
import {canonicalFundPayments,fundsSummary,inIssuerPeriod,escrowKey} from './fundsSummary.ts';
import {receiptView} from './fundsView.ts';
import {fulfillmentTasks} from './projectFulfillment.ts';
import {tokenContractInventory} from './tokenManagementQuery.ts';
import {issuerBusinessDay,issuerDate} from './issuerPresentation.ts';
import {effectiveOfferingPhase} from './offeringLifecycle.ts';

/** One read-only projection for the daily workspace, charts and filtered exports. */
export function issuerAnalytics(state:AppState,query:ReportQuery={}) {
 const base=reportProjection(state,query),ids=new Set(base.offerings.map(o=>o.id));
 const tasks=fulfillmentTasks(state).filter(t=>t.offeringIds.some(id=>ids.has(id))&&t.needsAction&&!t.complete&&!t.future);
 const payments=canonicalFundPayments(state),viewState={...state,payments},period=(at:string)=>inIssuerPeriod(at,query.from,query.to);
 const receipts:{at:string;amount:number;source:string}[]=[],paidEvents:typeof receipts=[],seen=new Set<string>();
 for(const p of payments){if(payments.some(q=>q!==p&&escrowKey(q)===escrowKey(p)))continue;if(!ids.has(state.orders.find(o=>o.id===p.orderId)?.offeringId||''))continue;const v=receiptView(viewState,p),e=v.evidence,key=e?[e.transferChainId,e.deliveryTxHash?.toLowerCase(),e.transferLogIndex].join(':'):p.id;
  if(v.receivedAmountMinor&&e?.deliveryConfirmedAt&&period(e.deliveryConfirmedAt)&&!seen.has(key)){receipts.push({at:e.deliveryConfirmedAt,amount:v.receivedAmountMinor/1e6,source:p.id});seen.add(key);}
 }
 const incomeRows=['租金','利息','股息'].map(label=>({label,confirmed:0,paid:0,unpaid:0,unknown:false}));
 for(const b of state.distributions.filter(b=>['租金收益','债权利息','股息分配'].includes(b.eventType||'')&&['已确认','支付完成'].includes(b.status))){
  const bucket=incomeRows[b.eventType==='租金收益'?0:b.eventType==='债权利息'?1:2],lines=b.items?.filter(l=>ids.has(l.offeringId||b.offeringId))||[];
  if(!lines.length)continue;
  if(b.sourceCurrency&&!['USDT','U'].includes(b.sourceCurrency)&&!b.equityDividend){bucket.unknown=true;continue;}
  const amount=lines.reduce((n,l)=>n+Math.round(l.amount*1e6),0)/1e6;
  if(!query.from&&!query.to||b.confirmedAt&&period(b.confirmedAt))bucket.confirmed+=amount;
  else if(!b.confirmedAt)bucket.unknown=true;
  let totalPaid=0;const keys=new Map<string,string>();
  for(const p of state.distributionPayments.filter(p=>p.batchId===b.id&&lines.some(l=>l.holderId===p.holderId))){
   const l=lines.find(l=>l.holderId===p.holderId)!,key=p.holderId,signature=JSON.stringify([p.intentId,p.amount,p.status,p.at]);
   if(keys.has(key)){if(keys.get(key)!==signature)bucket.unknown=true;continue;}keys.set(key,signature);
   if(p.status==='Unknown'){bucket.unknown=true;continue;}
   if(p.status!=='已支付')continue;
   if(p.amount!==l.amount||l.status!=='支付完成'){bucket.unknown=true;continue;}
   totalPaid+=p.amount;
   if(period(p.at)){bucket.paid+=p.amount;paidEvents.push({at:p.at,amount:p.amount,source:p.id});}
  }
  if(totalPaid>amount)bucket.unknown=true;else bucket.unpaid+=amount-totalPaid;
 }
 const months=new Set([...receipts,...paidEvents].map(e=>issuerBusinessDay(e.at).slice(0,7)).filter(Boolean));
 const end=(query.to||state.sandboxClock||issuerBusinessDay(new Date().toISOString())).slice(0,7);
 // Empty buckets describe real calendar periods; they never invent an event.
 const endAt=Date.parse(end+'-01T00:00:00Z');for(let i=0;i<6;i++){const d=new Date(endAt);d.setUTCMonth(d.getUTCMonth()-i);const m=d.toISOString().slice(0,7);if((!query.from||m>=query.from.slice(0,7))&&(!query.to||m<=query.to.slice(0,7)))months.add(m);}
 const series=[...months].sort().map(month=>({month,received:receipts.filter(e=>issuerBusinessDay(e.at).startsWith(month)).reduce((n,e)=>n+Math.round(e.amount*1e6),0)/1e6,paid:paidEvents.filter(e=>issuerBusinessDay(e.at).startsWith(month)).reduce((n,e)=>n+Math.round(e.amount*1e6),0)/1e6}));
 const tokenRows=tokenContractInventory({...state,offerings:base.offerings});
 const projects=base.offerings.map(o=>{const v=fundsSummary(state,{offeringId:o.id});return {offering:o,target:base.metrics.find(m=>m.key==='target')&&['Published','Active','Ended','Settling','Completed'].includes(effectiveOfferingPhase(o))&&!o.withdrawnAt&&o.confirmationSnapshot&&Number.isSafeInteger(o.tokens)&&o.tokens>0&&o.price>0&&o.confirmationSnapshot.offeringTerms.tokens===o.tokens&&o.confirmationSnapshot.offeringTerms.price===o.price?Math.round(o.tokens*o.price*1e6)/1e6:undefined,received:v.receivedMinor/1e6,delivered:state.orders.filter(x=>x.offeringId===o.id).reduce((n,x)=>{const p=orderProgress(state,x);return n+(p.view?.receivedAmountMinor?p.view.allocation!.quantity:0);},0),planned:o.confirmationSnapshot?.offeringTerms.tokens??o.tokens,status:effectiveOfferingPhase(o)};});
 const value=(key:string)=>base.metrics.find(m=>m.key===key)?.value;
 return {base,tasks,tokenRows,projects,series,incomeRows,receipts,received:value('received'),holders:value('holders'),projectCount:new Set(base.offerings.filter(o=>o.publicationStatus==='Sandbox 已发布').map(o=>o.projectId||o.id)).size};
}
export type IssuerAnalytics=ReturnType<typeof issuerAnalytics>;
export function analyticsCsvRows(v:IssuerAnalytics):(string|number)[][] {
 const rows=reportCsvRows(v.base),meta=[v.base.scope,v.base.query.from||'',v.base.query.to||'',issuerDate(v.base.asOf)+' UTC+8'];
 for(const s of v.series)for(const [label,value] of [['企业实际到账',s.received],['实际支付收益',s.paid]] as const)rows.push(['资金趋势',s.month+' '+label,value,'USDT',v.base.periodLabel,...meta,'原确认/支付时间']);
 for(const r of v.projects)for(const [label,value] of [['有效目标',r.target],['累计到账',r.received]] as const)rows.push(['发行对比',r.offering.name+' '+label,value??'','USDT','当前范围；累计到账不受日期过滤',...meta,r.offering.id]);
 for(const t of v.tokenRows)for(const [label,value] of [['累计有效Mint',t.minted],['当前有效数量',t.current],['已有效处置',t.disposed]] as const)rows.push(['Token明细',(t.contract?.symbol||t.instrument?.name||t.id)+' '+label,value??'','Token',t.issues.join('；')||'各Token独立累计/当前口径，不相加',...meta,t.id]);
 for(const r of v.incomeRows)for(const [label,value] of [['已确认',r.confirmed],['已支付',r.paid],['当前未付',r.unpaid]] as const)rows.push(['收益分类',r.label+' '+label,r.unknown?'':value,'USDT',r.unknown?'原记录待核实':label==='当前未付'?'当前时点':v.base.periodLabel,...meta,'原批次逐人应付/实际支付']);
 return rows;
}
