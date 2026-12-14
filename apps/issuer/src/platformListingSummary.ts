import type {PublicationSnapshot} from './data.ts';
export function platformListingSummary(storage:Pick<Storage,'getItem'>,publication:PublicationSnapshot|undefined,offeringId:string){
 const slug=publication?.confirmedOffering.issuer?.slug;
 if(!publication||!slug)return {status:'待核对',review:'固定发布身份不完整',requestedAt:undefined,reviewedAt:undefined};
 try{
  const applications=JSON.parse(storage.getItem('rwa-v11-joint-applications')||'[]'),decisions=JSON.parse(storage.getItem('rwa-v11-joint-listings')||'[]');
  if(!Array.isArray(applications)||!Array.isArray(decisions))throw Error();
  const key=slug+'--'+offeringId,apps=applications.filter(r=>r?.offeringId===key&&r?.publicationId===publication.id),results=decisions.filter(r=>r?.offeringId===key&&r?.publicationId===publication.id&&r?.channel==='M');
  if(apps.length>1||results.length>1)return {status:'待核对',review:'原平台申请或审批记录存在冲突',requestedAt:undefined,reviewedAt:undefined};
  const a=apps[0],d=results[0];
  return {status:d?.publication|| (a?'申请处理中':'未申请'),review:d?.review||(a?'等待原平台审批':'暂无审批记录'),requestedAt:typeof a?.requestedAt==='string'?a.requestedAt:undefined,reviewedAt:typeof d?.reviewedAt==='string'?d.reviewedAt:undefined};
 }catch{return {status:'待核对',review:'无法读取原平台记录',requestedAt:undefined,reviewedAt:undefined};}
}
