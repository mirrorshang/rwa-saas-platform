import type {AppState} from './data.ts';
import {buildPublishedOfferingDisclosure, publishedEscrow} from './v11PublishedDisclosure.ts';
import {effectiveOfferingEnd,effectiveOfferingPhase,offeringIsPaused} from './offeringLifecycle.ts';

export const ISSUER_SITES_KEY='rwa-v11-issuer-sites';
type StoragePort=Pick<Storage,'getItem'|'setItem'>;
type SiteConfig=Pick<AppState['portal'],'name'|'slug'|'logo'>;
export type IssuerSite={schemaVersion:1;issuerId:string;slug:string;name:string;logo:string;updatedAt:string;publications:{dto:ReturnType<typeof buildPublishedOfferingDisclosure>;sale:{escrow?:ReturnType<typeof publishedEscrow>;phase:string;paused:boolean;effectiveEnd:string;capacity:number;businessDate:string}}[];issues:string[]};
export function readIssuerSites(storage:Pick<Storage,'getItem'>):IssuerSite[]{
 const raw=storage.getItem(ISSUER_SITES_KEY);if(!raw)return [];
 const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.some(r=>!r||r.schemaVersion!==1||typeof r.issuerId!=='string'||typeof r.slug!=='string'))throw Error('网站映射资料损坏，请核对原记录');
 return rows;
}
export function issuerSiteIssue(state:AppState,config:SiteConfig,storage:Pick<Storage,'getItem'>):string|undefined{
 if(state.kybStatus!=='已通过'||state.plan!=='Standard'||!state.planEnd||state.planEnd<state.sandboxClock)return '完成企业认证并启用有效Standard后可保存网站配置';
 if(!state.company?.registration)return '缺少稳定企业登记标识，不能建立网站映射';
 if(!config.name.trim())return '请填写网站展示名称';
 if(!/^(?!-)(?!.*--)[a-z0-9-]{3,32}(?<!-)$/.test(config.slug)||['admin','api','login','support','system','www','m','v'].includes(config.slug))return '前缀须为3–32位小写字母、数字或中划线，不能使用保留词';
 if(config.logo.startsWith('data:')&&!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(config.logo))return '请上传有效的企业Logo图片';
 try{if(readIssuerSites(storage).some(r=>r.slug===config.slug&&r.issuerId!==state.company!.registration))return '该网址前缀已被另一企业占用';}catch(e){return String(e);}
}
export function publishIssuerSite(storage:StoragePort,state:AppState):boolean{
 if(!state.portal.saved||!state.company?.registration)return false;
 if(issuerSiteIssue(state,state.portal,storage))return false;
 const issues:string[]=[];
 const publications=state.publications.flatMap(publication=>{
   const off=state.offerings.find(o=>o.id===publication.offeringId);
   if(!off||off.withdrawnAt||off.publicationStatus!=='Sandbox 已发布'||!['Published','Active','Ended','Settling','Completed'].includes(effectiveOfferingPhase(off)))return [];
   if(publication.confirmedOffering.issuer?.legalName!==state.company!.name){issues.push(publication.id+'：企业身份来源不一致，未展示');return [];}
   try{
     const dto=buildPublishedOfferingDisclosure(publication);
     // Current saved channel identity is an alias; the fixed underlying publication stays unchanged.
     dto.issuer={...dto.issuer,slug:state.portal.slug};
     return [{dto,sale:{escrow:publishedEscrow(state,dto),phase:effectiveOfferingPhase(off),paused:offeringIsPaused(off),effectiveEnd:effectiveOfferingEnd(off),
       capacity:Math.max(0,off.tokens-state.orders.filter(o=>o.offeringId===off.id&&o.status!=='已取消'&&!state.investors.find(i=>i.id===o.investorId)?.requestKey?.startsWith('joint:')).reduce((n,o)=>n+o.requested,0)),businessDate:state.sandboxClock}}];
   }catch{issues.push(publication.id+'：公开披露缺源，暂不展示');return [];}
 });
 const site:IssuerSite={schemaVersion:1,issuerId:state.company.registration,slug:state.portal.slug,name:state.portal.name,logo:state.portal.logo.startsWith('data:image/')?state.portal.logo:'',updatedAt:new Date().toISOString(),publications,issues};
 const previous=readIssuerSites(storage),old=previous.find(r=>r.issuerId===site.issuerId);
 if(old&&JSON.stringify({...old,updatedAt:''})===JSON.stringify({...site,updatedAt:''}))return true;
 storage.setItem(ISSUER_SITES_KEY,JSON.stringify([...previous.filter(r=>r.issuerId!==site.issuerId),site]));
 return true;
}
export function saveIssuerSite(state:AppState,config:SiteConfig,storage:StoragePort):{state:AppState;error?:string}{
 const error=issuerSiteIssue(state,config,storage);if(error)return {state,error};
 const next={...state,portal:{...config,saved:true}};
 try{publishIssuerSite(storage,next);return {state:next};}catch{return {state,error:'网站配置未保存：本机存储不可用，请保留当前资料后重试'};}
}
export function issuerSiteUrl(origin:string,slug:string):string{return new URL('/v/'+encodeURIComponent(slug),origin).href;}
