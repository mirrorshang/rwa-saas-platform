import type { ReactNode } from 'react';
import {issuerStatus} from './issuerStatus';
import { issuerDate, issuerFieldText } from './issuerPresentation';

export function PiHeader({title,description,children}:{title:string;description:string;children?:ReactNode}) {
  return <div className="page-header"><div><h1>{title}</h1><p>{description}</p></div><div className="control-row">{children}</div></div>;
}
export function PiFields({rows}:{rows:[string,ReactNode][]}) {
  return <div className="detail-grid pi-fields">{rows.map(([label,value])=><span key={label}><small>{label}</small><b>{typeof value==='string'?(/状态|进度/.test(label) ? issuerStatus('general',value) : issuerFieldText(label, value)):value ?? '待核实（缺少来源）'}</b></span>)}</div>;
}
export function PiSection({title,children}:{title:string;children:ReactNode}) { return <section className="drawer-section"><h3>{title}</h3>{children}</section>; }
export { TokenReference as PiRef } from './TokenReference';
export function PiEmpty({text='没有匹配记录，请调整查询条件。'}:{text?:string}) { return <div className="empty"><h3>暂无匹配数据</h3><p>{text}</p></div>; }
export function PiTime({value}:{value?:string}) { return <time>{issuerDate(value)}{value && <small>UTC+8</small>}</time>; }
