import type { AppState } from './data.ts';
import { fundsSummary,canonicalFundPayments,inIssuerPeriod } from './fundsSummary.ts';
import { receiptView } from './fundsView.ts';
import { effectiveOfferingPhase } from './offeringLifecycle.ts';
import {fulfillmentTasks} from './projectFulfillment.ts';
import {batchOperationView} from './distributionOperations.ts';
import { debtPrincipalView } from './postInvestmentLifecycle.ts';
import { holderRightsHistory } from './holderHistory.ts';
import { tokenRecordView } from './tokenEvidence.ts';
import { issuerDate } from './issuerPresentation.ts';

export type ReportQuery={type?:string;assetId?:string;offeringId?:string;from?:string;to?:string};
export type ReportMetric={section:string;key:string;label:string;value?:number;unit:string;basis:string;source:string};
export function reportProjection(state:AppState,query:ReportQuery={},asOf=new Date().toISOString()) {
  const issues:string[]=[],metrics:ReportMetric[]=[];
  const ranged=!!(query.from||query.to),period=(at:string)=>!ranged||inIssuerPeriod(at,query.from,query.to);
  const assets=state.assets.filter(a=>(!query.type||a.category===query.type)&&(!query.assetId||a.id===query.assetId)&&(!query.offeringId||state.offerings.some(o=>o.id===query.offeringId&&o.assetId===a.id)));
  const assetIds=new Set(assets.map(a=>a.id)),offerings=state.offerings.filter(o=>assetIds.has(o.assetId)&&(!query.offeringId||o.id===query.offeringId)),ids=new Set(offerings.map(o=>o.id));
  const empty=!assets.length;
  const scope=`类型:${query.type||'全部'} / 资产:${query.assetId||'全部'} / 发行期次:${query.offeringId||'全部'}`;
  const periodLabel=ranged?'指定期间发生额':'累计发生额';
  const add=(section:string,key:string,label:string,value:number|undefined,unit:string,basis:string,source:string)=>metrics.push({section,key,label,value,unit,basis,source});
  const current='当前对象范围 · 当前时点（不代表期间末历史状态）';
  const valid=offerings.filter(o=>{
    if(!['Published','Active','Ended','Settling','Completed'].includes(effectiveOfferingPhase(o))||o.withdrawnAt||o.publicationStatus!=='Sandbox 已发布')return false;
    const fixed=o.confirmationSnapshot?.offeringTerms;
    if(!fixed||!Number.isSafeInteger(o.tokens)||o.tokens<=0||!(o.price>0)||!Number.isFinite(o.price)||fixed.tokens!==o.tokens||fixed.price!==o.price){issues.push(o.id+'：无效或缺少固定发行条款，排除目标');return false;}return true;
  });
  add('资产与发行','assets','资产数量',assets.length,'项',current,assets.map(a=>a.id).join('|'));
  add('资产与发行','projects','发行项目数',new Set(offerings.map(o=>o.projectId).filter(Boolean)).size,'项',current,'唯一Project ID');
  add('资产与发行','rounds','发行轮次数',offerings.length,'期',current,'当前范围唯一Offering ID');
  add('资产与发行','operating','有效运营期次',offerings.filter(o=>state.holders.some(h=>h.offeringId===o.id&&!!h.effectiveAt)||state.distributions.some(b=>b.offeringId===o.id)).length,'期',current,'实际登记或原分配批次');
  add('资产与发行','target','有效发行目标金额',valid.reduce((n,o)=>n+Math.round(o.tokens*o.price*1e6),0)/1e6,'USDT',current+'；仅有效已发布条款，含老股对价；不等于企业募资到账',valid.map(o=>o.id).join('|'));
  add('资产与发行','completed','已完成发行数',valid.filter(o=>effectiveOfferingPhase(o)==='Completed').length,'期',current+'；发行完成≠履约完成','有效Offering.phase');
  const summaries=offerings.map(o=>fundsSummary(state,{offeringId:o.id,from:query.from,to:query.to}));
  for(const s of summaries)issues.push(...s.issues);
  const selectedPayments=canonicalFundPayments(state).filter(p=>ids.has(state.orders.find(o=>o.id===p.orderId)?.offeringId||''));
  const missingFunds=selectedPayments.some(p=>p.status==='最终匹配'&&!p.fundsEvidence);
  if(missingFunds)issues.push('选定范围存在缺少托管/交付原证据的历史或增量付款；资金发生额仅为已核验部分');
  const sum=(key:'escrowMinor'|'allocatedMinor'|'receivedMinor'|'refundedMinor')=>summaries.reduce((n,s)=>n+s[key],0)/1e6;
  const fundBasis=periodLabel+' · 已核验资金记录'+(missingFunds?'（仅已核验部分，另有缺源）':'');
  add('认购与资金','escrow','托管匹配金额',sum('escrowMinor'),'USDT',fundBasis,'fundsSummary / escrowTxHash + Log');
  add('认购与资金','allocated','实际配售金额',sum('allocatedMinor'),'USDT',fundBasis,'fundsSummary / 唯一订单配售 × 固定单价');
  add('认购与资金','received','企业实际到账',sum('receivedMinor'),'USDT',fundBasis,'fundsSummary / 同交易Mint + 实际USDT Transfer');
  add('认购与资金','pending','当前待处理托管',summaries.every(s=>s.pendingMinor!==undefined)?summaries.reduce((n,s)=>n+s.pendingMinor!,0)/1e6:undefined,'USDT',current+'；快照截至 '+issuerDate(state.sandboxEscrowBalances?.asOf),'sandboxEscrowBalances / paymentId');
  add('认购与资金','refund','已退款金额',sum('refundedMinor'),'USDT',fundBasis,'fundsSummary / 平台授权最终退款Transfer');
  add('认购与资金','external','独立外部钱包转入',query.type||query.assetId||query.offeringId?undefined:fundsSummary(state,{from:query.from,to:query.to}).externalMinor/1e6,'USDT',periodLabel+'；独立于认购，无法归属具体发行时留空','sandboxWalletLedger / txHash + Log');
  const orders=state.orders.filter(o=>ids.has(o.offeringId)),orderGroups=new Map<string,typeof orders>();
  for(const o of orders)orderGroups.set(o.id,[...(orderGroups.get(o.id)||[]),o]);
  const uniqueOrders=[...orderGroups.values()].flatMap(rows=>{if(rows.some(r=>JSON.stringify(r)!==JSON.stringify(rows[0]))){issues.push(rows[0].id+'：订单ID冲突，排除漏斗');return [];}return [rows[0]];});
  const cohort=uniqueOrders.filter(o=>period(o.created));
  add('认购与资金','orders','订单数量',cohort.length,'单',periodLabel+' · 唯一订单ID及下单时间','orders.id / created');
  const holders=state.holders.filter(h=>ids.has(h.offeringId)),holderIds=new Set(holders.map(h=>h.id));
  const holderKnown=holders.every(h=>!holderRightsHistory(state,h).reason)&&holderIds.size===holders.length;
  if(!holderKnown)issues.push('当前持有人或Token余额存在缺源/冲突，当前合计待核实');
  const eligible=holders.filter(h=>h.registration==='登记有效'&&h.rights>0);
  const tokens=state.tokens.filter(t=>ids.has(t.offeringId)&&period(t.time));
  const validTokens=tokens.filter(t=>{
    const duplicate=state.tokens.some(other=>other!==t&&(other.id===t.id||other.offeringId===t.offeringId&&other.orderId===t.orderId&&other.operation===t.operation&&t.operation==='Mint / 交付'));
    if(duplicate){issues.push(t.id+'：Token事件重复或冲突，排除合计');return false;}
    return ['模拟确认','最终确认','模拟完成'].includes(t.status);
  });
  add('Token与持有人','mint','各Token累计有效Mint',undefined,'按Token分别查询',current+'；不同Token不相加','tokenContractInventory');
  add('Token与持有人','tokens','各Token当前有效数量',undefined,'按Token分别查询',current+'；不同Token不相加','tokenContractInventory');
  add('Token与持有人','disposed','各Token已有效处置',undefined,'按Token分别查询',current+'；不同Token不相加','tokenContractInventory');
  add('Token与持有人','holders','有效持有人数量',holderKnown&&eligible.every(h=>h.investorId)?new Set(eligible.map(h=>h.investorId)).size:undefined,'人',current+'；脱敏Investor ID去重','有效法律登记，未Mint不排除');
  let confirmed=0,paid=0,unpaid=0,unknownConfirmation=false,unknownPayment=false;
  const incomeBatches=state.distributions.filter(b=>['租金收益','债权利息','股息分配'].includes(b.eventType||'')&&['已确认','支付完成'].includes(b.status));
  for(const b of incomeBatches){
    const lines=b.items?.filter(l=>ids.has(l.offeringId||b.offeringId));if(!lines?.length)continue;
    const amount=lines.reduce((n,l)=>n+Math.round(l.amount*1e6),0);
    if(b.sourceCurrency&&!['USDT','U'].includes(b.sourceCurrency)&&!b.equityDividend){issues.push(b.id+'：历史原币收益不纳入未经核验USDT合计');unknownPayment=true;continue;}
    if(!ranged||b.confirmedAt&&period(b.confirmedAt))confirmed+=amount;else if(!b.confirmedAt){unknownConfirmation=true;issues.push(b.id+'：缺少确认发生时间，期间确认额待核实');}
    if(state.distributionPayments.some(p=>p.batchId===b.id&&lines.some(l=>l.holderId===p.holderId)&&p.status==='Unknown')){unknownPayment=true;issues.push(b.id+'：原支付结果待核实');}
    let totalPaid=0;const seen=new Map<string,string>();
    for(const p of state.distributionPayments.filter(p=>p.batchId===b.id&&p.status==='已支付')){
      const line=lines.find(l=>l.holderId===p.holderId);if(!line)continue;
      const key=p.batchId+':'+p.holderId,signature=JSON.stringify([p.intentId,p.amount,p.at]);
      if(seen.has(key)){if(seen.get(key)!==signature){issues.push(b.id+'：支付结果冲突');unknownPayment=true;}continue;}seen.set(key,signature);
      if(p.amount!==line.amount||line.status!=='支付完成'){unknownPayment=true;issues.push(b.id+'：支付与应付不一致');continue;}
      totalPaid+=Math.round(p.amount*1e6);if(period(p.at))paid+=Math.round(p.amount*1e6);
    }
    if(totalPaid>amount){unknownPayment=true;issues.push(b.id+'：支付超过应付');}else unpaid+=amount-totalPaid;
  }
  add('收益与分配','confirmed','已确认收益分配',unknownConfirmation?undefined:confirmed/1e6,'USDT',periodLabel+'；租金/利息/平台股息，本金独立','确认状态 + confirmedAt；无历史时间不回推');
  add('收益与分配','paid','已支付收益',unknownPayment?undefined:paid/1e6,'USDT',periodLabel+' · 仅最终已支付结果','distributionPayments / 原请求 + 持有人去重');
  add('收益与分配','unpaid','尚未支付收益',unknownPayment?undefined:unpaid/1e6,'USDT',current+'；已确认应付减最终支付','原批次逐人应付 / 最终支付');
  const debt=offerings.filter(o=>(o.confirmationSnapshot?.instrument||state.instruments.find(i=>i.id===o.instrumentId))?.type==='债权').map(o=>debtPrincipalView(state,o.id));
  add('收益与分配','debt','债权实际未偿本金',debt.some(d=>d.issue)?undefined:debt.reduce((n,d)=>n+(d.outstanding||0),0),'USDT',current+' · 本金不计收益','实际登记−有效已偿；不代表底层合同全部偿清');
  add('收益与分配','principalPaid','实际已偿本金',debt.some(d=>d.issue)?undefined:debt.reduce((n,d)=>n+(d.paid||0),0),'USDT',current+' · 本金独立，不计收益','debtPrincipalView / 原本金付款与固定快照');
  const tasks=fulfillmentTasks(state).filter(t=>t.offeringIds.some(id=>ids.has(id)));
  add('收益与分配','fulfillment','实际履约事项',tasks.filter(t=>!t.future).length,'项',current+'；不含未来计划','已到履约期或已有实际批次的原事项');
  add('收益与分配','enterpriseTodo','当前企业待办',tasks.filter(t=>t.needsAction&&!t.complete&&!t.future).length,'项',current+'；不含仅待投资者领取','fulfillmentTasks');
  add('收益与分配','enterpriseComplete','企业分配操作已完成',state.distributions.filter(b=>b.items?.some(l=>ids.has(l.offeringId||b.offeringId))&&batchOperationView(state,b).complete).length,'批',current+'；不等于实际支付完成','batchOperationView');
  for(const d of debt)if(d.issue)issues.push(d.issue);
  const viewState={...state,payments:canonicalFundPayments(state)};
  const funnel=[{label:'下单',value:cohort.length},{label:'付款匹配',value:cohort.filter(o=>viewState.payments.some(p=>p.orderId===o.id&&receiptView(viewState,p).escrowStatus==='已托管（最终确认）')).length},{label:'实际配售',value:cohort.filter(o=>state.allocations.some(a=>a.orderId===o.id&&a.quantity>0)).length},{label:'有效登记',value:cohort.filter(o=>state.holders.some(h=>h.orderId===o.id&&h.effectiveAt&&['登记有效','模拟已清偿'].includes(h.registration))).length},{label:'交付原证据已核验',value:cohort.filter(o=>state.tokens.some(t=>t.orderId===o.id&&t.operation==='Mint / 交付'&&tokenRecordView(state,t).fundsVerified)).length}];
  const categories=[...new Set(assets.map(a=>a.category))].map(label=>({label,value:assets.filter(a=>a.category===label).length}));
  return {metrics,issues:[...new Set(issues)],scope,query:{...query},asOf,periodLabel,empty,assets,offerings,funnel,categories};
}
export function reportCsvRows(v:ReturnType<typeof reportProjection>):(string|number)[][] {
  const meta=[v.scope,v.query.from||'',v.query.to||'',issuerDate(v.asOf)+' UTC+8'];
  return [['统计区','指标名','数值','单位','口径/状态','统计范围','期间开始','期间结束','截至时间','来源引用'],...v.metrics.map(m=>[m.section,m.label,m.value??'',m.unit,m.basis,...meta,m.source]),...v.categories.map(c=>['图表','资产分布：'+c.label,c.value,'项','当前对象范围',...meta,'唯一Asset ID']),...v.funnel.map(f=>['漏斗',f.label,f.value,'唯一订单','按下单时间队列；阶段截至当前时点，Token链上缺源另核',...meta,'同一orders.id队列'])];
}
