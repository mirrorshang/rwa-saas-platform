import type {IssuerAnalytics} from './issuerAnalytics';
export const analyticsNumber=(n?:number)=>n===undefined?'待核实':n.toLocaleString('zh-CN',{maximumFractionDigits:6});
export function MoneyTrend({rows}: {rows:IssuerAnalytics['series']}) {
 const max=Math.max(1,...rows.flatMap(r=>[r.received,r.paid]));
 return <div className="closure-trend" role="img" aria-label="按实际发生月统计的企业到账和收益支付">
 <div className="closure-chart-legend"><span><i/>企业实际到账</span><span><i className="paid"/>实际支付收益</span><small>USDT · UTC+8</small></div>
 {rows.length?<div className="closure-columns">{rows.map(r=><div className="closure-column" key={r.month}><div className="closure-column-bars"><i style={{height:(r.received/max*100)+'%'}} title={r.month+' 企业实际到账 '+analyticsNumber(r.received)+' USDT'}/><i className="paid" style={{height:(r.paid/max*100)+'%'}} title={r.month+' 实际支付收益 '+analyticsNumber(r.paid)+' USDT'}/></div><b>{r.month}</b><small>{analyticsNumber(r.received)} / {analyticsNumber(r.paid)}</small></div>)}</div>:<p className="closure-empty">选定范围暂无可按时间统计的资金事件。</p>}
 <div className="closure-chart-scale">0 — {analyticsNumber(max)} USDT · 柱形按同一金额轴比较；上方数值为到账 / 支付</div></div>;
}
export function HorizontalBars({rows,unit='项'}:{rows:{label:string;value:number}[];unit?:string}){
 const max=Math.max(1,...rows.map(r=>r.value));return <div className="closure-horizontal">{rows.map(r=><div key={r.label}><span>{r.label}</span><div><i style={{width:r.value/max*100+'%'}}/></div><b>{analyticsNumber(r.value)} {unit}</b></div>)}</div>;
}
