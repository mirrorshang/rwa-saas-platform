import type {AppState,Offering} from './data.ts';
export type CorrectionTarget='portal'|'company'|'asset'|'rights'|'wallet'|'return'|'settings'|'disclosure'|'capital'|'related-offerings';
/** Presentation guidance only. The original issuance guards remain authoritative. */
export function offeringConditionActions(key:number,reasons:string[]):{target:CorrectionTarget;label:string}[]{
 const actions=new Map<CorrectionTarget,string>();
 for(const reason of reasons){
   if(reason.includes('投资者门户标识未配置')){actions.set('portal','配置投资者门户');continue;}
   if(key===4&&/股本.*(?:变化|版本|核对)/.test(reason))actions.set('capital','核对股本及引用版本');
   if(key===4&&/已有活动.*股权发行|已有.*(?:进行中|活动).*发行/.test(reason))actions.set('related-offerings','查看关联发行');
   if(key===4&&/股本.*(?:变化|版本|核对)|已有活动.*股权发行/.test(reason))continue;
   const target:CorrectionTarget=key===1?'company':key===2?'asset':key===3?'rights':key===5?'wallet':key===6?'disclosure':/测算|预期|预测|回报/.test(reason)?'return':'settings';
   actions.set(target,{company:'完善企业准入资料',asset:'补充资产资料',rights:'核对权益及版本',wallet:'核对收款钱包',disclosure:'补充发行披露文件',return:'完善回报测算',settings:'核对发行设置',capital:'核对股本', 'related-offerings':'查看关联发行'}[target]);
 }
 return [...actions].map(([target,label])=>({target,label}));
}
/** Read the intended version, never silently substitute a newer editable object. */
export function offeringReviewSource(state:AppState,off:Offering){
 const publication=state.publications.find(p=>p.offeringId===off.id);
 const snapshot=publication?.confirmedOffering||off.confirmationSnapshot;
 const currentAsset=state.assets.find(a=>a.id===off.assetId);
 const currentInstrument=state.instruments.find(i=>i.id===off.instrumentId);
 const asset=snapshot?.asset||(currentAsset&&(currentAsset.version||1)===off.assetVersion?currentAsset:state.assetVersionHistory?.find(a=>a.assetId===off.assetId&&a.version===off.assetVersion)?.snapshot);
 const instrument=snapshot?.instrument||(currentInstrument?.version===off.instrumentVersion?currentInstrument:state.instrumentVersionHistory?.find(i=>i.instrumentId===off.instrumentId&&i.version===off.instrumentVersion)?.snapshot);
 return {asset,instrument,snapshot,terms:snapshot?.offeringTerms||off,expected:snapshot?.returnDisclosure||off.returnDisclosure,
   source:publication?'已发布固定快照':snapshot?'已确认固定快照':'草稿拟引用版本'};
}
