import type { AppState,Offering,TokenRecord } from './data.ts';
import { instrumentCapacityView } from './instrumentCapacityView.ts';
import { canonicalFundPayments } from './fundsSummary.ts';
import { receiptView } from './fundsView.ts';
import { holderRightsHistory } from './holderHistory.ts';
import { fixedInstrument } from './postInvestmentPresentation.ts';

export function tokenRecordView(state:AppState,token:TokenRecord) {
  const offering=state.offerings.find(o=>o.id===token.offeringId),instrument=fixedInstrument(state,token.offeringId);
  const kind=token.operation==='Mint / 交付'?'mint':token.operation.includes('转让')?'transfer':token.operation.includes('处置')?'disposal':'restriction';
  const payments=canonicalFundPayments(state),payment=payments.find(p=>p.orderId===token.orderId),receipt=payment?receiptView({...state,payments},payment):undefined;
  const involved=state.holders.filter(h=>h.offeringId===token.offeringId&&(kind==='transfer'?[token.sourceHolderId,token.targetHolderId].includes(h.id):token.holderId?h.id===token.holderId:h.orderId===token.orderId));
  const histories=involved.map(h=>({holder:h,...holderRightsHistory(state,h)}));
  const duplicate=state.tokens.filter(t=>t.offeringId===token.offeringId&&t.operation===token.operation&&(t.id===token.id||kind==='mint'&&t.orderId===token.orderId||t.tx===token.tx&&t.operation==='Mint / 交付')).length!==1;
  const sourceIssue=histories.find(h=>h.reason)?.reason;
  const final=['模拟确认','最终确认','模拟完成'].includes(token.status)&&!duplicate;
  const mintValid=kind==='mint'&&final&&!sourceIssue&&!!receipt?.receivedAmountMinor&&receipt.evidence?.mintTxHash===token.tx&&receipt.allocation?.quantity===token.amount&&receipt.evidence?.syncStatus!=='异常';
  // Legacy funds facts prove receipt, but do not fill missing Token recipient/contract/block evidence.
  const reconciliation=!final||duplicate?'异常 / 结果待核实':sourceIssue?'待核对（历史依据缺失）':'待核对（链上证据缺源）';
  const balances=new Map<string,number>();
  const events=state.tokens.filter(t=>t.offeringId===token.offeringId).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time)||(a.sequence||0)-(b.sequence||0)||a.id.localeCompare(b.id));
  let eventBalances:{holderId:string;beforeToken:number;afterToken:number;beforeRights?:number;afterRights?:number}[]=[];
  for(const t of events){
    if(!['模拟确认','最终确认','模拟完成'].includes(t.status))continue;
    const h=state.holders.find(h=>h.offeringId===t.offeringId&&(t.holderId?h.id===t.holderId:h.orderId===t.orderId));
    const ids=t.operation.includes('转让')?[t.sourceHolderId,t.targetHolderId]:[h?.id];
    const before=ids.map(id=>({id,amount:balances.get(id||'')||0}));
    if(t.operation==='Mint / 交付'&&h)balances.set(h.id,(balances.get(h.id)||0)+t.amount);
    if(t.operation.includes('转让')){balances.set(t.sourceHolderId||'',(balances.get(t.sourceHolderId||'')||0)-t.amount);balances.set(t.targetHolderId||'',(balances.get(t.targetHolderId||'')||0)+t.amount);}
    if(t.operation.includes('处置')&&h)balances.set(h.id,(balances.get(h.id)||0)-t.amount);
    if(t.id===token.id){eventBalances=sourceIssue||duplicate?[]:before.filter(b=>b.id).map(b=>{
      const hist=histories.find(h=>h.holder.id===b.id),entry=hist?.entries.find(e=>e.sourceRef===token.id);
      const prior=hist?.entries.filter(e=>Date.parse(e.at)<=Date.parse(token.time)&&e.sourceRef!==token.id).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at))[0];
      return {holderId:b.id!,beforeToken:b.amount,afterToken:balances.get(b.id!)||0,beforeRights:entry?.before??prior?.after,afterRights:entry?.after??prior?.after};
    });break;}
  }
  return {offering,instrument,kind,receipt,payment,current:involved,histories,eventBalances,reconciliation,sourceIssue,fundsVerified:mintValid,
    reason:duplicate?'重复或冲突的Token事件':!final?`原状态 ${token.status}，不能视为最终成功`:sourceIssue||(kind==='mint'?(mintValid?'同交易资金证据已核验；Token接收钱包、合约身份及Mint区块未独立记录，整体链上核对待完成':'缺少同交易最终Mint与实际USDT Transfer完整证据'):'转让/处置/限制事件的独立链上Log及区块未记录；按业务原记录核对')};
}
export function tokenContractView(state:AppState,offering:Offering) {
  const fixed=fixedInstrument(state,offering.id),current=state.instruments.find(i=>i.id===offering.instrumentId),ins=current||fixed;
  const capacity=ins?instrumentCapacityView(ins,state.offerings,state.allocations):undefined;
  const units=ins?ins.totalRights/ins.tokenCap:undefined;
  const quantities=state.tokens.filter(t=>t.offeringId===offering.id),valid=quantities.filter(t=>!state.tokens.some(other=>other!==t&&(other.id===t.id||other.operation===t.operation&&other.orderId===t.orderId&&t.operation==='Mint / 交付')));
  const minted=valid.filter(t=>t.operation==='Mint / 交付'&&['模拟确认','最终确认'].includes(t.status)).reduce((n,t)=>n+t.amount,0);
  const disposed=valid.filter(t=>t.operation.includes('处置')&&t.status==='模拟完成').reduce((n,t)=>n+t.amount,0);
  const holders=state.holders.filter(h=>h.offeringId===offering.id),historyKnown=holders.every(h=>!holderRightsHistory(state,h).reason)&&(!quantities.length||holders.length>0);
  const publication=state.publications.find(p=>p.offeringId===offering.id),task=state.issuanceTasks.find(t=>t.offeringId===offering.id);
  return {fixed,current,capacity,publication,task,authorizedTokens:ins?.tokenCap,plannedTokens:offering.tokens,
    allocatedTokens:capacity&&units?Math.round(capacity.allocatedRights/units):undefined,reservedTokens:capacity&&units?Math.round(capacity.reservedRights/units):undefined,remainingTokens:capacity&&!capacity.warnings.length&&units?Math.round(capacity.remainingRights/units):undefined,
    minted,disposed,currentTokens:historyKnown?holders.reduce((n,h)=>n+h.tokens,0):undefined,
    allocatedThisOffering:state.allocations.filter(a=>a.offeringId===offering.id).reduce((n,a)=>n+a.quantity,0),
    contractReference:task?.status==='已核验'&&publication?.taskId===task.id?publication.mockContractReference:undefined};
}
