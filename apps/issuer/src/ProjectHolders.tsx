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
import {holderOutstanding,deliveryIssues} from './projectCentered';
import {saveRows} from './IssuerOrderViews';
import {confirmRentReport} from './issuerModule04';
import {OfferingReviewSummary} from './OfferingReviewSummary';
const money=(n?:number)=>n===undefined?'待核实':n.toLocaleString('zh-CN',{maximumFractionDigits:6})+' USDT';
type Surface={type:string;id?:string;focus?:string;eventId?:string};
type Props={state:AppState;setDrawer:(d:Surface|null)=>void};
export function ProjectHolders({state,id,setDrawer}:Props&{id:string}){
 const issues=deliveryIssues(state);
 const [mode,setMode]=useState('当前有效登记'),[search,setSearch]=useState(''),[snapshotId,setSnapshot]=useState('');const ins=fixedInstrument(state,id),snapshots=state.holderSnapshots.filter(s=>s.offeringId===id),snap=snapshots.find(s=>s.id===snapshotId),all=state.holders.filter(h=>h.offeringId===id),rows=all.filter(h=>(mode==='历史登记'||h.registration==='登记有效')&&(h.id+h.investorId+(state.investors.find(i=>i.id===h.investorId)?.name||'')).toLowerCase().includes(search.toLowerCase()));
 return <><div className="r2-toolbar"><label>名册范围<select value={mode} onChange={e=>setMode(e.target.value)}>{['当前有效登记','历史登记','冻结登记日名册'].map(m=><option key={m}>{m}</option>)}</select></label><input aria-label="查询项目持有人" value={search} onChange={e=>setSearch(e.target.value)} placeholder="脱敏持有人、登记或投资者编号"/>{mode==='冻结登记日名册'?<select aria-label="已冻结名册" value={snapshotId} onChange={e=>setSnapshot(e.target.value)}><option value="">选择已冻结登记日</option>{snapshots.map(s=><option key={s.id} value={s.id}>{s.recordDate} · {s.id}</option>)}</select>:<button className="btn secondary" onClick={()=>saveRows('本期名册-当前筛选.csv',ins?.type==='债权'?holderExportRows(state,rows).map((r,i)=>[...r,i===0?'实际未偿本金USDT':holderOutstanding(state,rows[i-1])??'待核实']):holderExportRows(state,rows))}>导出当前范围 CSV</button>}</div>
 {mode==='冻结登记日名册'?snap?<><PiFields rows={[["快照编号",snap.id],['登记日',snap.recordDate],['冻结时间',issuerDate(snap.createdAt)],['固定权益版本',snap.instrumentVersion]]}/><p className="body-copy">历史原值独立于当前持仓，不重算或重建。</p><table><thead><tr><th>登记编号</th><th>权益</th><th>Token原值</th></tr></thead><tbody>{snap.lines.filter(l=>(l.holderId+l.investorId).toLowerCase().includes(search.toLowerCase())).map(l=><tr key={l.holderId}><td>{l.holderId}</td><td>{l.rights} {rightsUnit(ins)}</td><td>{l.tokens}</td></tr>)}</tbody></table><button className="btn secondary" onClick={()=>saveRows('冻结名册-'+snap.id+'.csv',[['快照编号','发行项目','登记日','登记编号','投资者编号','历史权益','单位','历史Token'],...snap.lines.filter(l=>(l.holderId+l.investorId).toLowerCase().includes(search.toLowerCase())).map(l=>[snap.id,id,snap.recordDate,l.holderId,l.investorId,l.rights,rightsUnit(ins),l.tokens])])}>导出当前冻结名册</button></>:<PiEmpty text="请选择已存在的冻结名册；此页不创建历史快照。"/>:<><PiFields rows={[["当前范围持有人人数",new Set(rows.map(h=>h.investorId)).size],['登记权益合计',rows.reduce((n,h)=>n+h.rights,0)+' '+rightsUnit(ins)],['Token 数量（独立口径）',rows.some(h=>issues.has(h.orderId))?'待核实':rows.reduce((n,h)=>n+h.tokens,0)]]}/><div className="table-wrap"><table><thead><tr><th>持有人 / 登记编号</th><th>{ins?.type==='债权'?'登记本金 / 实际未偿':'登记权益'}</th><th>Token数量</th><th>最近变动</th><th>需关注事项</th></tr></thead><tbody>{rows.map(h=><tr key={h.id} onClick={()=>setDrawer({type:'holder-detail',id:h.id})}><td>{issuerBusinessText(state.investors.find(i=>i.id===h.investorId)?.name||h.investorId)}<small>{h.id}</small></td><td>{h.rights} {rightsUnit(ins)}{ins?.type==='债权'&&<small>实际未偿 {money(holderOutstanding(state,h))}</small>}</td><td>{issues.has(h.orderId)?'待核实':h.tokens}</td><td>{issuerDate(holderRightsHistory(state,h).entries.at(-1)?.at||h.settledAt||h.effectiveAt)}</td><td>{issues.get(h.orderId)||holderRightsHistory(state,h).reason||(['一致','已核对'].includes(h.reconciliation)?'—':h.reconciliation)||'待核实'}</td></tr>)}</tbody></table>{!rows.length&&<PiEmpty/>}</div></>}
 </>;
}
