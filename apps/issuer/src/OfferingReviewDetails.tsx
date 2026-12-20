import {isPublished} from './projectCentered';
import {useState} from 'react';
import type {AppState,Asset,BusinessFile,Instrument,Offering,ReadinessReport} from './data';
import {assetTemplates,type AssetTemplateName} from './v11AssetTemplates';
import {publicAssetFacts,publicAssetImages} from './v11PublishedDisclosure';
import {authorizedPublicFile} from './v11Disclosure';
import {residentialMoneyFields,residentialMoney,type ResidentialMoneyKind} from './assetMoney';
import {instrumentCapacityView} from './instrumentCapacityView';
import {issuerDate} from './issuerPresentation';
import {spvRoles} from './v11Instrument';
import {conditionResultLabel} from './issuerOfferingLaunch';
import {issuerBusinessText, issuerRecordName, issuerFieldText, issuerImageSource} from './issuerPresentation';
import {offeringConditionActions,type CorrectionTarget} from './offeringReview';

export function ConditionSummary({report,onCorrect}:{report:ReadinessReport;onCorrect:(key:number,target?:CorrectionTarget)=>void}){
 const failed=report.groups.filter(g=>!g.passed),passed=report.groups.filter(g=>g.passed);
 return <div className="offering-checklist" id="offering-condition-checks">
  <p className="offering-check-count"><strong>{passed.length}/{report.groups.length}项已通过</strong><span>{failed.length?'仍有'+failed.length+'项需要处理':'当前适用条件全部通过'}</span></p>
  {failed.map(g=>{const reasons=[...new Set(g.reasons.flatMap(r=>r.split(/[；;、]/)).map(r=>issuerBusinessText(r.trim())).filter(Boolean))];return <div className="offering-check-issue" key={g.key}>
   <div className="offering-check-title"><strong>{issuerBusinessText(g.title)}</strong><span>{conditionResultLabel(g.result||'PENDING')}</span></div>
   <ul>{reasons.map(reason=><li key={reason}>{reason}</li>)}</ul>
   <div className="control-row">{offeringConditionActions(g.key,reasons).map(action=><button className="btn secondary" type="button" key={action.target} onClick={()=>onCorrect(g.key,action.target)}>{action.label}</button>)}</div>
  </div>})}
  {!!passed.length&&<details className="offering-passed"><summary>查看已通过的{passed.length}项检查</summary>{passed.map(g=><p key={g.key}><span>{issuerBusinessText(g.title)}</span><span>已通过</span></p>)}</details>}
  <details className="offering-check-source"><summary>检查依据与时间</summary><p>根据当前企业、拟引用资料、文件及发行规则核对；最终提交时重新检查。{issuerDate(report.checkedAt)}</p></details>
 </div>;
}
export function ConditionReminder({report}:{report:ReadinessReport}){
 const count=report.groups.filter(g=>!g.passed).length;
 return <p className={count?'offering-final-reminder has-issues':'offering-final-reminder'} role="status">{count?'仍有'+count+'项发行条件未满足。':'当前适用发行条件已通过。'}{count>0&&<button type="button" onClick={()=>document.getElementById('offering-condition-checks')?.scrollIntoView({behavior:'smooth',block:'start'})}>查看并处理</button>}</p>;
}

const termLabels:Record<string,string>={firstPeriodFrom:'首个收益期间开始',firstPeriodTo:'首个收益期间结束',firstPaymentDate:'首次租金收益发放日期',paymentDateRule:'后续发放规则',paymentDay:'合同固定发放日',recordDateRule:'权益登记日规则',allowFinalSettlement:'到期后最后结算安排',reviewReminder:'股息审议提醒',reviewFrequency:'审议周期',firstReviewDate:'首次审议提醒日期',responsibleParty:'法律责任主体',rightsDescription:'权利描述',startDate:'权益起始日',maturityDate:'权益到期日',termArrangement:'权益期限',revenueSource:'收益来源',distributableBasis:'可分配收益口径',participationRate:'合同收益参与比例（%）',frequency:'投资者分配 / 付息周期',expiryArrangement:'到期及退出安排',tokenLegalMapping:'Token与法律权益映射',principal:'投资者名义本金（USDT）',annualRate:'投资者固定年利率（%）',interestMethod:'计息规则',repayment:'本金偿还方式',debtor:'底层债务人',shareIssuer:'股份发行主体',shareClass:'股份类别',shareCount:'股份数量',votingRights:'表决权',dividendRights:'股息安排',liquidationRights:'清算安排',exitArrangement:'退出安排',informationRights:'知情权',preemptiveRights:'优先认购权',lockTerms:'锁定期'};
export function Fields({rows}:{rows:{label:string;value:unknown}[]}){return <dl className="offering-review-fields">{rows.map((row,i)=><div key={row.label+i}><dt>{row.label}</dt><dd>{row.value===undefined||row.value===''?'未记录 / 待补充':issuerFieldText(row.label, String(row.value))}</dd></div>)}</dl>}
export function ReviewFiles({files,publicOnly=false}:{files:BusinessFile[];publicOnly?:boolean}){
 const rows=publicOnly?files.filter(authorizedPublicFile):files;
 return <div className="offering-review-files">{rows.length?<>{rows.map((f,i)=><div className="offering-file-row" key={f.id+i}><span><strong>{issuerRecordName(f.name)}</strong><small>{f.category}</small></span><span>v{f.version??'未记录'}</span><span>{f.status}</span><span>{f.visibility||'内部'}</span></div>)}<p className="body-copy">当前仅有文件及版本记录，原件查看服务尚未接入。</p></>:<p className="body-copy">{publicOnly?'暂无已授权公开且可引用的文件':'暂无文件记录'}</p>}</div>;
}
export function ReviewImages({asset}:{asset:Asset}){
 const [selected,setSelected]=useState<string>();
 const images=publicAssetImages(asset);
 return <div>{images.length?<div className="property-image-grid">{images.map((im,i)=><figure key={i}><button type="button" onClick={()=>setSelected(im.src)} aria-label={'查看房产大图 '+(i+1)}><img src={issuerImageSource(im.src)} alt={issuerRecordName(asset.name)+' 房产图片 '+(i+1)}/></button><figcaption>{i===0?'封面 · ':''}{i+1}</figcaption></figure>)}</div>:asset.category==='房地产'?<p className="banner warning">未记录有效房产图片；新发行前须补充。</p>:null}{selected&&<div role="dialog" aria-label="房产大图" className="review-image-overlay"><button className="btn secondary" onClick={()=>setSelected(undefined)}>关闭大图</button><img src={issuerImageSource(selected)} alt="房产大图"/></div>}</div>;
}
export function AssetReview({asset,publicOnly=false}:{asset?:Asset;publicOnly?:boolean}){
 if(!asset)return <p className="banner warning">拟引用资产版本缺失，请核对引用版本；未自动替换为新版本。</p>;
 const labels={...(assetTemplates[asset.subtype as AssetTemplateName]?.fields||{}),
   ...(!publicOnly&&asset.subtype==='单笔企业借款债权'?{contractNumber:'合同编号',signedDate:'合同签订日'}:{}),
   ...(!publicOnly&&asset.subtype==='非上市企业普通股权'?{investee:'股份发行法律主体',equityMode:'持股方式',registration:'企业注册编号',jurisdiction:'注册地区'}:{})};
 const rows=publicOnly?publicAssetFacts(asset):Object.entries(labels).filter(([key])=>asset.moneySchemaVersion!==2||!key.endsWith('Cny')&&key!=='netRentCheckedAt').map(([key,label])=>{
   const kind=(Object.keys(residentialMoneyFields)as ResidentialMoneyKind[]).find(k=>residentialMoneyFields[k].amount===key);
   const money=kind?residentialMoney(asset,kind):null;
   return {label,value:kind?money?money.amount.toLocaleString('en-US',{maximumFractionDigits:6})+' '+money.currency:undefined:asset.details?.[key]};
 });
 return <div><Fields rows={[{label:'资产名称 / 模板',value:issuerRecordName(asset.name)+' / '+asset.subtype},{label:'所在地',value:asset.location},...rows]}/><ReviewImages asset={asset}/>{asset.subtype==='住宅物业'&&<p className="body-copy">参考月净租金仅为所选期间物业月均净收益，用于测算参考；不等于投资者预期收益率，不直接生成实际分配。租金收取周期与权益分配周期独立。</p>}</div>;
}
export function InstrumentReview({instrument:ins,state,offering:off,publicOnly=false}:{instrument?:Instrument;state:AppState;offering:Offering;publicOnly?:boolean}){
 if(!ins)return <p className="banner warning">拟引用权益版本缺失，请核对引用版本。</p>;
 const rows=Object.entries(termLabels).filter(([key])=>key!=='tokenLegalMapping'&&!(key==='participationRate'&&ins.unit.includes('%')&&Number(ins.terms?.participationRate)===ins.totalRights)&&(ins.terms?.[key]!==undefined||['responsibleParty','rightsDescription','startDate'].includes(key))).map(([key,label])=>({label,value:ins.terms?.[key]}));
 const cap=instrumentCapacityView(ins,state.offerings.filter(o=>o.instrumentId===ins.id),state.allocations);
 return <div><Fields rows={[{label:'权益 / 版本',value:issuerRecordName(ins.name)+' / '+ins.version},{label:'权益类型',value:ins.type},{label:'授权法律权益总量',value:ins.totalRights+' '+ins.unit},{label:'授权Token总份数',value:ins.tokenCap},{label:'每Token法律权益',value:ins.legalUnitsPerToken===undefined?'历史未记录':ins.legalUnitsPerToken+' '+ins.unit},...rows,...(!publicOnly?[{label:'数值映射依据',value:(ins.mappingBasisFileId||'未记录')+' / v'+(ins.mappingBasisFileVersion||'未记录')},{label:'映射确认时间',value:issuerDate(ins.mappingConfirmedAt)},...(!isPublished(state,off)?[{label:'当前共享剩余容量（法律权益）',value:cap.remainingRights+' '+ins.unit}]:[]),{label:'本期发行Token份数',value:off.confirmationSnapshot?.offeringTerms.tokens||off.tokens}]:[])]}/>
 <h4>SPV资料</h4><p>{ins.spvMode==='不涉及'?'本权益不涉及SPV':ins.spvMode||'历史未记录，待核实'}</p>{ins.spvMode==='已有SPV'&&ins.spv&&<><Fields rows={[{label:'SPV名称 / 司法辖区',value:ins.spv.legalName+' / '+ins.spv.jurisdiction},{label:'承担角色',value:spvRoles(ins.spv).join('、')},{label:'与资产关系',value:ins.spv.assetRelationship},{label:'与企业关系',value:ins.spv.issuerRelationship},...(!publicOnly?[{label:'注册号',value:ins.spv.registrationNumber}]:[])]}/>{!publicOnly&&<ReviewFiles files={[ins.spv.registrationFile,ins.spv.assetAuthorityFile,ins.spv.rightsFile]}/>}</>}</div>;
}
