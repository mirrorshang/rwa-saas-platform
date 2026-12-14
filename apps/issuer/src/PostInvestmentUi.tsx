import type { ReactNode } from 'react';
import {issuerStatus} from './issuerStatus';
import { issuerDate,issuerBusinessText } from './issuerPresentation';

export function PiHeader({title,description,children}:{title:string;description:string;children?:ReactNode}) {
  return <div className="page-header"><div><h1>{title}</h1><p>{description}</p></div><div className="control-row">{children}</div></div>;
}
export function PiFields({rows}:{rows:[string,ReactNode][]}) {
  return <div className="detail-grid pi-fields">{rows.map(([label,value])=><span key={label}><small>{label}</small><b>{typeof value==='string'?issuerBusinessText(/状态|进度/.test(label)?issuerStatus('general',value):value):value ?? '待核实（缺少来源）'}</b></span>)}</div>;
}
export function PiSection({title,children}:{title:string;children:ReactNode}) { return <section className="drawer-section"><h3>{title}</h3>{children}</section>; }
export function PiRef({value,toast}:{value?:string;toast:(s:string)=>void}) {
  if(!value)return <span>未记录</span>;
  return <span className="pi-ref"><span title={value}>{value.length>30?value.slice(0,14)+'…'+value.slice(-10):value}</span><button type="button" aria-label={`复制 ${value}`} title="复制完整引用" onClick={e=>{e.stopPropagation();if(!navigator.clipboard?.writeText){toast('当前浏览器无法复制，请展开完整引用');return;}void navigator.clipboard.writeText(value).then(()=>toast('完整引用已复制')).catch(()=>toast('复制失败，请展开完整引用'));}}>复制</button><details onClick={e=>e.stopPropagation()}><summary>完整值</summary><code>{value}</code></details></span>;
}
export function PiEmpty({text='没有匹配记录，请调整查询条件。'}:{text?:string}) { return <div className="empty"><h3>暂无匹配数据</h3><p>{text}</p></div>; }
export function PiTime({value}:{value?:string}) { return <time>{issuerDate(value)}{value && <small>UTC+8</small>}</time>; }
