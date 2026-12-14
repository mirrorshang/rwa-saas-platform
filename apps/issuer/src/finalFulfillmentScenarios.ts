import {recordBusinessChanges} from './businessAudit.ts';
import {equityCapital} from './directEquity.ts';
import type {AppState,Instrument,Offering,Asset} from './data.ts';
import {acceptanceSandbox,sandboxFile} from './acceptanceSandbox.ts';
import {ensureProjects} from './issuerModule01.ts';
import {canonicalTokenMapping} from './v11Instrument.ts';
import {confirmAndLaunchSandboxOffering} from './issuerOfferingLaunch.ts';
import {advanceSandboxIssuance,resolveSandboxIssuance,refreshSandboxSale} from './issuerModule02.ts';
import {createMockInvestor,approveMockInvestorKyc,createMockOrder,recordMockPayment,allocateMockOrder,registerMockHolder,deliverMockTokens,createHolderSnapshot} from './issuerModule03.ts';
import {createRentReport,confirmRentReport,createRentBatch,confirmRentBatch,fundClaimBatch,recordClaimRequest,recordClaimOutcome,payMockDistributionLine,confirmNoRentPayable} from './issuerModule04.ts';
import {prepareFulfillment} from './projectFulfillment.ts';
/** Built only by explicit isolated demo URL; original user state is never read or mutated. */
export function finalFulfillmentScenarios(mode='normal',recipientCount=2,baseState?:AppState):AppState{
 let state=baseState?structuredClone(baseState):acceptanceSandbox();const re=state.offerings.find(o=>o.id==='SBO-RE-NEXT')!,debt=state.offerings.find(o=>o.id==='SBO-DEBT-A')!,eq=state.offerings.find(o=>o.id==='SBO-EQ-NEW')!;
 const apply=(r:{state:AppState;error?:string})=>{if(r.error)throw Error(r.error);state=baseState?recordBusinessChanges(state,r.state):r.state;};
 const templateIns=(o:Offering)=>state.instruments.find(i=>i.id===o.instrumentId)!;
 const templateAsset=(o:Offering)=>state.assets.find(a=>a.id===o.assetId)!;
 const finalNames:Record<string,string>={MONTH:'澄光住宅',DRAFT:'青禾公寓',PARTIAL:'南岸公馆',FUNDED:'云杉住宅',OPEN:'海棠公寓',PAID:'澄湾社区',ZERO:'新月住宅',EMPTY:'晨曦公寓',QUARTER:'云栖公寓',HALF:'湖畔住宅',YEAR:'星河住宅',DEBT:'澄光企业借款',REVIEW:'澄光企业普通股',FAILED:'南溪公寓',UNKNOWN:'清川住宅'};
 function newBasis(id:string,template:Offering,terms:Record<string,string|number>){
  const a:Asset={...structuredClone(templateAsset(template)),id:'PFA-'+id,code:'PFA-'+id,name:baseState?finalNames[id]||id:terms.reviewReminder?'普通股审议示例':id+' 底层资产',capitalVersions:undefined};
  const i:Instrument={...structuredClone(templateIns(template)),id:'PFI-'+id,assetId:a.id,name:baseState?a.name+' · '+templateIns(template).type:id+' 固定权益',used:0,status:'Ready',terms:{...templateIns(template).terms,...terms}};
  if(id==='OPEN'&&recipientCount===500){i.totalRights=31.25;i.legalUnitsPerToken=31.25/i.tokenCap;i.terms!.participationRate=31.25;}
  i.terms!.tokenLegalMapping=canonicalTokenMapping(i);state.assets.push(a);state.instruments.push(i);return {a,i};
 }
 function publish(id:string,name:string,b:{a:Asset;i:Instrument},template:Offering,start:string,quantities:number[],tokens=400){
  state=refreshSandboxSale(state,start);
  const o:Offering={...structuredClone(template),id,name:baseState?b.a.name+' · '+(id.endsWith('-B')?'第 2 期':'第 1 期'):name,assetId:b.a.id,instrumentId:b.i.id,instrumentVersion:b.i.version,assetVersion:b.a.version,projectId:undefined,round:baseState?(id.endsWith('-B')?'第 2 期':'第 1 期'):id,walletId:baseState&&id==='PFO-PAID'?(state.wallets.find(w=>w.id!==template.walletId&&w.status==='已验证')?.id||template.walletId):template.walletId,tokens,start,end:'2027-02-28',status:'草稿',confirmed:undefined,confirmationSnapshot:undefined,publicationStatus:undefined,revision:1,disclosureFiles:['发行披露','风险披露'].map((c,n)=>sandboxFile(id+'-'+n,c))};
  if(o.equity){o.equity={...o.equity,transaction:'new_issue',seller:undefined,authorizedShares:tokens*b.i.totalRights/b.i.tokenCap,capitalVersion:equityCapital(state,b.a.id,state.sandboxClock)!.version};o.disclosureFiles!.push(...['增发决议及授权','股份认购协议'].map((c,n)=>sandboxFile(id+'-EQ-'+n,c)));}
  state=ensureProjects({...state,offerings:[...state.offerings,o]});
  const at=start+'T00:00:00+08:00';apply(confirmAndLaunchSandboxOffering(state,id,1,true,at));apply(advanceSandboxIssuance(state,id,at));apply(resolveSandboxIssuance(state,id,'success',at));
  quantities.forEach((q,n)=>{const k=id+'-'+n;apply(createMockInvestor(state,id,'演示投资者 '+k,'自然人',k));const inv=state.investors.find(i=>i.requestKey===k)!;apply(approveMockInvestorKyc(state,inv.id));apply(createMockOrder(state,id,inv.id,q,k,start));const ord=state.orders.find(o=>o.requestKey===k)!;apply(recordMockPayment(state,ord.id,'PAY-'+k,'success',start+'T01:00:00+08:00'));apply(allocateMockOrder(state,ord.id,start+'T02:00:00+08:00'));apply(registerMockHolder(state,ord.id,start+'T03:00:00+08:00'));apply(deliverMockTokens(state,ord.id,start+'T04:00:00+08:00'));});
 }
 const terms=(start='2026-11-01',to='2026-11-30',pay='2026-12-05',frequency='每月')=>({fulfillmentSchema:1,startDate:start,maturityDate:'2027-11-30',frequency,firstPeriodFrom:start,firstPeriodTo:to,firstPaymentDate:pay,paymentDateRule:'固定日',paymentDay:5,recordDateRule:'收益期间最后一天',allowFinalSettlement:'是'});
 const multi=newBasis('MONTH',re,terms('2026-09-01','2026-09-30','2026-10-05'));publish('PFO-MONTH','澄光住宅 · 月度收益一期',multi,re,'2026-09-01',[100,100]);publish('PFO-MONTH-B','澄光住宅 · 月度收益二期',multi,re,'2026-09-01',[50],200);
 for(const [id,name] of [['DRAFT','待确认分配'],['PARTIAL','部分备付'],['FUNDED','足额备付待开放'],['OPEN','已开放部分领取'],['PAID','全部实际支付'],['ZERO','真实零收益'],['EMPTY','已发布零订单']] as const){const b=newBasis(id,re,terms());publish('PFO-'+id,name+' · 月度住宅',b,re,'2026-11-01',id==='EMPTY'?[]:id==='OPEN'&&recipientCount===500?Array(500).fill(2):[100,100],id==='OPEN'&&recipientCount===500?1000:400);}
 const quarter=newBasis('QUARTER',re,terms('2026-09-01','2026-11-30','2026-12-05','每季度'));publish('PFO-QUARTER','云栖公寓 · 季度收益',quarter,re,'2026-09-01',[100,100]);
 const half=newBasis('HALF',re,terms('2026-06-01','2026-11-30','2026-12-05','每半年'));publish('PFO-HALF','湖畔住宅 · 半年收益',half,re,'2026-06-01',[100]);
 const annual=newBasis('YEAR',re,terms('2025-12-01','2026-11-30','2026-12-05','每年'));publish('PFO-YEAR','星河住宅 · 年度收益',annual,re,'2025-12-01',[100]);
 const db=newBasis('DEBT',debt,{startDate:'2026-11-01',maturityDate:'2026-12-31'});publish('PFO-DEBT','澄光企业借款 · 月息与到期还本',db,debt,'2026-11-01',[20,10],200);
 const review=newBasis('REVIEW',eq,{reviewReminder:'是',reviewFrequency:'每季度',firstReviewDate:'2026-12-10'});publish('PFO-REVIEW','澄光普通股 · 审议提醒',review,eq,'2026-11-01',[],200);
 state=refreshSandboxSale(state,'2026-12-14');state=prepareFulfillment(state);
 const proof=sandboxFile('PF-RENT-PROOF','收益依据');state.mockEvidenceFiles.push(proof);
 function rent(id:string,from:string,to:string,amount:number,stage:string,source?:string){
  const period=from.slice(0,7)===to.slice(0,7)?from.slice(0,7):from+'～'+to,at='2026-12-14T02:00:00Z';
  apply(createRentReport(state,{offeringId:id,period,periodFrom:from,periodTo:to,recordDate:to,sourceAmount:amount,deductionsU:0,sourceReportId:source,proofFile:proof,at}));
  const r=state.rentReports.at(-1)!;if(stage==='report')return r.id;
  apply(confirmRentReport(state,r.id,at));apply(createHolderSnapshot(state,id,to,at));
  if(stage==='zero'){apply(confirmNoRentPayable(state,r.id,at));return r.id;}
  apply(createRentBatch(state,r.id,at,stage==='paid'?'push':'claim'));let b=state.distributions.at(-1)!;
  if(stage==='draft')return r.id;apply(confirmRentBatch(state,b.id));b=state.distributions.at(-1)!;
  if(stage==='confirmed')return r.id;
  if(stage==='paid'){for(const l of b.items!)apply(payMockDistributionLine(state,b.id,l.holderId,'PF-PAID-'+b.id+'-'+l.holderId,'success',at));return r.id;}
  apply(fundClaimBatch(state,b.id,at,stage==='open'||stage==='partial-claim',stage==='partial-funding'?b.gross/2:undefined));b=state.distributions.at(-1)!;
  if(stage==='partial-claim'){const l=b.items![0],key='PF-CLAIM-'+b.id;apply(recordClaimRequest(state,b.id,l.holderId,key,at));apply(recordClaimOutcome(state,b.id,l.holderId,key,'paid','2026-12-14T02:01:00Z'));}
  return r.id;
 }
 const shared=rent('PFO-MONTH','2026-09-01','2026-09-30',1000,'paid');rent('PFO-MONTH-B','2026-09-01','2026-09-30',1000,'paid',shared);
 rent('PFO-DRAFT','2026-11-01','2026-11-30',800,'draft');rent('PFO-PARTIAL','2026-11-01','2026-11-30',800,'partial-funding');rent('PFO-FUNDED','2026-11-01','2026-11-30',800,'funded');rent('PFO-OPEN','2026-11-01','2026-11-30',800,'partial-claim');rent('PFO-PAID','2026-11-01','2026-11-30',800,'paid');rent('PFO-ZERO','2026-11-01','2026-11-30',0,'zero');rent('PFO-QUARTER','2026-09-01','2026-11-30',2400,'report');
 if(mode==='exception'){
  for(const [id,name,outcome] of [['FAILED','失败支付原请求','failed'],['UNKNOWN','Unknown原请求','unknown']] as const){const b=newBasis(id,re,terms());publish('PFO-'+id,name,b,re,'2026-11-01',[100]);state=refreshSandboxSale(state,'2026-12-14');rent('PFO-'+id,'2026-11-01','2026-11-30',800,'confirmed');const batch=state.distributions.at(-1)!; // Claim source retained; external result is deliberately isolated.
   apply(fundClaimBatch(state,batch.id,'2026-12-14T02:00:00Z'));const l=batch.items![0],request='PF-'+id;apply(recordClaimRequest(state,batch.id,l.holderId,request,'2026-12-14T02:01:00Z'));apply(recordClaimOutcome(state,batch.id,l.holderId,request,outcome,'2026-12-14T02:02:00Z'));
  }
 }
 state=refreshSandboxSale(state,'2026-12-14');
 // Explicit local fixture receipts match the original escrow→registration→atomic delivery sequence.
 for(const [n,p] of state.payments.filter(p=>state.orders.some(o=>o.id===p.orderId&&o.offeringId.startsWith('PFO-'))).entries()){
  const order=state.orders.find(o=>o.id===p.orderId)!,o=state.offerings.find(o=>o.id===order.offeringId)!,day=order.created?.slice(0,10)||o.start,addr=(x:number)=>'0x'+x.toString(16).padStart(40,'0'),hash=(x:number)=>'0x'+x.toString(16).padStart(64,'0'),amount=order.confirmed*order.quotedPrice!*1e6;
  p.fundsEvidence={environment:'Sandbox',paymentLogIndex:0,observedBlock:200000+n,confirmations:64,syncStatus:'已同步',paymentIntentId:p.intentId!,payerAddress:addr(0x20000+n),escrowContract:addr(0x30000+n),tokenAddress:addr(0x55d7),chainId:10,escrowTxHash:hash(100000+n),escrowFinal:true,escrowAmountMinor:order.amount*1e6,deliveryIntentId:'PF-DI-'+order.id,deliveryTxHash:hash(200000+n),mintTxHash:hash(200000+n),mintLogIndex:1,transferLogIndex:2,transferTokenAddress:addr(0x55d7),transferFrom:addr(0x30000+n),transferTo:o.confirmationSnapshot!.walletAddress,transferAmountMinor:amount,releaseAmountMinor:amount,transferChainId:10,deliveryFinal:true,deliveryConfirmedAt:day+'T04:00:00+08:00',lastSyncedAt:day+'T04:05:00+08:00'};
  const token=state.tokens.find(t=>t.orderId===order.id&&t.operation==='Mint / 交付');if(token)token.tx=p.fundsEvidence.mintTxHash!;
  state.sandboxWalletLedger?.transactions.push({id:'PFWT-'+order.id,walletId:o.walletId,direction:'in',type:'subscription_proceeds_auto_receipt',amountMinor:amount,from:p.fundsEvidence.transferFrom!,to:p.fundsEvidence.transferTo!,txHash:p.fundsEvidence.deliveryTxHash!,logIndex:2,at:day+'T04:00:00+08:00',sourceRef:order.id+' / '+p.id+' / '+p.fundsEvidence.deliveryIntentId,status:'Sandbox 最终确认'});
 }
 state.sandboxEscrowBalances={asOf:'2026-12-14T08:00:00+08:00',lines:state.payments.filter(p=>p.fundsEvidence?.escrowFinal).map(p=>({paymentId:p.id,amountMinor:p.fundsEvidence!.escrowAmountMinor-(p.fundsEvidence!.deliveryFinal?p.fundsEvidence!.transferAmountMinor||0:0)-(p.refundEvidence?.final?p.refundEvidence.amountMinor:0),sourceRef:'Sandbox 原托管快照 / '+p.id}))};
 return prepareFulfillment(state);
}
