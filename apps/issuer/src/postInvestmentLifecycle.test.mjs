import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { debtPrincipalView, lifecycleView } from './postInvestmentLifecycle.ts';
test('授权100000、实际登记20000且已偿20000，平台实际未偿0，不等同底层合同清偿',()=>{
  const s=acceptanceSandbox(),v=debtPrincipalView(s,'SBO-DEBT-B');
  assert.equal(v.authorized,100000);assert.equal(v.registered,20000);assert.equal(v.paid,20000);assert.equal(v.outstanding,0);assert.equal(v.issue,undefined);
  assert.match(v.scope,/本期平台/);
});
test('债权转让不增本金；重复支付观察去重，冲突或超偿显示待核实',()=>{
  const s=acceptanceSandbox(); const p=s.distributionPayments.find(p=>s.distributions.some(b=>b.id===p.batchId&&b.offeringId==='SBO-DEBT-B'&&b.eventType==='债权本金'));
  s.distributionPayments.push({...p});assert.equal(debtPrincipalView(s,'SBO-DEBT-B').outstanding,0);
  s.distributionPayments.push({...p,id:'CONFLICT',amount:80000});assert.match(debtPrincipalView(s,'SBO-DEBT-B').issue,/不一致|冲突|超/);
});
test('分类履约只纳入有效登记或实际义务，不纳入未发布草稿',()=>{
  const s=acceptanceSandbox();assert.equal(lifecycleView(s,'SBO-EQ-DRAFT'),undefined);
  assert.equal(lifecycleView(s,'SBO-DEBT-B').status,'存续完成');
  assert.equal(lifecycleView(s,'SBO-RE-RENT').status,'存续中');
});

test('已交付订单缺少原登记不能把实际本金显示为零',()=>{
  const s=acceptanceSandbox();s.holders=s.holders.filter(h=>h.offeringId!=='SBO-DEBT-A');
  assert.equal(debtPrincipalView(s,'SBO-DEBT-A').outstanding,undefined);
  assert.match(debtPrincipalView(s,'SBO-DEBT-A').issue,/登记/);
});
