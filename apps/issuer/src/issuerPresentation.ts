export const issuerEpoch=(value:string)=>{
 if(!/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(value))return NaN;
 const [year,month,day]=value.slice(0,10).split('-').map(Number);
 if(month<1||month>12||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())return NaN;
 const local=/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value);
 return Date.parse(local?value.replace(' ','T')+'+08:00':value);
};
const issuerInstant=issuerEpoch;
export function issuerDate(value?:string):string {
 if(!value)return '未记录';
 if(!Number.isFinite(issuerEpoch(value)))return '未记录（时间无效）';
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value+'（仅日期）';
 const d=new Date(issuerEpoch(value)+8*3600000).toISOString(),seconds=/[ T]\d{2}:\d{2}:\d{2}/.test(value);
 return d.slice(0,10)+' '+d.slice(11,seconds?19:16)+(seconds?'':'（仅分钟）');
}
export function issuerBusinessText(value?:string):string {
 return (value||'未记录').replace(/不模拟真实 Gas 报价/g,'网络费仅供演示，不代表实际Gas报价').replace(/[（(]Sandbox[）)]/g,'').replace(/Sandbox\s*/g,'').replace(/Mock\s*/g,'').replace(/最终收口\s*·\s*(ACTIVE|PAUSED|ENDED)/g,(_,s)=>'住宅发行 · '+({ACTIVE:'认购中',PAUSED:'认购已暂停',ENDED:'认购已结束'} as Record<string,string>)[s]).replace(/收口期次 (ACTIVE|PAUSED|ENDED)/g,'当前期次').replace(/模拟/g,'').replace(/[（(]\s*[）)]/g,'').replace(/Guard|守卫/g,'校验').replace(/\bAsset\b/g,'资产').replace(/\bInstrument\b/g,'权益结构').replace(/\bOffering\b/g,'本期发行').replace(/Record Date/g,'登记日').replace(/\bProject\b/g,'发行项目').replace(/\bDraft\b/g,'草稿').replace(/\bReady\b/g,'已就绪').replace(/\bActive\b/g,'使用中').replace(/\bUnknown\b/g,'待核实').trim();
}
export function issuerBusinessDay(value:string):string {
  if(/^\d{4}-\d{2}-\d{2}$/.test(value)) return Number.isFinite(issuerEpoch(value))?value:'';
  const at=issuerInstant(value);return Number.isFinite(at)?new Date(at+8*3600000).toISOString().slice(0,10):'';
}
export function csvText(rows:(string|number)[][]) {
  return '\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[\u0000-\u0020]*[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');
}
export function downloadCsv(name:string,rows:(string|number)[][]) {
  const value=csvText(rows);
  const url=URL.createObjectURL(new Blob([value],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
