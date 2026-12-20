import { useState } from 'react';
import type { AppState, Offering } from './data';
import { effectiveOfferingEnd, effectiveOfferingPhase, offeringCompletionIssues, offeringIsPaused, offeringPhaseLabels, transitionOffering } from './offeringLifecycle';
import { retryFailedSandboxIssuance, resolveSandboxIssuance } from './issuerModule02';
import { issuerBusinessText, issuerDate } from './issuerPresentation';
import { receiptView, refundView } from './fundsView';

export function OfferingLifecycleActions({state,offering:o,setState,toast,go}:{state:AppState;offering:Offering;setState:React.Dispatch<React.SetStateAction<AppState>>;toast:(s:string)=>void;go:(m:'investors'|'revenue',tab:string)=>void}) {
  const [action,setAction]=useState<Parameters<typeof transitionOffering>[2]>();
  const [reason,setReason]=useState(''),[end,setEnd]=useState(effectiveOfferingEnd(o));
  const phase=effectiveOfferingPhase(o),paused=offeringIsPaused(o),task=state.issuanceTasks.find(t=>t.offeringId===o.id);
  const issues=phase==='Settling'?offeringCompletionIssues(state,o.id):[];
  const run=()=>{if(!action)return;const input={reason,actor:'当前Sandbox企业管理员',at:`${state.sandboxClock}T12:00:00+08:00`,end};setState(s=>{const r=transitionOffering(s,o.id,action,input);queueMicrotask(()=>{toast(r.error||'本期操作已记录，原业务与快照保留');if(!r.error){setAction(undefined);setReason('');}});return r.state;});};
  if(phase==='Draft')return null;
  return <section className="section lifecycle-actions"><h3>发行进度与操作</h3><p><strong>{offeringPhaseLabels[phase]}</strong> · {o.withdrawnAt?'已安全撤回，保留历史':'仅表示本期发行进度，不代表底层资产履约结束'}</p>
    {o.effectiveEnd&&<p>当前有效截止：{o.effectiveEnd}（UTC+8）；原确认截止：{o.end}</p>}
    {o.pause&&<p role="status">{paused?'已暂停':'暂停已解除'} · 来源：{o.pause.source==='system'?'系统风险控制':'企业操作'} · {issuerBusinessText(o.pause.reason)} · {issuerDate(o.pause.at)}{o.pause.resolvedAt&&`；恢复于${issuerDate(o.pause.resolvedAt)}`}</p>}
    {phase==='Confirmed'&&task&&<><p>原任务 {task.id} · {task.status==='Unknown'?'结果待核实':task.status} · 尝试 {task.attempts||1}</p>{task.status==='失败'&&<button className="btn secondary" onClick={()=>setState(s=>{const r=retryFailedSandboxIssuance(s,o.id,new Date().toISOString());queueMicrotask(()=>toast(r.error||'已重试原发行任务'));return r.state;})}>重试原发行任务</button>}{task.status==='Unknown'&&<button className="btn secondary" onClick={()=>setState(s=>{const r=resolveSandboxIssuance(s,o.id,'unknown',new Date().toISOString());queueMicrotask(()=>toast(r.error||'已查询原任务，结果仍待核实；未创建新任务'));return r.state;})}>查询原发行任务</button>}</>}
    <div className="control-row">
      {['Published','Active'].includes(phase)&&<button className="btn secondary" onClick={()=>setAction('deadline')}>调整认购截止时间</button>}
      {phase==='Active'&&!paused&&<button className="btn secondary" onClick={()=>setAction('pause')}>暂停认购</button>}
      {phase==='Active'&&paused&&<button className="btn secondary" disabled={o.pause?.source==='system'} onClick={()=>setAction('resume')}>{o.pause?.source==='system'?'等待系统风险解除':'恢复认购'}</button>}
      {phase==='Active'&&<button className="btn secondary" onClick={()=>setAction('end')}>结束认购</button>}
      {['Confirmed','Published'].includes(phase)&&<button className="btn secondary" onClick={()=>setAction('withdraw')}>安全撤回本期发行</button>}
      {phase==='Ended'&&!o.withdrawnAt&&<button className="btn primary" onClick={()=>setAction('settle')}>核对并进入结算</button>}
      {phase==='Settling'&&<button className="btn primary" disabled={issues.length>0} onClick={()=>setAction('complete')}>核对并完成本期发行</button>}
      {['Ended','Settling','Completed'].includes(phase)&&<button className="btn secondary" onClick={()=>go('investors','认购订单')}>查看本期订单进度</button>}
      {phase==='Completed'&&<><button className="btn secondary" onClick={()=>go('investors','持有人管理')}>查看持有人</button><button className="btn secondary" onClick={()=>go('revenue','存续管理')}>进入存续业务</button></>}
    </div>
    {phase==='Settling'&&<><p>以下按原订单及原交易核对，企业无需领取或手工确认到账。</p>{state.orders.filter(order=>order.offeringId===o.id).map(order=>{const p=state.payments.find(p=>p.orderId===order.id),v=p&&receiptView(state,p);return <p key={order.id}>{order.id} · 付款{p?.status||'未付款'} · 托管{v?.escrowStatus||'待核实'} · 配售{v?.allocationStatus||'待核实'} · 登记{v?.registrationStatus||'待核实'} · 交付{v?.mintStatus||'待核实'} · 企业到账{v?.receivedAmountMinor?`${v.receivedAmountMinor/1e6} USDT`:'待核实'} · 退款{p?refundView(p).status:'无'}</p>})}{issues.map(v=><p className="banner warning" key={v}>{v}</p>)}</>}
    {action&&<div role="dialog" aria-label="本期发行操作确认" className="card p-5"><h4>确认本期操作</h4>{action==='deadline'&&<label className="field"><span>新认购截止日期（UTC+8）</span><input type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label>}<label className="field"><span>操作原因</span><textarea value={reason} onChange={e=>setReason(e.target.value)}/></label><p>仅记录本期操作，不改写原确认及发布快照。</p><button className="btn secondary" onClick={()=>setAction(undefined)}>取消本期操作</button><button className="btn primary" disabled={!reason.trim()} onClick={run}>确认本期操作</button></div>}
    {!!o.lifecycleHistory?.length&&<div><h4>本期变更记录</h4>{o.lifecycleHistory.map((h,i)=><p key={i}>{issuerDate(h.at)} · {issuerBusinessText(h.actor)} · {h.before} → {h.after} · {issuerBusinessText(h.reason)}</p>)}</div>}
  </section>;
}
