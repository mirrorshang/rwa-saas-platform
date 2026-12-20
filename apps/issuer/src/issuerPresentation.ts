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
export function issuerBusinessText(value?: string | null): string {
  // Only format the display value. Saved documents and publication keys keep their original names.
  return (value || '未记录')
    .replace(/RWA OS|RWA Issuer/g, 'Valnori Issuer')
    .replace(/Issuer 测试控制区模拟登记/g, '发行企业登记')
    .replace(/Issuer 测试控制区/g, '发行企业')
    .replace(/不模拟真实 Gas 报价/g, '网络费仅供参考')
    .replace(/^(?:SANDBOX-CG-|DEMO-REG-).+$/, '登记编号待核实')
    .replace(/^(?:SANDBOX-KYB-|KYB-DEMO-)/, 'KYB-')
    .replace(/SANDBOX-LOAN-/g, 'LOAN-')
    .replace(/[（(](?:Sandbox|虚构物业|虚构|模拟|示例|演示|测试注入)[）)]/gi, '')
    .replace(/\b(?:Sandbox|Mock)\b[-\s]*/g, '')
    .replace(/中国 · 示例(?:地区|市)/g, '中国')
    .replace(/虚构项目，展示最新权益、发行和托管流程。无真实资金收付。/g, '项目权益和认购条件详见本期发行文件。')
    .replace(/虚构企业，仅用于原型验收/g, '企业经营情况待披露')
    .replace(/虚构(?:企业地址|法定代表人|估值机构)|测试联系人/g, '待补充')
    .replace(/测试权益/g, '权益')
    .replace(/示例市|示例[：:]?|虚构|演示|模拟|隔离测试|联测/g, '')
    .replace(/最终收口\s*·\s*(ACTIVE|PAUSED|ENDED)/g,(_,s)=>'住宅发行 · '+({ACTIVE:'认购中',PAUSED:'认购已暂停',ENDED:'认购已结束'} as Record<string,string>)[s]).replace(/收口期次 (ACTIVE|PAUSED|ENDED)/g,'当前期次')
    .replace(/[（(]\s*[）)]/g,'').replace(/Guard|守卫/g,'校验').replace(/\bAsset\b/g,'资产').replace(/\bInstrument\b/g,'权益结构').replace(/\bOffering\b/g,'本期发行').replace(/Record Date/g,'登记日').replace(/\bProject\b/g,'发行项目').replace(/\bDraft\b/g,'草稿').replace(/\bReady\b/g,'已就绪').replace(/\bActive\b/g,'使用中').replace(/\bUnknown\b/g,'待核实').trim() || '未记录';
}

// Only the built-in records use these legacy labels. User-entered names are opaque.
const legacyRecordNames = [
  /^Sandbox (?:企业 MPC 钱包|自有钱包|钱包结果待核实|澄光投资者门户|虚构出售方|外部转入持有人|特别股息决议)$/,
  /^Sandbox (?:投资者 \d{2}|收口投资者 \d+|投后投资者 PIO-[A-Z-]+-\d+)$/,
  /^演示投资者 PFO-[A-Z-]+-\d+$/,
  /^Sandbox (?:(?:股权|债权|收益参与权) · )?(?:澄光企业普通股|出租住宅|空置住宅|运营期住宅|商务办公楼|社区商铺|物流仓库|流动资金借款|设备更新借款|运营期借款|待完善借款)(?:发行项目)?$/,
  /^Sandbox SBO-(?:RE|DEBT|EQ)-[A-Z-]+ · (?:出租住宅|运营期住宅|流动资金借款|设备更新借款|运营期借款|待完善借款|新股增发|单一股东老股转让)$/,
  /^Sandbox 最终收口(?:住宅(?:发行项目)?|收益参与权| · [A-Z-]+)$/,
  /^Sandbox (?:投后 (?:PART|MULTI|FULL) (?:物业|权益)|PIO-(?:PART|MULTI-A|MULTI-B|FULL))$/,
  /^Sandbox-(?:企业注册证明|(?:权属证明|估值依据|租赁合同|出租经营资料|租约|运营资料|借款合同|债权证明|余额证明|股东名册及股本证明|章程及股份权利依据|核心协议|发行披露|风险披露|股份转让协议|出售方持股证明|转让授权|增发决议及授权|股份认购协议)-(?:SBA|SBI|SBO|FCO|PFO)-[A-Z0-9-]+|收益依据-(?:SBR-RENT|PF-RENT-PROOF|PI-RENT-PROOF)|分红决议-SB-DIV-RES)\.pdf$/,
  /^Sandbox-(?:住宅物业|写字楼|商业商铺|工业园\/仓储物流物业)-[123]\.svg$/,
];

export function issuerRecordName(value?: string | null): string {
  if (!value) return '未记录';
  if (value === '澄光资产科技有限公司（Sandbox）') return '澄光资产科技有限公司';
  if (value === '澄光资产 · 产品演示') return '澄光资产';
  if (!legacyRecordNames.some(pattern => pattern.test(value))) return value;
  return issuerBusinessText(value.replace(/^Sandbox-/, ''));
}

export function issuerFieldText(label: string, value: string): string {
  if (/名称|文件|项目$|投资者$|持有人$|权益 \/ 版本|发行企业$|收款钱包$/.test(label)) {
    return issuerRecordName(value);
  }
  return issuerBusinessText(value);
}

export function issuerImageSource(src: string) {
  if (!src.startsWith('data:image/svg+xml;charset=utf-8,')) return src;
  return src.replace(encodeURIComponent('>Sandbox · '), encodeURIComponent('>示意图 · '));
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
