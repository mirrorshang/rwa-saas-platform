import {issuerBusinessText} from './issuerPresentation';
import {useEffect} from 'react';
import {fulfillmentTasks} from './projectFulfillment';
import {createHolderSnapshot} from './issuerModule03';
import {verifyHolderSnapshot} from './holderHistory';
import { useState } from 'react';
import { auditRejectedAttempt } from './businessAudit';
import type { Dispatch,SetStateAction } from 'react';
import type { AppState,BusinessFile } from './data';
import { createRentBatch,createRentReport,confirmRentReport,revisePendingRentReport } from './issuerModule04';
import { propertyRentAllocation } from './rentEntitlements';
import { fixedInstrument,rightsUnit } from './postInvestmentPresentation';
import { demoHostEnabled } from './testHost';
import { PiFields } from './PostInvestmentUi';
type Props={state:AppState;setState:Dispatch<SetStateAction<AppState>>;close:()=>void;toast:(s:string)=>void;preferredTaskKey?:string;preferredOfferingId?:string;preferredReportId?:string;onCreated?:(id:string)=>void};
const money=(n:number)=>`${n.toLocaleString('zh-CN',{maximumFractionDigits:6})} USDT`;
export function RentReportReview(props:Props) {
  const {state,setState,preferredReportId,toast,close}=props;
  const [editing,setEditing]=useState(false);
  const [report]=useState(()=>state.rentReports.find(r=>r.id===preferredReportId));
  if(!report || report.status!=='待确认')return <p role="alert">该收益来源已变化，请返回项目重新核对。</p>;
  const shared=report.sourceReportId!==report.id || state.rentReports.some(r=>r.id!==report.id&&r.sourceReportId===report.id);
  if(editing)return <RentReportForm {...props} preferredOfferingId={report.offeringId} original={report}/>;
  const confirm=()=>setState(s=>{
    const latest=s.rentReports.find(r=>r.id===report.id);
    if(JSON.stringify(latest)!==JSON.stringify(report)){
      queueMicrotask(()=>toast('收益来源已变化，请关闭后重新核对'));
      return s;
    }
    const result=confirmRentReport(s,report.id,new Date().toISOString());
    queueMicrotask(()=>{
      if(result.error)return toast(result.error);
      if(result.changed){close();toast('收益来源已确认，请继续核对逐人应付');}
    });
    return result.state;
  });
  return <div className="create-form">
    <PiFields rows={[
      ['资产',state.assets.find(a=>a.id===report.assetId)?.name||report.assetId||'待核实'],
      ['发行期次',state.offerings.find(o=>o.id===report.offeringId)?.name||report.offeringId],
      ['收益期间',report.periodFrom&&report.periodTo?report.periodFrom+' 至 '+report.periodTo:report.period],
      ['权益登记日',report.recordDate],
      ['实际租金收入',report.sourceAmount!==undefined?report.sourceAmount+' '+(report.sourceCurrency||'币种待核实'):report.sourceAmountCny!==undefined?report.sourceAmountCny+' CNY':'待核实'],
      ['费用扣项',money(report.deductionsU)],['物业净收益',money(report.netU)],
      ['证明文件',report.proofFile.name+' · '+report.proofFile.status],['文件引用',report.proofFile.id+' · v'+report.proofFile.version],
      ['原收益来源',report.sourceReportId||report.id],['说明',report.note||'无']
    ]}/>
    <p className="body-copy">请核对上报金额及证明文件引用。确认后将用于分配试算，本次不会付款。</p>
    {shared&&report.sourceReportId&&<p className="banner warning">该来源已被多个期次引用，不能单独修改。</p>}
    <div className="control-row">
      <button className="btn secondary" onClick={close}>取消</button>
      {!shared&&report.amountBasis==='property-net-v1'&&<button className="btn secondary" onClick={()=>setEditing(true)}>返回修改</button>}
      <button className="btn primary" disabled={report.proofFile.status!=='可引用'} onClick={confirm}>确认收益</button>
    </div>
  </div>;
}

export function RentReportForm({state,setState,close,toast,preferredOfferingId,preferredTaskKey,onCreated,original}:Props & {original?:AppState['rentReports'][number]}) {
  const offerings=state.offerings.filter(o=>o.publicationStatus==='Sandbox 已发布'&&fixedInstrument(state,o.id)?.type==='收益参与权');
  const task=original?{from:original.periodFrom!,to:original.periodTo!,recordDate:original.recordDate}:fulfillmentTasks(state).find(t=>t.kind==="rent"&&t.offeringId===preferredOfferingId&&(preferredTaskKey?t.key===preferredTaskKey:!t.complete&&!t.future));
  const [offeringId,setOfferingId]=useState(preferredOfferingId||offerings[0]?.id||""),[period,setPeriod]=useState(task?(task.from.slice(0,7)===task.to.slice(0,7)?task.from.slice(0,7):task.from+"～"+task.to):state.sandboxClock.slice(0,7)),[recordDate,setRecordDate]=useState(task?.recordDate||state.sandboxClock);
  const [periodFrom,setFrom]=useState(task?.from||state.sandboxClock.slice(0,7)+"-01"),[periodTo,setTo]=useState(task?.to||state.sandboxClock);
  const [income,setIncome]=useState(String(original?.sourceAmount??'')),[cost,setCost]=useState(String(original?.deductionsU??0)),[proof,setProof]=useState<BusinessFile|undefined>(original?.proofFile),[note,setNote]=useState(original?.note||''),[sourceId,setSourceId]=useState('');
  const assetId=offerings.find(o=>o.id===offeringId)?.assetId,net=Number(income)-Number(cost);
  const sources=state.rentReports.filter(r=>r.assetId===assetId&&r.period===period&&r.amountBasis==='property-net-v1'&&r.sourceReportId===r.id);
  const selectSource=(id:string)=>{setSourceId(id);const r=sources.find(r=>r.id===id);if(r){setIncome(String(r.sourceAmount));setCost(String(r.deductionsU));setRecordDate(r.recordDate);setFrom(r.periodFrom!);setTo(r.periodTo!);setProof(r.proofFile);}};
  const upload=async(file?:File)=>{if(!file)return;const bytes=new Uint8Array(await file.slice(0,5).arrayBuffer());if(!/\.pdf$/i.test(file.name)||new TextDecoder().decode(bytes)!=='%PDF-'){setProof(undefined);toast('请上传有效的 PDF 收益证明');return;}setProof({id:`FILE-${Date.now()}`,name:file.name,category:'收益依据',status:demoHostEnabled()?'可引用':'待扫描',version:1});};
  const reject=(reason:string)=>{setState(s=>auditRejectedAttempt(s,'收益与分配',offeringId,'保存租金上报',reason));toast(reason);};
  const save=()=>{if(!income.trim()||!cost.trim())return reject('请填写租金收入和费用扣项');if(!proof)return reject('请上传实际租金收入证明 PDF');const input={offeringId,period,recordDate,periodFrom,periodTo,sourceAmount:Number(income),sourceCurrency:'USDT',deductionsU:Number(cost),sourceReportId:sourceId||undefined,proofFile:proof,note,at:new Date().toISOString()};const apply=(s:AppState)=>original?revisePendingRentReport(s,original,input):createRentReport(s,input);const r=apply(state);if(r.error)return reject(r.error);setState(s=>{const result=apply(s);queueMicrotask(()=>{toast(result.error||'物业租金已上报；核对证明后确认');if(result.changed){const report=result.state.rentReports.find(r=>r.offeringId===offeringId&&r.period===period);if(report&&onCreated)onCreated(report.offeringId);else close();}});return result.state;});};
  return <div className="create-form"><div className="info-bar">录入整个物业本期实际收入及费用，不要先乘发行比例。实际应分＝物业净收益×登记日有效合同绝对比例。</div>
    <label className="field"><span>适用房地产发行期次 *</span><select disabled={!!preferredOfferingId} value={offeringId} onChange={e=>{setOfferingId(e.target.value);setSourceId('');}}>{offerings.map(o=><option key={o.id} value={o.id}>{state.assets.find(a=>a.id===o.assetId)?.name} · {o.id}</option>)}</select></label>
    <label className="field"><span>收益周期 *</span><input value={period} onChange={e=>{setPeriod(e.target.value);setSourceId('');}} readOnly={!!task} placeholder="YYYY-MM 或合同起止期间"/></label>
    <div className="fields two"><label className="field"><span>收益期间开始 *</span><input type="date" readOnly={!!original} value={periodFrom} onChange={e=>setFrom(e.target.value)}/></label><label className="field"><span>收益期间结束 *</span><input type="date" readOnly={!!original} value={periodTo} onChange={e=>setTo(e.target.value)}/></label></div>
    <label className="field"><span>权益登记日 *</span><input type="date" readOnly={!!original} value={recordDate} onChange={e=>setRecordDate(e.target.value)}/></label>
    <label className="field"><span>同物业同期间原收益来源</span><select disabled={!!original} value={sourceId} onChange={e=>selectSource(e.target.value)}><option value="">首次上报（如已有来源必须引用）</option>{sources.map(r=><option key={r.id} value={r.id}>{r.id} · {money(r.netU)}</option>)}</select></label>
    <div className="fields two"><label className="field"><span>整个物业总租金收入（USDT）*</span><input type="number" min="0" step="0.000001" value={income} disabled={!!sourceId} onChange={e=>setIncome(e.target.value)}/></label><label className="field"><span>费用扣项（USDT）*</span><input type="number" min="0" step="0.000001" value={cost} disabled={!!sourceId} onChange={e=>setCost(e.target.value)}/></label></div>
    <PiFields rows={[["物业净收益",Number.isFinite(net)&&income!==''?money(net):'待录入'],['资产来源',assetId||'缺失'],['本期权益来源',offeringId||'缺失']]}/>
    <label className="field"><span>已有收益证明引用</span><select value={proof?.id||''} onChange={e=>setProof(state.mockEvidenceFiles.find(f=>f.id===e.target.value))}><option value="">上传 PDF 或选择合法来源</option>{state.mockEvidenceFiles.filter(f=>f.category==='收益依据').map(f=><option key={f.id} value={f.id}>{issuerBusinessText(f.name)}</option>)}</select></label>
    <label className="field"><span>实际租金收入证明 PDF *</span><input type="file" accept=".pdf" onChange={e=>void upload(e.target.files?.[0])}/><small>{proof?.name||'未选择文件'} · {proof?.status||'待核验'}</small></label>
    <label className="field"><span>必要说明</span><textarea value={note} onChange={e=>setNote(e.target.value)}/></label>
    <button className="btn primary" onClick={save}>{original?'保存修改':'保存租金上报'}</button></div>;
}
export function RentBatchForm({state,setState,close,toast,preferredReportId,onCreated}:Props) {
  const reports=state.rentReports.filter(r=>r.status==='已确认');
  const [reportId,setReportId]=useState(preferredReportId||reports[0]?.id||''),[method,setMethod]=useState<'push'|'claim'>('push');
  const report=reports.find(r=>r.id===reportId),snapshot=state.holderSnapshots.find(s=>s.offeringId===report?.offeringId&&s.recordDate===report?.recordDate);
  useEffect(()=>{if(!report||snapshot||report.recordDate>state.sandboxClock)return;setState(current=>{const r=createHolderSnapshot(current,report.offeringId,report.recordDate,new Date().toISOString());if(r.error)queueMicrotask(()=>toast(r.error!));return r.state;});},[report?.id,report?.recordDate]);
  let value:ReturnType<typeof propertyRentAllocation>|undefined,error='';
  try{if(!report?.amountBasis)throw Error('历史已确认金额保留原值；不能以不明基数再建批次');if(!snapshot)throw Error('请在本流程内准备登记日权益名册');verifyHolderSnapshot(state,snapshot);value=propertyRentAllocation(fixedInstrument(state,report.offeringId)!,snapshot.lines,report.netU);}catch(e){error=String(e);}
  const save=()=>{const r=createRentBatch(state,reportId,new Date().toISOString(),method);if(r.error){setState(s=>auditRejectedAttempt(s,'收益与分配',reportId,'创建租金分配批次',r.error!));return toast(r.error);}setState(s=>{const next=createRentBatch(s,reportId,new Date().toISOString(),method);queueMicrotask(()=>{toast(next.error||'租金批次已计算，待核对确认');if(next.changed){const batch=next.state.distributions.find(b=>b.reportId===reportId);if(batch&&onCreated)onCreated(batch.id);else close();}});return next.state;});};
  return <div className="create-form"><label className="field"><span>已确认的租金上报 *</span><select disabled={!!preferredReportId} value={reportId} onChange={e=>setReportId(e.target.value)}>{reports.map(r=><option key={r.id} value={r.id}>{r.id} · {r.offeringId} · {r.period}</option>)}</select></label>
    <p className="body-copy">登记日 {report?.recordDate||'未记录'} · 快照 {snapshot?.id||'缺失'} · 物业源 {report?.sourceReportId||'历史待核实'}<br/>六位精度，按余数从大到小、同余数按持有人ID分配微USDT尾差。</p>
    {report&&!snapshot&&<button className="btn secondary" disabled={report.recordDate>state.sandboxClock} onClick={()=>setState(current=>{if(report.recordDate>current.sandboxClock){queueMicrotask(()=>toast('登记日尚未到达'));return current;}const result=createHolderSnapshot(current,report.offeringId,report.recordDate,new Date().toISOString());queueMicrotask(()=>toast(result.error||'登记日权益名册已准备，请核对试算'));return result.state;})}>准备登记日权益名册</button>}
    {state.distributions.find(b=>b.reportId===reportId)&&<button className="btn secondary" onClick={()=>onCreated?.(state.distributions.find(b=>b.reportId===reportId)!.id)}>继续原分配批次</button>}
    {error&&<div className="banner warning">{error}</div>}{value&&<><PiFields rows={[["物业净收益",money(report!.netU)],['有效绝对参与比例',value.ratioPercent+'%'],['本次实际应分',money(value.gross)],['未归属本期余额',money(value.remaining)+'（跨期合计另核）']]}/>{value.items.map(l=><div className="split-row" key={l.holderId}><span>{l.holderId}<small>{l.basis} {rightsUnit(fixedInstrument(state,report!.offeringId))}</small></span><b>{money(l.amount)}</b></div>)}</>}
    <label className="field"><span>本批支付安排 *</span><select value={method} onChange={e=>setMethod(e.target.value as 'push'|'claim')}><option value="push">直接支付</option><option value="claim">投资者领取</option></select></label>
    <button className="btn primary" onClick={save}>创建分配批次</button></div>;
}
