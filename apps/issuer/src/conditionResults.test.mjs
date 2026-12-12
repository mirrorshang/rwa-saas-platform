import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { checkDraftOfferingConditions } from './issuerOfferingLaunch.ts';

test('condition results distinguish missing documents, prohibited states and unknown provider facts',()=>{
  const s=acceptanceSandbox(), id='SBO-RE-NEXT', at='2026-12-12T02:00:00Z';
  assert.ok(checkDraftOfferingConditions(s,id,at).groups.every(g=>g.result==='PASS'));
  s.offerings.find(o=>o.id===id).disclosureFiles=[];
  assert.equal(checkDraftOfferingConditions(s,id,at).groups.find(g=>g.key===6).result,'PENDING');
  s.assets.find(a=>a.id==='SBA-RE-1').status='Restricted';
  assert.equal(checkDraftOfferingConditions(s,id,at).groups.find(g=>g.key===2).result,'BLOCKED');
  s.wallets[0].status='Unknown';
  assert.equal(checkDraftOfferingConditions(s,id,at).groups.find(g=>g.key===5).result,'UNKNOWN');
});
