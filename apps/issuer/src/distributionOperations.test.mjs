import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {batchOperationView} from './distributionOperations.ts';
test('有效开放且部分未领取：企业无待办、实际未付保留；仅备付不能推定开放',()=>{
 const s=acceptanceSandbox(),b=s.distributions.find(b=>b.equityDividend),v=batchOperationView(s,b);
 assert.equal(v.status,'分配已开放');assert.equal(v.needsAction,false);assert.ok(v.unpaid>0);assert.ok(v.paid>0);
 const raw=structuredClone(b);delete raw.claimProvision;
 assert.equal(batchOperationView({...s,distributions:s.distributions.map(x=>x.id===b.id?raw:x)},raw).complete,false);
 const funded=structuredClone(b);delete funded.claimProvision.openedAt;
 assert.equal(batchOperationView(s,funded).status,'待开放领取');
});
test('Unknown、资金不足及本金开放不冒充已支付或清偿',()=>{
 const s=acceptanceSandbox(),b=s.distributions.find(b=>b.equityDividend);
 const low=structuredClone(b);low.claimProvision.fundedMicro=1;assert.equal(batchOperationView(s,low).needsAction,true);
 const u={...s,distributionPayments:[...s.distributionPayments,{id:'UNKNOWN',batchId:b.id,holderId:b.items.at(-1).holderId,intentId:'u',amount:b.items.at(-1).amount,status:'Unknown',at:'2026-12-12T00:00:00Z'}]};
 assert.equal(batchOperationView(u,b).status,'分配异常 / 待核实');assert.equal(batchOperationView(u,b).paid,undefined);
 const p={...b,eventType:'债权本金'};assert.notEqual(batchOperationView(s,p).status,'已完成');
});

test("已清偿名册与同日Token处置不篡改历史已付；来源被改仍提示异常",async()=>{const {finalFulfillmentScenarios}=await import("./finalFulfillmentScenarios.ts");const s=finalFulfillmentScenarios(),b=s.distributions.find(b=>b.offeringId==="SBO-DEBT-B"&&b.eventType==="债权本金");assert.equal(batchOperationView(s,b).status,"已完成");const tampered=structuredClone(s);tampered.holderSnapshots.find(x=>x.id===b.holderSnapshotId).lines[0].rights+=1;assert.equal(batchOperationView(tampered,b).exception,true);});
