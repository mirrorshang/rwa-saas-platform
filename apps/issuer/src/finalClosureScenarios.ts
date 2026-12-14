import type {AppState, Offering} from './data.ts';
import {sandboxFile} from './acceptanceSandbox.ts';
import {ensureProjects} from './issuerModule01.ts';
import {confirmAndLaunchSandboxOffering} from './issuerOfferingLaunch.ts';
import {advanceSandboxIssuance,resolveSandboxIssuance} from './issuerModule02.ts';
import {transitionOffering} from './offeringLifecycle.ts';
import {createMockInvestor,approveMockInvestorKyc,createMockOrder,recordMockPayment,allocateMockOrder,registerMockHolder,deliverMockTokens} from './issuerModule03.ts';

/** Explicit additive fixture action. Existing tenant records are never reset or overwritten. */
export function appendFinalClosureScenarios(base:AppState):AppState {
  if(base.offerings.some(o=>o.id==='FCO-CONFIRMED')) return base;
  const source=base.offerings.find(o=>o.id==='SBO-RE-NEXT');
  const original=base.instruments.find(i=>i.id===source?.instrumentId),asset=base.assets.find(a=>a.id===source?.assetId);
  if(!source||!original||!asset||!base.sandboxWalletLedger||!base.sandboxEscrowBalances) throw Error('请先使用标准验收账户；缺少必要来源时不会覆盖现有数据');
  let state=structuredClone(base);
  state.assets.push({...structuredClone(asset),id:'FCA-RE',code:'FCA-RE',name:'Sandbox 最终收口住宅',version:1});
  state.instruments.push({...structuredClone(original),id:'FCI-RE',assetId:'FCA-RE',name:'Sandbox 最终收口收益参与权',used:0,status:'Ready'});
  const at='2026-12-12T00:00:00Z';
  const apply=(r:{state:AppState;error?:string})=>{if(r.error)throw Error(r.error);state=r.state;};
  const action=(id:string,a:Parameters<typeof transitionOffering>[2])=>apply(transitionOffering(state,id,a,{reason:'最终定向收口独立模拟事实',actor:'Sandbox场景构建器',at}));
  function add(key:string,future=false){
    const id='FCO-'+key;
    const o:Offering={...structuredClone(source!),id,projectId:undefined,assetId:'FCA-RE',instrumentId:'FCI-RE',name:'Sandbox 最终收口 · '+key,round:'收口期次 '+key,tokens:20,minimum:200,start:future?'2027-01-01':'2026-12-12',end:'2027-02-28',walletId:source!.walletId,confirmed:undefined,confirmationSnapshot:undefined,status:'草稿',revision:1,disclosureFiles:['发行披露','风险披露'].map((c,i)=>sandboxFile(id+'-F-'+i,c))};
    state=ensureProjects({...state,offerings:[...state.offerings,o]});return id;
  }
  function launch(key:string,result:'submitted'|'success'|'failed'|'unknown'='success',future=false){
    const id=add(key,future);apply(confirmAndLaunchSandboxOffering(state,id,1,true,at));
    if(result!=='submitted'){apply(advanceSandboxIssuance(state,id,at));apply(resolveSandboxIssuance(state,id,result,at));}return id;
  }
  launch('CONFIRMED','submitted');launch('PUBLISHED','success',true);launch('ACTIVE');
  const paused=launch('PAUSED');action(paused,'pause');
  const ended=launch('ENDED');action(ended,'end');
  const settling=launch('SETTLING');
  const completed=launch('COMPLETED');
  function order(offeringId:string,q:number,delivered:boolean,index:number){
    const key='final-closure-'+index,day='2026-12-12';
    apply(createMockInvestor(state,offeringId,'Sandbox 收口投资者 '+index,'自然人',key));
    const investor=state.investors.find(i=>i.requestKey===key)!;
    apply(approveMockInvestorKyc(state,investor.id));apply(createMockOrder(state,offeringId,investor.id,q,key,day));
    const o=state.orders.find(o=>o.requestKey===key)!;apply(recordMockPayment(state,o.id,'FCPI-'+index,'success',at));
    const p=state.payments.find(p=>p.orderId===o.id)!;
    const address=(n:number)=>'0x'+n.toString(16).padStart(40,'0'),hash=(n:number)=>'0x'+n.toString(16).padStart(64,'0');
    p.fundsEvidence={environment:'Sandbox',paymentLogIndex:0,observedBlock:110000+index,confirmations:64,syncStatus:'已同步',paymentIntentId:p.intentId!,payerAddress:address(0xfc100+index),escrowContract:address(0xfc200+index),tokenAddress:address(0x55d7),chainId:10,escrowTxHash:hash(0xfc300+index),escrowFinal:true,escrowAmountMinor:q*100e6,lastSyncedAt:at};
    if(!delivered){state.sandboxEscrowBalances!.lines.push({paymentId:p.id,sourceRef:o.id,amountMinor:q*100e6});return;}
    apply(allocateMockOrder(state,o.id,at));apply(registerMockHolder(state,o.id,at));apply(deliverMockTokens(state,o.id,at));
    const e=state.payments.find(p=>p.orderId===o.id)!.fundsEvidence!,off=state.offerings.find(o=>o.id===offeringId)!;
    Object.assign(e,{deliveryIntentId:'FCDI-'+index,deliveryTxHash:hash(0xfc400+index),mintTxHash:hash(0xfc400+index),mintLogIndex:1,transferLogIndex:2,transferTokenAddress:e.tokenAddress,transferFrom:e.escrowContract,transferTo:off.confirmationSnapshot!.walletAddress,transferAmountMinor:q*100e6,releaseAmountMinor:q*100e6,transferChainId:10,deliveryFinal:true,deliveryConfirmedAt:at});
    state.tokens.find(t=>t.orderId===o.id)!.tx=e.mintTxHash!;
    state.sandboxWalletLedger!.transactions.push({id:'FCWT-'+index,walletId:off.walletId,direction:'in',type:'subscription_proceeds_auto_receipt',amountMinor:q*100e6,from:e.escrowContract,to:e.transferTo!,txHash:e.deliveryTxHash!,logIndex:2,at,sourceRef:o.id+' / '+p.id,status:'Sandbox 最终确认'});
  }
  order(settling,10,false,1);action(settling,'end');action(settling,'settle');
  order(completed,20,true,2);action(completed,'end');action(completed,'settle');action(completed,'complete');
  launch('FAILED','failed');launch('TASK-UNKNOWN','unknown');
  const pending=add('PENDING');state.offerings.find(o=>o.id===pending)!.disclosureFiles=[];
  const blocked=add('BLOCKED');state.offerings.find(o=>o.id===blocked)!.price=-1;
  state.wallets.push({...state.wallets.find(w=>w.id===source.walletId)!,id:'FCW-UNKNOWN',name:'Sandbox 钱包结果待核实',status:'Unknown',isDefault:false});
  const unknown=add('UNKNOWN');state.offerings.find(o=>o.id===unknown)!.walletId='FCW-UNKNOWN';
  return state;
}
