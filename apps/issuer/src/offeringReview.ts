import type {AppState,Offering} from './data.ts';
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
