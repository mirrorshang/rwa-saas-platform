import test from 'node:test';
import assert from 'node:assert/strict';
import {contractPlan} from './fulfillmentTerms.ts';
const ins={type:'收益参与权',terms:{fulfillmentSchema:1,frequency:'每季度',startDate:'2027-11-15',maturityDate:'2028-06-20',firstPeriodFrom:'2027-11-15',firstPeriodTo:'2028-01-31',firstPaymentDate:'2028-02-29',paymentDateRule:'月末',recordDateRule:'收益期间最后一天',allowFinalSettlement:'是'}};
test('固定合同季度日程保持月末、跨年闰年及首末短期；允许到期后最后结算',()=>{
 const p=contractPlan(ins);assert.equal(p.issue,undefined);
 assert.deepEqual(p.rows.map(r=>[r.from,r.to,r.recordDate,r.dueDate]),[['2027-11-15','2028-01-31','2028-01-31','2028-02-29'],['2028-02-01','2028-04-30','2028-04-30','2028-05-31'],['2028-05-01','2028-06-20','2028-06-20','2028-08-31']]);
});
test('旧合同缺日期不能猜测，固定日经过短月后恢复锚点',()=>{
 assert.match(contractPlan({type:'收益参与权',terms:{frequency:'每月'}}).issue,/核对合同/);
 const p=contractPlan({...ins,terms:{...ins.terms,frequency:'每月',startDate:'2028-01-01',maturityDate:'2028-03-31',firstPeriodFrom:'2028-01-01',firstPeriodTo:'2028-01-31',firstPaymentDate:'2028-02-29',paymentDateRule:'固定日',paymentDay:31}});
 assert.deepEqual(p.rows.map(r=>r.dueDate),['2028-02-29','2028-03-31','2028-04-30']);
});
