import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { emptyState } from './data.ts';
import { createDebtSchedule } from './issuerModule05.ts';
import { createDebtInterestBatch,confirmDebtBatch } from './issuerModule05.ts';
import { createHolderSnapshot } from './issuerModule03.ts';
import { reportProjection } from './postInvestmentReports.ts';
import { recordBusinessChanges,operationLogRows,auditRejectedAttempt } from './businessAudit.ts';
import { serializeIssuerState,parseIssuerState } from './issuerModule01.ts';
test('真实提交的计划操作写入一次、刷新保留；初始化与纯浏览不补历史',()=>{
  const before=acceptanceSandbox();assert.equal(recordBusinessChanges(before,before),before);
  assert.equal(operationLogRows(before).length,before.activities.length+before.mockEvents.length);
  const r=createDebtSchedule(before,'SBO-DEBT-A','2026-12-13T00:00:00Z');assert.equal(r.changed,true,r.error);
  const next=recordBusinessChanges(before,r.state,'2026-12-13T00:00:00Z');assert.equal(next.activities.length,before.activities.length+1);
  assert.match(next.activities.at(-1).action,/债息计划/);assert.equal(recordBusinessChanges(next,next).activities.length,next.activities.length);
  const loaded=parseIssuerState(serializeIssuerState(next),'v4',emptyState);assert.equal(loaded.source,'v4',JSON.stringify(loaded.issue));assert.equal(loaded.state.activities.at(-1).sourceRef,'DSC-SBO-DEBT-A');
});
test('拒绝结果保留实际原因、不改变业务数据，筛选和导出不制造日志',()=>{
  const s=acceptanceSandbox(),next=auditRejectedAttempt(s,'收益与分配','PIO-PART','保存租金上报','缺少证明','2026-12-13T00:00:00Z');
  assert.equal(next.rentReports,s.rentReports);assert.equal(next.activities.at(-1).result,'拒绝');assert.equal(next.activities.at(-1).reason,'缺少证明');
  assert.equal(operationLogRows(next,{search:'PIO-PART'}).length,1);assert.equal(operationLogRows(next,{search:'NO-MATCH'}).length,0);
});

test('新批次实际提交时间进入期间统计，旧确认历史不补写时间',()=>{
  let s=acceptanceSandbox();const legacy=structuredClone(s.distributions);
  s=createDebtSchedule(s,'SBO-DEBT-A','2026-12-13T01:00:00Z').state;
  s=createHolderSnapshot(s,'SBO-DEBT-A','2026-11-30','2026-12-13T01:00:00Z').state;
  s=recordBusinessChanges(s,createDebtInterestBatch(s,'DIE-SBO-DEBT-A-2026-11').state,'2026-12-13T01:00:00Z');
  const id=s.distributions.at(-1).id;assert.equal(s.distributions.at(-1).createdAt,'2026-12-13T01:00:00Z');
  s=recordBusinessChanges(s,confirmDebtBatch(s,id).state,'2026-12-13T02:00:00Z');
  assert.equal(s.distributions.at(-1).confirmedAt,'2026-12-13T02:00:00Z');assert.deepEqual(s.distributions.slice(0,legacy.length),legacy);
  const v=reportProjection(s,{offeringId:'SBO-DEBT-A',from:'2026-12-13',to:'2026-12-13'});assert.equal(v.metrics.find(m=>m.key==='confirmed').value,13.150685);
});
