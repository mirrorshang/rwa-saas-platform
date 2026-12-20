import {issuerBusinessText, issuerRecordName, issuerImageSource} from './issuerPresentation';
import {FulfillmentPreview} from './FulfillmentTermsFields';
import {isPublished} from './projectCentered';
import {useEffect,useRef,useState} from 'react';
import type {AppState,Offering} from './data';
import {offeringReviewSource} from './offeringReview';
import {AssetReview,Fields,InstrumentReview,ReviewFiles} from './OfferingReviewDetails';
import {formatResidentialMoney} from './assetMoney';
import {publicAssetImages} from './v11PublishedDisclosure';
import {authorizedPublicFile} from './v11Disclosure';

type Props={state:AppState;offering:Offering;publicPreview?:boolean};
export function OfferingReviewSummary({state,offering:off,publicPreview=false}:Props){
 const [panel,setPanel]=useState<'asset'|'rights'|'public'>();
 const closeButton=useRef<HTMLButtonElement>(null),trigger=useRef<HTMLElement|null>(null);
 const review=offeringReviewSource(state,off),asset=review.asset,ins=review.instrument,terms=review.terms;
 const spvFiles=ins?.spvMode==='已有SPV'&&ins.spv?[ins.spv.registrationFile,ins.spv.assetAuthorityFile,ins.spv.rightsFile]:[];
 const allFiles=[...(asset?.files||[]),...(ins?.files||[]),...(review.snapshot?.disclosureFiles||off.disclosureFiles||[]),...spvFiles];
 const publicFiles=allFiles.filter(authorizedPublicFile);
 const images=asset?publicAssetImages(asset):[];
 const wallet=state.wallets.find(w=>w.id===off.walletId),snapshot=review.snapshot;
 const open=(value:typeof panel)=>{trigger.current=document.activeElement as HTMLElement;setPanel(value);};
 useEffect(()=>{
   if(!panel)return;
   const overflow=document.body.style.overflow;document.body.style.overflow='hidden';closeButton.current?.focus();
   const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setPanel(undefined);};
   document.addEventListener('keydown',escape);
   return ()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',escape);trigger.current?.focus();};
 },[panel]);
 const title=panel==='asset'?'本期引用的资产资料':panel==='rights'?'本期引用的权益条款':'投资者公开资料';
 const qty=ins?.legalUnitsPerToken===undefined?undefined:terms.tokens*ins.legalUnitsPerToken;
 const rows=asset?.subtype==='住宅物业'?[{label:'参考月净租金',value:formatResidentialMoney(asset,'netRent')},{label:'参考期间',value:asset.details?.netRentPeriod}]:
   asset?.subtype==='单笔企业借款债权'?[{label:'底层债务人',value:asset.details?.debtor},{label:'底层核实未偿本金',value:asset.details?.outstanding===undefined?undefined:Number(asset.details.outstanding).toLocaleString('en-US')+' USDT'}]:
   [{label:'股份发行主体',value:ins?.terms?.shareIssuer},{label:'股份类别',value:ins?.terms?.shareClass}];
 return <>
  {publicPreview?<div className="offering-public-entry"><div><p>预览投资者可见的资产、图片、权益及本期发行条款。</p><small>{publicFiles.length}份文件已授权公开，内部文件不进入预览。</small></div><button type="button" className="btn secondary" onClick={()=>open('public')}>查看投资者公开资料</button></div>:
  <div className="offering-associations">
   <div className="offering-association-card">
    <div className="offering-association-content"><div className="offering-association-heading"><div><h4>{issuerRecordName(asset?.name||'资产引用待核对')}</h4><p className="offering-reference-meta">{asset?.subtype||'未记录'} · 资产v{off.assetVersion??'待核对'}</p><p className="offering-reference-location">{issuerBusinessText(asset?.location||'所在地未记录')}</p></div>{images[0]&&<button className="offering-cover" type="button" aria-label="查看本期房产图片" onClick={()=>open('asset')}><img src={issuerImageSource(images[0].src)} alt={issuerRecordName(asset!.name)+' 封面'}/><span>{images.length}张图片</span></button>}</div><Fields rows={rows}/><button type="button" className="btn secondary offering-reference-action" onClick={()=>open('asset')}>查看本期引用的资产资料</button></div>
   </div>
   <div className="offering-association-card offering-rights-summary"><div className="offering-association-content"><div className="offering-association-heading"><div><h4>{issuerRecordName(ins?.name||'权益引用待核对')}</h4><p className="offering-reference-meta">{ins?.type||'未记录'} · {off.instrumentVersion||'版本待核对'}</p></div></div>
    <Fields rows={[{label:'本期对应法律权益',value:qty===undefined?'映射待核实':qty.toLocaleString('en-US',{maximumFractionDigits:8})+' '+ins!.unit},{label:'每Token映射',value:ins?.terms?.tokenLegalMapping||'待核实'},{label:'权益期限',value:ins?.terms?.termArrangement==='无固定期限'?'无固定期限':(ins?.terms?.startDate||'待核实')+' 至 '+(ins?.terms?.maturityDate||'待核实')},{label:'分配 / 付息安排',value:ins?.terms?.frequency||ins?.terms?.dividendRights},{label:'退出 / 偿还安排',value:ins?.terms?.repayment||ins?.terms?.expiryArrangement||ins?.terms?.exitArrangement}]}/>
    {ins&&<details><summary>固定履约日期及计划预览</summary><FulfillmentPreview instrument={ins}/></details>}<button type="button" className="btn secondary offering-reference-action" onClick={()=>open('rights')}>查看本期引用的权益条款</button></div></div>
   <div className="offering-wallet-summary"><h4>企业收款钱包</h4><Fields rows={[{label:'钱包类型',value:snapshot?.walletType||wallet?.type},{label:'网络 / 验证状态',value:snapshot?(snapshot.networkId===10?'OP Mainnet':'网络待核对')+' / '+(snapshot.walletStatus||'历史未记录'):wallet?.network+' / '+wallet?.status},{label:'固定收款地址',value:snapshot?.walletAddress||wallet?.address}]}/><p className="body-copy">{review.source}；完整资料按本期引用版本查看。</p></div>
  </div>}
  {panel&&<div className="offering-review-overlay">
   <button type="button" className="offering-review-backdrop" aria-label="关闭资料面板" onClick={()=>setPanel(undefined)}/>
   <aside className="offering-review-panel" role="dialog" aria-modal="true" aria-label={title} onKeyDown={event=>{if(event.key!=='Tab')return;const elements=event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],summary');const first=elements[0],last=elements[elements.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}}>
    <header><div><h2>{title}</h2><p>{issuerRecordName(off.name)} · {review.source}</p></div><button ref={closeButton} type="button" className="btn secondary" onClick={()=>setPanel(undefined)}>关闭资料</button></header>
    <div className="offering-review-panel-body">
     {panel==='asset'&&<><AssetReview asset={asset}/><h3>资产证明文件</h3><ReviewFiles files={asset?.files||[]}/></>}
     {panel==='rights'&&<><InstrumentReview instrument={ins} state={state} offering={off}/><h3>权益证明文件</h3><ReviewFiles files={ins?.files||[]}/></>}
     {panel==='public'&&<><h3>资产与图片</h3><AssetReview asset={asset} publicOnly/><h3>投资者权益</h3><InstrumentReview instrument={ins} state={state} offering={off} publicOnly/>
      <h3>本期发行条款</h3><Fields rows={[{label:'发行名称',value:terms.name},{label:'Token份数',value:terms.tokens.toLocaleString('en-US')},{label:'每Token价格',value:terms.price.toLocaleString('en-US')+' USDT'},{label:'最低认购',value:terms.minimum===undefined?undefined:terms.minimum.toLocaleString('en-US')+' USDT'},{label:'认购期间（UTC+8）',value:terms.start+' 至 '+(isPublished(state,off)?terms.end:off.effectiveEnd||terms.end)},{label:'项目摘要',value:terms.summary},{label:'主要投资风险',value:terms.riskDisclosure}]}/>
      <h3>回报披露</h3>{!review.expected||review.expected.kind==='未提供'?<p>未提供发行方预期回报。</p>:<Fields rows={[{label:'回报口径',value:review.expected.kind},{label:'年化数值（非承诺）',value:review.expected.minPercent+(review.expected.maxPercent===undefined?'':'—'+review.expected.maxPercent)+'%'},{label:'测算日期 / 预测期间',value:(review.expected.calculatedAt||'未提供')+' / '+(review.expected.period||'未提供')},{label:'测算说明',value:review.expected.calculationNotes||[review.expected.assumptions,review.expected.feesAndTaxes].filter(Boolean).join('；')},{label:'测算依据',value:review.expected.evidence}]}/>}
      <h3>已授权公开文件</h3><ReviewFiles files={publicFiles} publicOnly/></>}
    </div>
   </aside>
  </div>}
 </>;
}
