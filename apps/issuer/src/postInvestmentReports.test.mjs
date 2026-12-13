import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { appendFinalClosureScenarios } from './finalClosureScenarios.ts';
import { reportProjection,reportCsvRows } from './postInvestmentReports.ts';
const metric=(v,key)=>v.metrics.find(m=>m.key===key).value;
test('报表复用完整权威资金109000/97000/93000/14000/2000/17000，不含草稿负价目标',()=>{
  const s=appendFinalClosureScenarios(acceptanceSandbox()),v=reportProjection(s,{},'2026-12-13T00:00:00Z');
  assert.deepEqual(['escrow','allocated','received','pending','refund','external'].map(k=>metric(v,k)),[109000,97000,93000,14000,2000,17000]);
  const before=metric(v,'target');s.offerings.find(o=>o.id==='FCO-BLOCKED').tokens=999999999;assert.equal(metric(reportProjection(s,{}),'target'),before);
  const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal);s.payments.push({...structuredClone(p),id:'OBS-DUP'});assert.equal(metric(reportProjection(s,{}),'escrow'),109000);
});
test('资产/期次与日期范围联动，当前本金不被期间滤掉，空对象与空期间区分',()=>{
  const s=acceptanceSandbox();let v=reportProjection(s,{offeringId:'SBO-DEBT-B'});
  assert.equal(metric(v,'assets'),1);assert.equal(metric(v,'debt'),0);assert.equal(metric(v,'external'),undefined);
  v=reportProjection(s,{offeringId:'SBO-DEBT-B',from:'2030-01-01',to:'2030-01-31'});assert.equal(metric(v,'received'),0);assert.equal(metric(v,'pending'),0);assert.equal(metric(v,'debt'),0);assert.equal(v.empty,false);
  assert.equal(reportProjection(s,{assetId:'MISSING'}).empty,true);
  const rows=reportCsvRows(v);assert.equal(rows.length,v.metrics.length+v.funnel.length+v.categories.length+1);
});
test('筛选前核对全租户冲突，漏斗用唯一订单，不受重复持有人行数冒增',()=>{
  const s=acceptanceSandbox();const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal),o=s.orders.find(o=>o.id===p.orderId);const before=reportProjection(s,{offeringId:o.offeringId});
  s.payments.push({...structuredClone(p),id:'CONFLICT',orderId:s.orders.find(order=>order.offeringId!==o.offeringId).id});
  const v=reportProjection(s,{offeringId:o.offeringId});assert.ok(v.issues.some(i=>i.includes('冲突')));assert.ok(metric(v,'escrow')<metric(before,'escrow'));
  const cohort=reportProjection(acceptanceSandbox(),{});s.holders.push({...s.holders[0],id:'HOLDER-DUP'});assert.equal(reportProjection(s,{}).funnel[0].value,cohort.funnel[0].value);
});
