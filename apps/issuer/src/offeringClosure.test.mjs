import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { transitionOffering, effectiveOfferingPhase } from './offeringLifecycle.ts';
import { createMockOrder } from './issuerModule03.ts';
import {appendFinalClosureScenarios} from './finalClosureScenarios.ts';
import {retryFailedSandboxIssuance} from './issuerModule02.ts';

test('pause is an overlay, blocks subscriptions and preserves capacity and original snapshot', () => {
  const s=acceptanceSandbox(), id='SBO-RE-A', before=JSON.stringify(s.offerings.find(o=>o.id===id).confirmationSnapshot);
  const r=transitionOffering(s,id,'pause',{reason:'核对披露',actor:'Sandbox管理员',at:'2026-12-12T02:00:00Z'});
  assert.equal(r.error,undefined);
  assert.equal(effectiveOfferingPhase(r.state.offerings.find(o=>o.id===id)),'Active');
  assert.deepEqual(r.state.instruments,s.instruments);
  assert.match(createMockOrder(r.state,id,s.investors[0].id,2,'new-paused','2026-12-12').error,/暂停/);
  const resumed=transitionOffering(r.state,id,'resume',{reason:'披露核对完成',actor:'Sandbox管理员',at:'2026-12-12T03:00:00Z'});
  assert.equal(resumed.error,undefined);
  assert.equal(JSON.stringify(resumed.state.offerings.find(o=>o.id===id).confirmationSnapshot),before);
  r.state.offerings.find(o=>o.id===id).pause.source='system';
  assert.match(transitionOffering(r.state,id,'resume',{reason:'解除',actor:'管理员',at:'2026-12-12T03:00:00Z'}).error,/系统/);
});

test('deadline edits are audited separately; Ended cannot reopen or complete unknown obligations', () => {
  const s=acceptanceSandbox(),id='SBO-RE-A',input={reason:'调整认购窗口',actor:'Sandbox管理员',at:'2026-12-12T02:00:00Z',end:'2027-03-01'};
  const changed=transitionOffering(s,id,'deadline',input);
  assert.equal(changed.error,undefined);
  const o=changed.state.offerings.find(o=>o.id===id);
  assert.equal(o.end,'2027-02-28');
  assert.equal(o.effectiveEnd,'2027-03-01');
  assert.equal(o.lifecycleHistory.at(-1).before,'2027-02-28');
  const ended=transitionOffering(changed.state,id,'end',input);
  assert.equal(effectiveOfferingPhase(ended.state.offerings.find(o=>o.id===id)),'Ended');
  assert.ok(transitionOffering(ended.state,id,'deadline',input).error);
  const settling=transitionOffering(ended.state,id,'settle',input);
  assert.equal(effectiveOfferingPhase(settling.state.offerings.find(o=>o.id===id)),'Settling');
  assert.ok(transitionOffering(settling.state,id,'complete',input).error);
});

test('completion requires final delivery and refunds and never deletes source facts', () => {
  const s=acceptanceSandbox(),id='SBO-EQ-OLD',input={reason:'逐笔核对完成',actor:'Sandbox管理员',at:'2026-12-12T02:00:00Z'};
  const settling=transitionOffering(s,id,'settle',input);
  const completed=transitionOffering(settling.state,id,'complete',input);
  assert.equal(completed.error,undefined);
  assert.equal(effectiveOfferingPhase(completed.state.offerings.find(o=>o.id===id)),'Completed');
  assert.deepEqual(completed.state.orders,s.orders);
  assert.deepEqual(completed.state.payments,s.payments);
  assert.ok(transitionOffering(completed.state,id,'pause',input).error);
});

test('safe withdrawal preserves snapshots and releases capacity once; failed retry uses the original task',()=>{
 const s=appendFinalClosureScenarios(acceptanceSandbox()),id='FCO-PUBLISHED',input={reason:'取消尚未开放本期',actor:'Sandbox管理员',at:'2026-12-12T02:00:00Z'};
 const original=s.offerings.find(o=>o.id===id),ins=s.instruments.find(i=>i.id===original.instrumentId);
 const r=transitionOffering(s,id,'withdraw',input);
 assert.equal(r.error,undefined);assert.deepEqual(r.state.offerings.find(o=>o.id===id).confirmationSnapshot,original.confirmationSnapshot);
 assert.equal(r.state.instruments.find(i=>i.id===ins.id).used,ins.used-20);
 assert.ok(transitionOffering(r.state,id,'withdraw',input).error);
 assert.ok(transitionOffering(r.state,id,'settle',input).error);
 const retry=retryFailedSandboxIssuance(s,'FCO-FAILED',input.at);
 assert.equal(retry.error,undefined);
 assert.equal(retry.state.issuanceTasks.length,s.issuanceTasks.length);
 assert.equal(retry.state.issuanceTasks.find(t=>t.offeringId==='FCO-FAILED').attempts,2);
 assert.ok(transitionOffering(s,'FCO-TASK-UNKNOWN','withdraw',input).error);
});
