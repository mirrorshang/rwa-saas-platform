import type { AppState, Instrument, RentReport } from './data.ts';

export function microAmount(amount:number) {
  const value=Number(amount.toFixed(6))*1e6;
  const micro=Math.round(value);
  if(!Number.isFinite(amount)||amount<0||!Number.isSafeInteger(micro)||micro/1e6!==amount)throw Error('金额须为非负且最多六位小数的 USDT');
  return BigInt(micro);
}
const SCALE=100000000n;
function scaled(value:number) {
  const s=Math.round(value*Number(SCALE));
  if(!Number.isSafeInteger(s)||s/Number(SCALE)!==value||value<0)throw Error('合同权益精度或来源待核实');
  return BigInt(s);
}
/** Absolute contract percentage, never percentage of the currently sold subset. */
export function propertyRentAllocation(instrument:Instrument,lines:{holderId:string;investorId:string;rights:number;tokens?:number}[],net:number) {
  const proof=instrument.files?.find(f=>f.id===instrument.mappingBasisFileId&&f.version===instrument.mappingBasisFileVersion&&f.category==='核心协议'&&f.status==='可引用');
  const rate=Number(instrument.terms?.participationRate);
  if(instrument.type!=='收益参与权'||!proof||!instrument.mappingConfirmedAt||!instrument.legalUnitsPerToken||![2,3].includes(instrument.mappingSchemaVersion||0)||!(rate>0&&rate<=100)||!(instrument.totalRights>0)||instrument.legalUnitsPerToken!==instrument.totalRights/instrument.tokenCap)throw Error('缺少已核实的合同绝对收益参与比例及固定映射');
  if(instrument.mappingSchemaVersion===3&&(rate!==instrument.totalRights||!instrument.unit.startsWith('%')))throw Error('合同百分比映射不一致');
  if(new Set(lines.map(l=>l.holderId)).size!==lines.length||lines.some(l=>!(l.rights>0)))throw Error('有效权益缺源或重复');
  const pool=microAmount(net), authorized=scaled(instrument.totalRights),contractRate=scaled(rate);
  const weights=lines.map(l=>scaled(l.rights)*contractRate),denominator=authorized*100n*SCALE;
  const sum=weights.reduce((n,w)=>n+w,0n);
  if(sum>denominator||lines.reduce((n,l)=>n+scaled(l.rights),0n)>authorized)throw Error('有效参与比例超出合同授权或100%');
  const target=pool*sum/denominator;
  const shares=weights.map(w=>pool*w/denominator);
  let remaining=target-shares.reduce((n,w)=>n+w,0n);
  const ranked=lines.map((l,i)=>({i,id:l.holderId,remainder:pool*weights[i]%denominator})).sort((a,b)=>a.remainder===b.remainder?a.id.localeCompare(b.id):a.remainder>b.remainder?-1:1);
  for(const row of ranked){if(!remaining)break;shares[row.i]++;remaining--;}
  return {gross:Number(target)/1e6,remaining:Number(pool-target)/1e6,ratioPercent:String(Number(sum*10000000000n/denominator)/100000000),
    items:lines.map((l,i)=>({holderId:l.holderId,investorId:l.investorId,basis:l.rights,amount:Number(shares[i])/1e6,status:'待确认'}))};
}
export function rentPeriod(report:Pick<RentReport,'period'|'periodFrom'|'periodTo'>) {
  const [y,m]=report.period.split('-').map(Number);
  return {from:report.periodFrom||report.period+'-01',to:report.periodTo||new Date(Date.UTC(y,m,0)).toISOString().slice(0,10)};
}
/** Check the whole property-period before selecting a single Offering. */
export function propertyRentSourceError(state:AppState,report:RentReport,batchId?:string):string|undefined {
  if(report.amountBasis!=='property-net-v1')return '历史金额范围待核实：未确认草稿须按物业净收益重新上报';
  const o=state.offerings.find(o=>o.id===report.offeringId),assetId=o?.assetId;
  if(!o||assetId!==report.assetId)return '物业来源关联不一致';
  const p=rentPeriod(report);
  const related=state.rentReports.filter(r=>r.id!==report.id&&state.offerings.find(o=>o.id===r.offeringId)?.assetId===assetId&&rentPeriod(r).from<=p.to&&rentPeriod(r).to>=p.from);
  for(const r of related){
    if(r.amountBasis!=='property-net-v1'||rentPeriod(r).from!==p.from||rentPeriod(r).to!==p.to||r.recordDate!==report.recordDate)return '同物业存在历史或重叠期间来源冲突，待核实';
    if((r.sourceReportId||r.id)!==(report.sourceReportId||report.id)||r.netU!==report.netU||r.sourceAmount!==report.sourceAmount||r.deductionsU!==report.deductionsU)return '同物业同期间必须引用同一物业收益来源';
  }
  if(state.distributions.some(b=>b.id!==batchId&&b.eventType==='租金收益'&&b.offeringId===report.offeringId&&rentPeriod(state.rentReports.find(r=>r.id===b.reportId)||{period:b.period}).from<=p.to&&rentPeriod(state.rentReports.find(r=>r.id===b.reportId)||{period:b.period}).to>=p.from&&(b.status!=='已作废'||state.distributionPayments.some(p=>p.batchId===b.id&&['已支付','Unknown'].includes(p.status)))))return '相同权益及期间已有分配或未结清付款，不能重复分配';
  try {
    let ratio=0;
    for(const r of [report,...related]){
      const off=state.offerings.find(o=>o.id===r.offeringId),snap=state.holderSnapshots.find(s=>s.offeringId===r.offeringId&&s.recordDate===r.recordDate);
      if(!snap||!off?.confirmationSnapshot)return '同物业各适用期次缺少固定权益快照';
      const value=propertyRentAllocation(off.confirmationSnapshot.instrument,snap.lines,r.netU);ratio+=Number(value.ratioPercent);
    }
    if(ratio>100)return '同物业各期次有效参与比例合计超过100%';
  } catch(e){return String(e);}
}
