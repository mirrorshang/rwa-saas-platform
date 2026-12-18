import type {AppState} from './data.ts';
import {emptyState} from './data.ts';
import {tokenProductDemo} from './tokenDemoData.ts';
import {finalFulfillmentScenarios} from './finalFulfillmentScenarios.ts';
import {fixedInstrument} from './postInvestmentPresentation.ts';
/** Explicit, isolated, fictitious acceptance tenant; no user state is read. */
export function finalProductDemo(mode='normal'):AppState {
 if(mode==='empty')return {...structuredClone(emptyState),company:{...tokenProductDemo().company!},plan:'Standard',kybStatus:'已通过',sandboxClock:'2026-12-14'};
 const seed=tokenProductDemo(mode==='exception'?'exceptions':'normal');seed.company={...seed.company!,name:String(seed.instruments.find(i=>i.type==='股权')?.terms?.shareIssuer||seed.company!.name)};
 for(const i of seed.instruments.filter(i=>i.type==='收益参与权')){const terms={...i.terms,fulfillmentSchema:1,startDate:'2026-10-01',frequency:'每月',firstPeriodFrom:'2026-10-01',firstPeriodTo:'2026-10-31',firstPaymentDate:'2026-11-05',paymentDateRule:'固定日',paymentDay:5,recordDateRule:'收益期间最后一天',maturityDate:'2027-11-30',allowFinalSettlement:'是'};i.terms=terms;for(const o of seed.offerings.filter(o=>o.instrumentId===i.id&&o.confirmationSnapshot))o.confirmationSnapshot!.instrument.terms=structuredClone(terms);}
 // Construct the fictitious publication from the same terms as its settlement schedule.
 for (const pub of seed.publications) {
   const fixed=seed.offerings.find(o=>o.id===pub.offeringId)?.confirmationSnapshot;
   if (fixed?.instrument.type==='收益参与权') pub.confirmedOffering.instrument.terms=structuredClone(fixed.instrument.terms);
 }
 const s=finalFulfillmentScenarios(mode==='exception'?'exception':'normal',2,seed);
 const evidence=s.tokenQueryEvidence!,addr=(n:number)=>'0x'+n.toString(16).padStart(40,'0');
 const groups=new Map<string,string>();
 for(const [n,o] of s.offerings.filter(o=>o.id.startsWith('PFO-')).entries()){
  const ins=fixedInstrument(s,o.id)!;let cid=groups.get(ins.id);
  if(!cid){cid='CLOSURE-TOKEN-'+ins.id;groups.set(ins.id,cid);evidence.contracts.push({id:cid,kind:'token',sourceRef:o.id,chainId:10,address:addr(80000+n),instrumentId:ins.id,compatibleVersions:[ins.version],offeringIds:[],name:ins.name,symbol:'CG'+String(n+20),standard:'ERC-20',status:'已部署',deployedAt:o.start+'T00:00:00+08:00'});}
  const tc=evidence.contracts.find(c=>c.id===cid)!;tc.offeringIds.push(o.id);
  const roundPayments=s.payments.filter(p=>s.orders.some(x=>x.id===p.orderId&&x.offeringId===o.id)),payment=roundPayments[0];
  // Author this fictitious round with one subscription contract before exposing it.
  const escrow=payment?.fundsEvidence?.escrowContract;
  if(escrow)for(const p of roundPayments){if(p.fundsEvidence){p.fundsEvidence.escrowContract=escrow;p.fundsEvidence.transferFrom=escrow;}for(const t of s.sandboxWalletLedger?.transactions||[])if(t.type==='subscription_proceeds_auto_receipt'&&t.sourceRef.includes(p.orderId))t.from=escrow;}
  const sub='CLOSURE-SUB-'+o.id;evidence.contracts.push({id:sub,kind:'subscription',sourceRef:o.id,chainId:10,address:payment?.fundsEvidence?.escrowContract||addr(90000+n),offeringIds:[o.id],status:'已部署',deployedAt:o.start+'T00:00:00+08:00'});
  for(const [i,t] of s.tokens.filter(t=>t.offeringId===o.id&&t.operation==='Mint / 交付').entries()){
   const p=s.payments.find(p=>p.orderId===t.orderId),e=p?.fundsEvidence;
   if(!e)continue;t.time=e.deliveryConfirmedAt!;
   evidence.observations.push({source:'token',sourceId:t.id,contractId:cid,chainId:10,txHash:t.tx,logIndex:e.mintLogIndex,blockNumber:400000+n*10+i,to:e.payerAddress,confirmedAt:e.deliveryConfirmedAt});
   evidence.observations.push({source:'payment',sourceId:p!.id,contractId:sub,chainId:10,txHash:e.escrowTxHash,logIndex:e.paymentLogIndex,blockNumber:e.observedBlock,confirmedAt:p!.time});
  }
 }
 const shared=evidence.contracts.find(c=>c.kind==='distribution');
 for(const [n,p] of s.distributionPayments.entries())if(!evidence.observations.some(o=>o.source==='distribution-payment'&&o.sourceId===p.id)&&p.status==='已支付')evidence.observations.push({source:'distribution-payment',sourceId:p.id,contractId:shared?.id,chainId:10,txHash:'0x'+(600000+n).toString(16).padStart(64,'0'),logIndex:n,blockNumber:500000+n,confirmedAt:p.at,from:shared?.address,to:addr(200000+n)});
 for(const a of s.assets)a.name=a.name.replace(/Sandbox\s*/g,'');
 for(const i of s.instruments)i.name=i.name.replace(/Sandbox\s*/g,'');
 s.portal={...s.portal,name:"澄光投资者门户"};
 // Preserve the legal issuer name; the UI displays the test environment separately.
 return s;
}
