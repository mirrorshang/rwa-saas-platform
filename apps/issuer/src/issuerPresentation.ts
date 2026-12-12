export function issuerDate(value?:string):string {
  if(!value) return '未记录';
  if(/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const at=Date.parse(value);return Number.isFinite(at)?new Date(at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):value;
}
export function issuerBusinessText(value:string):string {
  return value.replace(/\bAsset\b/g,'资产').replace(/\bInstrument\b/g,'权益结构').replace(/\bOffering\b/g,'本期发行').replace(/\bProject\b/g,'发行项目').replace(/\bReady\b/g,'资料就绪').replace(/\bActive\b/g,'使用中').replace(/\bMock\b/g,'模拟');
}
export function issuerBusinessDay(value:string):string {
  if(/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const at=Date.parse(value);return Number.isFinite(at)?new Date(at+8*3600000).toISOString().slice(0,10):'';
}
export function downloadCsv(name:string,rows:(string|number)[][]) {
  const value='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([value],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
