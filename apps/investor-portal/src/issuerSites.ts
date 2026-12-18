import type {Offering} from './domain.ts';
import {loadPublishedDisclosures} from './publishedDisclosure.ts';
export const ISSUER_SITES_KEY='rwa-v11-issuer-sites';
export type SavedSite={issuerId:string;slug:string;name:string;logo:string;publications:any[];issues:string[]};
export function readSavedSite(storage:Pick<Storage,'getItem'>,slug:string):SavedSite|undefined{
 const rows:unknown=JSON.parse(storage.getItem(ISSUER_SITES_KEY)||'[]');
 if(!Array.isArray(rows))throw Error('企业网站映射待核实');
 const matches=rows.filter(r=>r?.schemaVersion===1&&r.slug===slug);
 if(matches.length>1)throw Error('企业网址映射冲突，暂不可访问');
 const row=matches[0];if(!row)return undefined;
 if(typeof row.issuerId!=='string'||!row.issuerId||typeof row.name!=='string'||!row.name||typeof row.logo!=='string'||!Array.isArray(row.publications)||row.logo&&!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(row.logo))throw Error('企业网站品牌资料待核实');
 return row;
}
export function savedSiteOfferings(site:SavedSite,images:{residence:string;debt:string}):Offering[]{
 return site.publications.flatMap(envelope=>{
   const {dto,sale}=envelope;
   if(dto?.issuer?.slug!==site.slug||!sale||!['Published','Active','Ended','Settling','Completed'].includes(sale.phase)||!Number.isSafeInteger(sale.capacity)||sale.capacity<0||typeof sale.paused!=='boolean'||!/^\d{4}-\d{2}-\d{2}$/.test(sale.effectiveEnd))throw Error('企业公开发行映射或当前状态待核实');
   const row=loadPublishedDisclosures([dto],images,[],undefined,true)[0];
   const closed=['Ended','Settling','Completed'].includes(sale.phase)||sale.businessDate>sale.effectiveEnd;
   const status=sale.paused?'暂停':closed?'已结束':sale.capacity===0?'已售罄':sale.businessDate<row.opensAt!?'即将开放':'认购中';
   const siteImages=Array.isArray(dto.asset?.images)?dto.asset.images.filter((i:any)=>typeof i?.src==='string'&&/^data:image\/(?:png|jpeg|webp|svg\+xml)/.test(i.src)).map((i:any)=>i.src):[];
   const facts=row.features.filter(([label,value])=>!(label==='净租金核对日期'&&value==='未提供')).map(([label,value])=>[label==='核实净租金'?'参考月净租金':label==='净租金核算期间'?'净租金参考期间':label==='净租金核对日期'?'历史净租金核对日期':label,value]as [string,string]);
   return [{...row,escrow:sale.escrow,status,maxUnits:status==='认购中'?sale.capacity:0,availableUnits:status==='认购中'?sale.capacity:0,closesAt:sale.effectiveEnd,siteImages,
     features:[...facts,['当前有效认购截止（UTC+8）',sale.effectiveEnd]as [string,string],['当前认购状态',status]as [string,string]]}];
 });
}
export const issuerSiteHost=()=>typeof document!=='undefined'&&document.querySelector('meta[name="issuer-site-host"]')?.getAttribute('content')==='v1.1';
