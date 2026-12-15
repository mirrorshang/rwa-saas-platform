import { tokenTransactions } from './tokenManagementQuery.ts';
import type { AppState, Order, Offering } from './data.ts';
import { canonicalFundPayments, escrowKey } from './fundsSummary.ts';
import { receiptView, refundView } from './fundsView.ts';
export type StepState='complete'|'processing'|'not-started'|'exception'|'unknown';
const labels=['认购','付款','托管','配售','登记','Token交付','企业到账'];
export function isPublished(state:AppState,o:Offering){return o.publicationStatus==='Sandbox 已发布'||state.publications.some(p=>p.offeringId===o.id);}
export function publicationResult(state:AppState,o:Offering){if(isPublished(state,o))return '已发布';const task=state.issuanceTasks.find(t=>t.offeringId===o.id);return task?.status==='Unknown'?'结果待核实':task?.status==='失败'?'发行任务失败':o.withdrawnAt?'发布前已撤回':o.confirmed?'待发布 / 发行处理中':'草稿';}
/** Project the same Mint evidence as the transaction screen. Never overwrite the ledger or registration. */
export function deliveryIssues(state:AppState) {
 const verified = new Set<string>();
 const reasons = new Map<string,string>();
 for (const tx of tokenTransactions(state)) {
  for (const event of tx.events) {
   if (event.kind !== 'Token Mint') continue;
   for (const ref of event.sourceId.split('|')) {
    if (event.verified && tx.status === '已确认' && tx.tokenAmount !== undefined) verified.add(ref);
    else reasons.set(ref, event.reason || tx.issues[0] || '请核对原交付交易');
   }
  }
 }
 const issues = new Map<string,string>();
 for (const p of canonicalFundPayments(state)) {
  if (!p.fundsEvidence?.deliveryFinal) continue;
  if (reasons.has(p.id) || !verified.has(p.id)) {
   issues.set(p.orderId, 'Token 交付待核实 · ' + (reasons.get(p.id) || '缺少有效 Mint 证据'));
  }
 }
 return issues;
}

/** Read-only UI projection. Existing financial and registration rules remain authoritative. */
export function orderProgress(state:AppState,order:Order,issues:ReadonlyMap<string,string>=deliveryIssues(state)){
 const deliveryIssue=issues.get(order.id);
 const payments=canonicalFundPayments(state),s={...state,payments},sources=payments.filter(p=>p.orderId===order.id);
 const sourceViews=sources.map(p=>receiptView(s,p));
 const payment=sources[sourceViews.findIndex(v=>v.receivedAmountMinor>0)]||sources[sourceViews.findIndex(v=>v.escrowStatus==='已托管（最终确认）')]||sources[0],rawView=payment?receiptView(s,payment):undefined,e=rawView?.evidence,a=rawView?.allocation,h=rawView?.holder;
 const issue=sources.some(p=>payments.some(q=>p!==q&&escrowKey(p)===escrowKey(q)));
 const escrowMinor=sourceViews.reduce((n,v)=>n+(v.escrowStatus==='已托管（最终确认）'?v.evidence!.escrowAmountMinor:0),0);
 const receivedMinor=sourceViews.reduce((n,v)=>n+v.receivedAmountMinor,0);
 let view=rawView;if(rawView)view={...rawView,receivedAmountMinor:issue?0:receivedMinor,...(issue?{receiptStatus:'待核实',escrowStatus:'待核实'}:{})};
 const allocated=a&&a.status==='已配售',escrow=view?.escrowStatus==='已托管（最终确认）',received=!!view?.receivedAmountMinor;
 const price=view?.offering?.confirmationSnapshot?.offeringTerms.price??order.quotedPrice;
 const difference=escrow&&allocated&&price!==undefined?escrowMinor-Math.round(a.quantity*price*1e6):undefined;
 const refundSource=sources.find(p=>p.refundEvidence);const rf=refundSource?refundView(refundSource):payment?refundView(payment):undefined,refundEvents=new Set<string>();const refunded=issue?0:sources.reduce((n,p)=>{const r=p.refundEvidence,key=r?[r.chainId,r.txHash?.toLowerCase(),r.transferLogIndex].join(':'):p.id;if(refundEvents.has(key))return n;refundEvents.add(key);return n+refundView(p).refundedAmountMinor;},0);
 const hasRefund=sources.some(p=>!!p.refundEvidence)||(difference!==undefined&&difference>0);
 const legacyUnknown=!e&&!!payment&&payment.status==='最终匹配'||!payment&&!['待付款','已取消'].includes(order.status);
 const refundLabel=hasRefund?sources.some(p=>!!p.refundEvidence)?(refunded?'已退 '+(refunded/1e6).toLocaleString('zh-CN')+' USDT'+(difference!==undefined&&e&&difference<e.escrowAmountMinor?'（差额）':''):rf!.status):'差额待退款':legacyUnknown?'待核实':'—';
 const waiting=(!payment||payment.status==='待付款')&&order.status==='待付款'&&['待付款','未付款','未开始'].includes(order.payment);
 const badPayment=!!payment&&['失败','Unknown','金额不符','回滚','已回滚'].includes(payment.status);
 const deliverySubmitted=!!e?.deliveryIntentId;
 const registered=!!h?.effectiveAt&&(h.registration==='登记有效'||received);
 const invalid=!!deliveryIssue||issue||sources.some(p=>p.status==='Unknown'||p.refundEvidence?.status==='unknown')||badPayment||legacyUnknown||!!(deliverySubmitted&&!received)||!!(e?.escrowFinal&&!escrow)||!!(difference!==undefined&&difference<0)||!!payment?.refundEvidence&&['unknown','failed'].includes(payment.refundEvidence.status)||!!payment?.refundEvidence&&payment.refundEvidence.status==='refunded'&&!refunded;
 const fullyRefunded=escrow&&refunded===escrowMinor&&!allocated;
 let status=waiting?'待付款':fullyRefunded?'已退款':invalid?'结果待核实':received?(difference!==undefined&&difference>0&&refunded!==difference?'已交付 · 差额待退款':'已完成'):!escrow?'付款确认中':!allocated?'待配售':!registered?'待登记':deliverySubmitted?'交付处理中':'待交付';
 if(badPayment&&payment?.status!=='Unknown')status='付款异常';
 if(!payment&&!waiting)status=order.status==='已取消'?'已取消':'结果待核实';
 const category=status==='已完成'?'已完成':status==='待付款'?'待付款':['已退款','已取消'].includes(status)?'已取消/已退款':invalid||status==='结果待核实'?'异常':'处理中';
 const states:StepState[]=['complete',waiting?'not-started':escrow?'complete':badPayment?'exception':payment?'processing':'unknown',escrow?'complete':waiting?'not-started':e?'processing':payment?'unknown':'not-started',allocated?'complete':escrow?'processing':'not-started',registered?'complete':allocated?'processing':'not-started',received?'complete':deliverySubmitted?'unknown':registered?'processing':'not-started',received?'complete':deliverySubmitted?'unknown':'not-started'];
 if(issue)states[2]='exception';
 if(deliveryIssue)states[5]='unknown';
 return {order,deliveryIssue,payment,payments:sources,escrowMinor:issue?undefined:escrowMinor,view,steps:labels.map((label,i)=>({label,state:states[i]})),status,category,complete:status==='已完成',reason:issue?'资金来源冲突':deliveryIssue?deliveryIssue:invalid?(payment?.refundEvidence?.failureReason||'请核对原付款或交付证据'):'',refund:{visible:hasRefund||legacyUnknown,label:refundLabel,differenceMinor:difference,refundedMinor:refunded},receiptLabel:received?(view!.receivedAmountMinor/1e6).toLocaleString('zh-CN')+' USDT':waiting||status==='已取消'||escrow&&!deliverySubmitted?'—':'待核实'};
}
export function deliveredTokens(state:AppState,offeringId:string,issues:ReadonlyMap<string,string>) {
 let total=0;
 for(const o of state.orders) {
  if(o.offeringId!==offeringId) continue;
  if(issues.has(o.id)) return undefined;
  const v=orderProgress(state,o,issues);
  if(v.steps[5].state==='complete') total+=v.view!.allocation!.quantity;
 }
 return total;
}
export function completedOrderRows(state:AppState,orders:Order[]){const issues=deliveryIssues(state);return orders.flatMap(o=>{const v=orderProgress(state,o,issues);return v.complete?[[o.id,o.investorId,o.offeringId,o.requested,v.view!.allocation!.quantity,o.amount,v.escrowMinor!/1e6,v.view!.receivedAmountMinor/1e6,v.refund.refundedMinor/1e6,v.status]]:[];});}
export function financeRows(state:AppState){
 const s={...state,payments:canonicalFundPayments(state)};
 const issues=deliveryIssues(state);
 return s.payments.map(payment=>{
  const rawView=receiptView(s,payment),order=s.orders.find(o=>o.id===payment.orderId),progress=order?orderProgress(s,order,issues):undefined,rawRefund=refundView(payment);
  const conflict=s.payments.some(q=>q!==payment&&escrowKey(q)===escrowKey(payment));
  const refund=conflict?{...rawRefund,refundedAmountMinor:0,status:'退款结果待核实'}:rawRefund;
  const view=conflict?{...rawView,receivedAmountMinor:0,receiptStatus:'待核实',escrowStatus:'待核实'}:rawView;
  const pending=state.sandboxEscrowBalances?.lines.filter(l=>l.paymentId===payment.id).reduce((n,l)=>n+l.amountMinor,0);
  const allocatedAmount=view.allocation?Math.round(view.allocation.quantity*(view.offering?.confirmationSnapshot?.offeringTerms.price||order?.quotedPrice||0)*1e6):undefined;
  const difference=view.escrowStatus==='已托管（最终确认）'&&view.allocation?.status==='已配售'?(progress?.view?.receivedAmountMinor?view.evidence!.escrowAmountMinor-view.receivedAmountMinor:progress?.payments.length===1&&allocatedAmount!==undefined?view.evidence!.escrowAmountMinor-allocatedAmount:undefined):undefined;
  const paymentRefund={visible:!!payment.refundEvidence||difference!==undefined&&difference>0,label:payment.refundEvidence?(refund.refundedAmountMinor?'已退 '+(refund.refundedAmountMinor/1e6).toLocaleString('zh-CN')+' USDT':refund.status):difference!==undefined&&difference>0?'差额待退款':'—',differenceMinor:difference,refundedMinor:refund.refundedAmountMinor};
  const issue=paymentRefund.visible||conflict||['失败','Unknown','金额不符','回滚','已回滚'].includes(payment.status)||!!(view.evidence?.deliveryFinal&&!view.receivedAmountMinor)||['延迟','异常'].includes(view.evidence?.syncStatus||'');
  return {payment,view,progress,refund,paymentRefund,pendingMinor:state.sandboxEscrowBalances?pending:undefined,issue,resolved:!!refund.refundedAmountMinor&&!conflict&&!['unknown','failed'].includes(payment.refundEvidence?.status||''),updatedAt:payment.refundEvidence?.lastUpdatedAt||view.evidence?.lastSyncedAt||payment.time};
 });
}

export function holderOutstanding(state:AppState,holder:AppState['holders'][number]):number|undefined{if(holder.registration==='模拟已清偿')return 0;let paid=0;const seen=new Map<string,string>();for(const p of state.distributionPayments.filter(p=>p.holderId===holder.id&&state.distributions.some(b=>b.id===p.batchId&&b.offeringId===holder.offeringId&&b.eventType==='债权本金'))){const signature=JSON.stringify([p.intentId,p.amount,p.status]),key=p.batchId;if(seen.has(key)){if(seen.get(key)!==signature)return undefined;continue;}seen.set(key,signature);const batch=state.distributions.find(b=>b.id===p.batchId),line=batch?.items?.find(l=>l.holderId===holder.id);if(p.status==='Unknown')return undefined;if(p.status==='已支付'){if(!line||line.amount!==p.amount)return undefined;paid+=p.amount;}}return paid<=holder.rights?holder.rights-paid:undefined;}
