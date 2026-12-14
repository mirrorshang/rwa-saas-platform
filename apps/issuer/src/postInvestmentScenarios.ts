import type { AppState,Offering } from './data.ts';
import { sandboxFile } from './acceptanceSandbox.ts';
import { ensureProjects } from './issuerModule01.ts';
import { canonicalTokenMapping } from './v11Instrument.ts';
import { confirmAndLaunchSandboxOffering } from './issuerOfferingLaunch.ts';
import { advanceSandboxIssuance,resolveSandboxIssuance } from './issuerModule02.ts';
import { createMockInvestor,approveMockInvestorKyc,createMockOrder,recordMockPayment,allocateMockOrder,registerMockHolder,deliverMockTokens,createHolderSnapshot } from './issuerModule03.ts';

/** Explicit, additive local fixtures. No original record or frozen snapshot is changed. */
export function appendPostInvestmentScenarios(base:AppState):AppState {
  if(base.offerings.some(o=>o.id==='PIO-PART'))return base;
  const template=base.offerings.find(o=>o.id==='SBO-RE-NEXT'),original=base.instruments.find(i=>i.id===template?.instrumentId),asset=base.assets.find(a=>a.id===template?.assetId);
  if(!template||!original||!asset)throw Error('请先加载标准Sandbox；原账号不被覆盖');
  let state=structuredClone(base);const at='2026-12-12T08:00:00Z';
  const apply=(r:{state:AppState;error?:string})=>{if(r.error)throw Error(r.error);state=r.state;};
  function property(key:string,percent:number){
    const a={...structuredClone(asset!),id:'PIA-'+key,code:'PIA-'+key,name:'Sandbox 投后 '+key+' 物业'};state.assets.push(a);
    const ins={...structuredClone(original!),id:'PII-'+key,assetId:a.id,name:'Sandbox 投后 '+key+' 权益',used:0,status:'Ready' as const,totalRights:percent,legalUnitsPerToken:percent/1000,terms:{...original!.terms,participationRate:percent}};
    Object.assign(ins.terms,{tokenLegalMapping:canonicalTokenMapping(ins)});state.instruments.push(ins);return {a,ins};
  }
  const partial=property('PART',50),multi=property('MULTI',50),full=property('FULL',100);
  function offer(id:string,p:ReturnType<typeof property>,planned:number,quantities:number[]){
    const o:Offering={...structuredClone(template!),id,assetId:p.a.id,instrumentId:p.ins.id,projectId:undefined,name:'Sandbox '+id,round:id,tokens:planned,start:'2026-12-12',end:'2027-02-28',status:'草稿',confirmed:undefined,confirmationSnapshot:undefined,revision:1,disclosureFiles:['发行披露','风险披露'].map((c,i)=>sandboxFile(id+'-F'+i,c))};
    state=ensureProjects({...state,offerings:[...state.offerings,o]});
    apply(confirmAndLaunchSandboxOffering(state,id,1,true,at));apply(advanceSandboxIssuance(state,id,at));apply(resolveSandboxIssuance(state,id,'success',at));
    quantities.forEach((q,index)=>{const key=id+'-'+index;apply(createMockInvestor(state,id,'Sandbox 投后投资者 '+key,'自然人',key));const investor=state.investors.find(i=>i.requestKey===key)!;apply(approveMockInvestorKyc(state,investor.id));apply(createMockOrder(state,id,investor.id,q,key,'2026-12-12'));const order=state.orders.find(o=>o.requestKey===key)!;apply(recordMockPayment(state,order.id,'PIPI-'+key,'success',at));apply(allocateMockOrder(state,order.id,at));apply(registerMockHolder(state,order.id,at));apply(deliverMockTokens(state,order.id,at));});
    apply(createHolderSnapshot(state,id,'2026-12-12',at));
  }
  offer('PIO-PART',partial,500,[100,100]);offer('PIO-MULTI-A',multi,200,[120]);offer('PIO-MULTI-B',multi,200,[80]);offer('PIO-FULL',full,1000,[500,500]);
  state.mockEvidenceFiles.push(sandboxFile('PI-RENT-PROOF','收益依据'));
  state.sandboxClock=base.sandboxClock;
  return state;
}
