import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { checkDraftOfferingConditions } from './issuerOfferingLaunch.ts';
import { confirmIssuerOffering } from './issuerModule01.ts';

test('new residential issuance rechecks actual images and reference rent instead of trusting stale Ready',()=>{
  const state=acceptanceSandbox(), at='2026-12-12T02:00:00Z', asset=state.assets.find(a=>a.id==='SBA-RE-1');
  const historic=JSON.stringify(state.offerings.find(o=>o.id==='SBO-RE-A').confirmationSnapshot);
  asset.images=[];
  const reasons=checkDraftOfferingConditions(state,'SBO-RE-NEXT',at).groups.find(g=>g.key===2).reasons;
  assert.ok(reasons.some(r=>r.includes('房产图片')));
  assert.match(confirmIssuerOffering(state,'SBO-RE-NEXT',1,at).error,/房产图片/);
  assert.equal(JSON.stringify(state.offerings.find(o=>o.id==='SBO-RE-A').confirmationSnapshot),historic);
});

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
