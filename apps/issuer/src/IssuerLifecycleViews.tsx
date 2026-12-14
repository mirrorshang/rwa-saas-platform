import {issuerStatus} from './issuerStatus';
import {issuerBusinessText} from './issuerPresentation';
import {useState,type ReactNode} from 'react';
import type {AppState,Distribution} from './data';
import {lifecycleView,debtPrincipalView} from './postInvestmentLifecycle';
import {fixedInstrument,rightsUnit} from './postInvestmentPresentation';
import {effectiveOfferingPhase,effectiveOfferingEnd,offeringPhaseLabels,offeringIsPaused} from './offeringLifecycle';
import {PiEmpty,PiFields,PiSection,PiTime} from './PostInvestmentUi';
import {issuerDate} from './issuerPresentation';
import {holderRightsHistory} from './holderHistory';
import {holderExportRows} from './holderExport';
import {fundsSummary} from './fundsSummary';
import {holderOutstanding,orderProgress} from './projectCentered';
import {saveRows} from './IssuerOrderViews';
import {confirmRentReport} from './issuerModule04';
import {OfferingReviewSummary} from './OfferingReviewSummary';
const money=(n?:number)=>n===undefined?'待核实':n.toLocaleString('zh-CN',{maximumFractionDigits:6})+' USDT';
type Surface={type:string;id?:string;focus?:string;eventId?:string};
type Props={state:AppState;setDrawer:(d:Surface|null)=>void};
function LifecycleFacts({state,id}:{state:AppState;id:string}){
 const v=lifecycleView(state,id);if(!v)return <PiEmpty text="项目不存在、无权访问或尚无运营记录。"/>;const {ins,holders,debt,offering}=v;
 const reports=state.rentReports.filter(r=>r.offeringId===id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));const dividend=v.batches.find(b=>b.equityDividend);
 return <><PiFields rows={[["认购状态",offeringPhaseLabels[effectiveOfferingPhase(offering)]+(offeringIsPaused(offering)?' · 已暂停':'')],['履约状态',v.status],['有效持有人',new Set(holders.filter(h=>h.registration==='登记有效').map(h=>h.investorId)).size+' 人'],['下一项待办',v.next]]}/>
 {debt?<PiFields rows={[["实际登记本金",money(debt.registered)],['实际已偿本金',money(debt.paid)],['实际未偿本金',money(debt.outstanding)],['授权本金（参考）',money(debt.authorized)],['合同利率 / 周期',String(ins.terms?.annualRate??'待核实')+'% / '+(ins.terms?.frequency||'未记录')],['起息 / 到期',String(ins.terms?.startDate||'未记录')+' / '+(ins.terms?.maturityDate||'未记录')]]}/>:ins.type==='收益参与权'?<PiFields rows={[["合同分配周期",String(ins.terms?.frequency||'未记录')],['有效绝对参与比例',holders.filter(h=>h.registration==='登记有效').reduce((n,h)=>n+h.rights,0)+' '+rightsUnit(ins)],['最近实际净收益',reports[0]?money(reports[0].netU):'暂无上报'],['最近收益期间',reports[0]?.period||'未记录']]}/>:<PiFields rows={[["有效登记股份",holders.filter(h=>h.registration==='登记有效').reduce((n,h)=>n+h.rights,0)+' 股'],['最近决议',dividend?.equityDividend?.title||'暂无决议'],['批准金额 / 平台应分',dividend?money(dividend.equityDividend!.approvedMicroU/1e6)+' / '+money(dividend.gross):'—']]}/>}
 {debt?.issue&&<p className="banner warning">{debt.issue}</p>}<p className="body-copy">最近业务事件：{v.latest?v.latest.text+' · '+issuerDate(v.latest.at):'暂无已记录事件'}</p></>;
}
export {ProjectCards as LifecycleCards,ProjectDetail as LifecycleDetail} from './ProjectOperationsViews';
export function MaturitySummary({state}: {state:AppState}) {
  const offerings=state.offerings.filter(o=>lifecycleView(state,o.id));
  return <div className="card table-card"><div className="table-wrap"><table><thead><tr><th>权益 / 期次</th><th>处理范围</th><th>到期日</th><th>实际登记本金</th><th>实际已偿</th><th>实际未偿</th><th>履约 / Token</th></tr></thead><tbody>{offerings.map(o=>{const i=fixedInstrument(state,o.id),v=lifecycleView(state,o.id)!,d=i?.type==='债权'?debtPrincipalView(state,o.id):undefined;return <tr key={o.id}><td>{issuerBusinessText(o.name)}<small>{i?.type}</small></td><td>{d?'本期平台有效登记本金':'按已有合同终止义务；未新增强制退出'}</td><td>{String(i?.terms?.maturityDate||'未设置')}</td><td>{d?money(d.registered):'不适用'}</td><td>{d?money(d.paid):'不适用'}</td><td>{d?money(d.outstanding):'不适用'}</td><td>{issuerStatus('general',v.status)}<small>{d?.issue|| (state.debtCompletions.some(c=>c.offeringId===o.id)?'本期清偿及Token处置已完成':'依现有义务核对')}</small></td></tr>;})}</tbody></table></div><p className="body-copy p-5">未发行授权额度不是投资者债务；发行容量独立核对。平台本金为零不代表底层借款合同已全部偿清。</p></div>;
}
export function DistributionBasis({state,batch}:{state:AppState;batch:Distribution}) {
  const ins=fixedInstrument(state,batch.offeringId),report=state.rentReports.find(r=>r.id===batch.reportId);
  const ids=batch.equityDividend?.snapshotIds||[batch.holderSnapshotId];
  return <><PiSection title="来源及计算依据"><PiFields rows={[["业务类型",batch.eventType||'历史类型待核实'],['权益版本',`${batch.instrumentId||'未记录'} / ${ins?.version||'待核实'}`],['业务期间 / 登记日',`${batch.period} / ${batch.recordDate}`],['来源',batch.reportId||batch.interestEventId||batch.debtScheduleId||batch.equityDividend?.eventKey||'历史来源待核实']]}/>
  {report&&<PiFields rows={[["物业总收入 / 费用",`${money(report.sourceAmount)} / ${money(report.deductionsU)}`],['物业净收益',money(report.netU)],['金额范围',batch.rentBasis?'方案A：整个物业净收益 × 合同绝对有效参与比例':'历史已确认金额原样保留；金额范围待核实，不自动重算'],['绝对有效参与比例',batch.rentBasis?batch.rentBasis.ratioPercent+'%':'待核实'],['实际应分 / 未归属本期余额',batch.rentBasis?`${money(batch.gross)} / ${money(report.netU-batch.gross)}（跨期合计另核）`:`${money(batch.gross)} / 待核实`],['公式 / 尾差',batch.rentBasis?`${report.netU} × ${batch.rentBasis.ratioPercent}% = ${batch.gross} USDT；微USDT向下取整、最大余数及稳定持有人ID分配`:'沿用历史已确认依据']]} />}
  {ins?.type==='债权'&&<PiFields rows={[["实际快照本金",money(state.holderSnapshots.find(s=>s.id===batch.holderSnapshotId)?.lines.reduce((n,l)=>n+l.rights,0))],['计划参考上限本金',money(Number(ins.terms?.principal||ins.totalRights))],['本批实际应付',money(batch.gross)]]}/>}</PiSection>
  <details className="r2-evidence"><summary>冻结登记日名册及历史依据</summary><PiSection title="冻结 登记日 快照（历史值）">{ids.map(id=>{const s=state.holderSnapshots.find(s=>s.id===id);return s?<div key={id}><PiFields rows={[["快照 / 来源",`${s.id} · ${s.offeringId}`],['权益版本',s.instrumentVersion],['登记日 / 冻结时间',`${s.recordDate} / ${issuerDate(s.createdAt)} UTC+8`],['历史事件依据',s.eventEvidence?.join('、')||'未记录']]}/>{s.lines.map(l=><p className="body-copy" key={l.holderId}>{l.holderId} · {l.rights} {rightsUnit(fixedInstrument(state,s.offeringId))} · {l.tokens} Token（快照原值）</p>)}</div>:<p key={id||'missing'}>待核实：快照来源缺失</p>;})}<p className="body-copy">上述历史值不随转让、清偿或当前持仓变化。</p></PiSection></details>
  <details className="r2-evidence"><summary>实际支付与原请求</summary><PiSection title="实际支付与原请求">{state.distributionPayments.filter(p=>p.batchId===batch.id).map(p=><p key={p.id}>{p.id} · {p.holderId} · {p.intentId} · {money(p.amount)} · {issuerStatus('general',p.status)} · <PiTime value={p.at}/></p>)}{!state.distributionPayments.some(p=>p.batchId===batch.id)&&<p>尚无已记录支付回执；确认不等于已支付。</p>}</PiSection></details></>;
}
