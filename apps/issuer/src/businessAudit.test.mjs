import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { emptyState } from './data.ts';
import { createDebtSchedule } from './issuerModule05.ts';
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
