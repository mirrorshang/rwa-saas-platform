import type {Instrument} from './data.ts';
import {actual365MonthlyInterest} from './actual365.ts';
export type ContractRow={key:string;kind:'rent'|'interest'|'principal'|'review';from:string;to:string;recordDate:string;dueDate:string};
const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export const nextDay=(s:string,n=1)=>new Date(Date.parse(s+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const last=(y:number,m:number)=>new Date(Date.UTC(y,m+1,0)).getUTCDate();
export function shiftMonths(s:string,n:number,day?:number,end=false){
 const d=new Date(s+'T00:00:00Z'),a=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1));
 a.setUTCDate(end?last(a.getUTCFullYear(),a.getUTCMonth()):Math.min(day??d.getUTCDate(),last(a.getUTCFullYear(),a.getUTCMonth())));return a.toISOString().slice(0,10);
}
export function contractPlan(ins:Pick<Instrument,'type'|'terms'>):{rows:ContractRow[];issue?:string}{
 const t=ins.terms||{},s=(k:string)=>String(t[k]??''),rows:ContractRow[]=[],bad=(reason='需要核对合同日期及固定履约依据')=>({rows:[] as ContractRow[],issue:reason});
 if(ins.type==='债权'){
  if(!valid(s('startDate'))||!valid(s('maturityDate'))||s('startDate')>=s('maturityDate')||s('frequency')!=='每月付息'||s('repayment')!=='到期一次还本金'||s('interestMethod')!=='Actual/365 Fixed')return bad();
  let period=s('startDate').slice(0,7);for(let i=0;period<=s('maturityDate').slice(0,7)&&i<600;i++,period=shiftMonths(period+'-01',1).slice(0,7)){
   const a=actual365MonthlyInterest({principal:1,annualRate:Number(t.annualRate),period,startDate:s('startDate'),maturityDate:s('maturityDate')});
   if(a.days>0)rows.push({key:period,kind:'interest',from:a.from,to:a.to,recordDate:nextDay(a.to,-1),dueDate:a.to});
  }
  rows.push({key:'principal',kind:'principal',from:s('startDate'),to:s('maturityDate'),recordDate:s('maturityDate'),dueDate:s('maturityDate')});return {rows};
 }
 if(ins.type==='股权'){
  if(s('reviewReminder')!=='是')return {rows};const months=({每月:1,每季度:3,每半年:6,每年:12} as Record<string,number>)[s('reviewFrequency')];
  if(!months||!valid(s('firstReviewDate')))return bad('请核对审议周期及首次提醒日期；提醒不构成分红承诺');
  for(let i=0;i<24;i++){const date=shiftMonths(s('firstReviewDate'),i*months);rows.push({key:date,kind:'review',from:date,to:date,recordDate:'',dueDate:date});}return {rows};
 }
 if(Number(t.fulfillmentSchema)!==1)return bad();
 const months=({每月:1,每季度:3,每半年:6,每年:12} as Record<string,number>)[s('frequency')];
 if(!months||!['startDate','maturityDate','firstPeriodFrom','firstPeriodTo','firstPaymentDate'].every(k=>valid(s(k)))||s('recordDateRule')!=='收益期间最后一天'||!['月末','固定日'].includes(s('paymentDateRule')))return bad();
 if(s('firstPeriodFrom')!==s('startDate')||s('firstPeriodTo')<s('firstPeriodFrom')||s('firstPeriodTo')>s('maturityDate')||s('firstPaymentDate')<=s('firstPeriodTo'))return bad('首期收益期间、权益期限与首次发放日不一致，请核对合同');
 const anchor=new Date(s('firstPeriodTo')+'T00:00:00Z'),periodEnd=anchor.getUTCDate()===last(anchor.getUTCFullYear(),anchor.getUTCMonth());
 const day=Number(t.paymentDay||s('firstPaymentDate').slice(8));if(!Number.isInteger(day)||day<1||day>31)return bad();
 if(shiftMonths(s('firstPaymentDate'),0,day,s('paymentDateRule')==='月末')!==s('firstPaymentDate'))return bad('首次发放日期与固定日或月末规则不一致');
 let from=s('firstPeriodFrom');
 for(let i=0;i<600&&from<=s('maturityDate');i++){
  const end=shiftMonths(s('firstPeriodTo'),i*months,undefined,periodEnd),to=end>s('maturityDate')?s('maturityDate'):end,dueDate=shiftMonths(s('firstPaymentDate'),i*months,day,s('paymentDateRule')==='月末');
  if(dueDate<=to)return bad('合同发放日不得早于收益期间结束');
  if(dueDate>s('maturityDate')&&s('allowFinalSettlement')!=='是')return bad('最后一期发放在到期后，请核对合同是否允许最后结算');
  rows.push({key:from+'/'+to,kind:'rent',from,to,recordDate:to,dueDate});from=nextDay(to);
 }
 if(from<=s('maturityDate'))return bad('合同期次超过可预览范围，请核对期限');return {rows};
}
export function fulfillmentTermIssues(ins:Pick<Instrument,'type'|'terms'>):string[]{
 if(ins.type==='收益参与权'&&Number(ins.terms?.fulfillmentSchema)!==1)return [];
 if(ins.type==='股权'&&ins.terms?.reviewReminder!=='是')return [];
 const p=contractPlan(ins);return p.issue?[p.issue]:[];
}
