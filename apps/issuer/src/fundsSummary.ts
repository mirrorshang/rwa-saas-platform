import type {AppState,Payment} from './data.ts';
import {receiptView,refundView} from './fundsView.ts';
import {issuerBusinessDay} from './issuerPresentation.ts';
export const inIssuerPeriod=(at:string,from='',to='')=>{const d=issuerBusinessDay(at);return !!d&&(!from||d>=from)&&(!to||d<=to);};
export const escrowKey=(p:Payment)=>p.fundsEvidence?`${p.fundsEvidence.chainId}:${p.fundsEvidence.escrowTxHash.toLowerCase()}:${p.fundsEvidence.paymentLogIndex??'unknown'}`:`payment:${p.id}`;
/** Identical repeated observations count once. Conflicting event claims remain visible for investigation. */
export function canonicalFundPayments(state:AppState):Payment[] {
  const seen=new Map<string,Payment>();const result:Payment[]=[];
  for(const p of state.payments){const key=escrowKey(p),prior=seen.get(key);if(prior&&JSON.stringify([prior.orderId,prior.status,prior.intentId,prior.fundsEvidence,prior.refundEvidence])===JSON.stringify([p.orderId,p.status,p.intentId,p.fundsEvidence,p.refundEvidence]))continue;seen.set(key,p);result.push(p);}
  return result;
}
export function fundsSummary(state:AppState,options:{offeringId?:string;walletAddress?:string;from?:string;to?:string}={}) {
  const payments=canonicalFundPayments(state),viewState={...state,payments};
  const selected=payments.filter(p=>{const o=state.offerings.find(o=>o.id===state.orders.find(o=>o.id===p.orderId)?.offeringId);return (!options.offeringId||o?.id===options.offeringId)&&(!options.walletAddress||o?.confirmationSnapshot?.walletAddress?.toLowerCase()===options.walletAddress.toLowerCase());});
  const period=(at:string)=>inIssuerPeriod(at,options.from,options.to),issues:string[]=[];
  const duplicateKeys=new Set(payments.filter((p,i)=>payments.some((q,j)=>i!==j&&escrowKey(p)===escrowKey(q))).map(escrowKey));
  let escrowMinor=0,receivedMinor=0,refundedMinor=0,allocatedMinor=0;
  const transfers=new Set<string>(),refunds=new Set<string>(),allocations=new Set<string>();
  for(const p of selected){const v=receiptView(viewState,p),e=v.evidence;if(duplicateKeys.has(escrowKey(p))){issues.push(`${p.id}：同一托管事件存在冲突，金额待核实`);continue;}
    if(v.escrowStatus==='已托管（最终确认）'&&period(p.time))escrowMinor+=e!.escrowAmountMinor;
    if(e?.deliveryFinal&&!v.receivedAmountMinor)issues.push(p.id+'：交付及到账证据未通过核对，不计入实际到账');
    const transfer=e&&`${e.transferChainId}:${e.deliveryTxHash?.toLowerCase()}:${e.transferLogIndex}`;
    if(v.receivedAmountMinor&&period(e?.deliveryConfirmedAt||'')&&!transfers.has(transfer!)){receivedMinor+=v.receivedAmountMinor;transfers.add(transfer!);}
    const r=refundView(p),re=p.refundEvidence,key=re&&`${re.chainId}:${re.txHash?.toLowerCase()}:${re.transferLogIndex}`;
    if(r.refundedAmountMinor&&period(re?.lastUpdatedAt||'')&&!refunds.has(key!)){refundedMinor+=r.refundedAmountMinor;refunds.add(key!);}
    if(v.allocation&&!allocations.has(v.allocation.orderId)&&period(v.allocation.createdAt)){allocatedMinor+=Math.round(v.allocation.quantity*(v.offering?.confirmationSnapshot?.offeringTerms.price??v.order?.quotedPrice??0)*1e6);allocations.add(v.allocation.orderId);}
  }
  const ids=new Set(selected.map(p=>p.id));
  const snapshot=state.sandboxEscrowBalances;
  const pendingMinor=snapshot?snapshot.lines.filter(l=>ids.has(l.paymentId)).reduce((n,l)=>n+l.amountMinor,0):undefined;
  const externalMinor=(state.sandboxWalletLedger?.transactions||[]).filter(t=>t.type==='external_transfer'&&t.direction==='in'&&period(t.at)).reduce((acc,t)=>{const key=`${t.txHash}:${t.logIndex}`;if(acc.seen.has(key))return acc;acc.seen.add(key);acc.total+=t.amountMinor;return acc;},{total:0,seen:new Set<string>()}).total;
  return {escrowMinor,receivedMinor,refundedMinor,allocatedMinor,pendingMinor,externalMinor,issues:[...new Set(issues)]};
}

export function orderDisplayStatus(order:AppState['orders'][number]) {
  if(order.payment==='Unknown')return '付款结果待核实';
  if(order.payment==='失败')return '付款失败';
  if(order.payment==='金额不符')return '付款金额异常';
  return order.status;
}
