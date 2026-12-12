import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {appendFinalClosureScenarios} from './finalClosureScenarios.ts';
import {effectiveOfferingPhase} from './offeringLifecycle.ts';
import {checkDraftOfferingConditions} from './issuerOfferingLaunch.ts';
import {fundsSummary} from './fundsSummary.ts';
import {validateIssuerState,parseIssuerState,serializeIssuerState} from './issuerModule01.ts';
import {emptyState} from './data.ts';

test('closure scenarios append once, preserve standard records and use guarded business transitions',()=>{
  const base=acceptanceSandbox(), before=JSON.stringify(base);
  const s=appendFinalClosureScenarios(base);
  assert.equal(JSON.stringify(base),before);
  assert.deepEqual(s.offerings.slice(0,base.offerings.length),base.offerings);
  assert.deepEqual(appendFinalClosureScenarios(s),s);
  for(const phase of ['Draft','Confirmed','Published','Active','Ended','Settling','Completed']) assert.ok(s.offerings.some(o=>o.id.startsWith('FCO-')&&effectiveOfferingPhase(o)===phase),phase);
  for(const [id,result] of [['PENDING','PENDING'],['BLOCKED','BLOCKED'],['UNKNOWN','UNKNOWN']]) assert.ok(checkDraftOfferingConditions(s,'FCO-'+id,'2026-12-12T00:00:00Z').groups.some(g=>g.result===result),result);
  assert.deepEqual(s.orders.slice(0,base.orders.length),base.orders);
  const totals=fundsSummary(s);
  assert.equal(totals.escrowMinor,109000e6);
  assert.equal(totals.receivedMinor,93000e6);
  assert.equal(totals.pendingMinor,14000e6);
  assert.deepEqual(validateIssuerState(s),[]);
  const restored=parseIssuerState(serializeIssuerState(s),'v4',emptyState);
  assert.equal(restored.source,'v4');
  assert.deepEqual(restored.state.offerings,JSON.parse(JSON.stringify(s.offerings)));
});
