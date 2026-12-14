import test from 'node:test';import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';import {finalFulfillmentScenarios} from './finalFulfillmentScenarios.ts';
import {issuerAnalytics,analyticsCsvRows} from './issuerAnalytics.ts';import {fulfillmentTasks} from './projectFulfillment.ts';
test('dashboard and reports share actual receipts, task source and separate token units',()=>{
 const s=finalFulfillmentScenarios(),v=issuerAnalytics(s);
 assert.equal(v.received,v.base.metrics.find(m=>m.key==='received').value);
 assert.deepEqual(v.tasks.map(t=>t.key),fulfillmentTasks(s).filter(t=>t.needsAction&&!t.complete&&!t.future).map(t=>t.key));
 const open=s.distributions.find(b=>b.offeringId==='PFO-OPEN');assert.ok(!v.tasks.some(t=>t.batchId===open.id));
 assert.equal(v.base.metrics.find(m=>m.key==='tokens').value,undefined);assert.ok(v.tokenRows.length>0);
});
test('charts and CSV retain filtered actual events and current balances independently',()=>{
 const s=acceptanceSandbox(),v=issuerAnalytics(s,{offeringId:'SBO-DEBT-B',from:'2030-01-01',to:'2030-01-31'});
 assert.equal(v.received,0);assert.equal(v.base.metrics.find(m=>m.key==='debt').value,0);assert.ok(v.series.every(p=>p.received===0&&p.paid===0));
 const rows=analyticsCsvRows(v);assert.ok(rows.some(r=>r[0]==='资金趋势'));assert.ok(rows.every(r=>r.length===10));
});
test('principal is never income and shared dividend batches are counted by selected lines',()=>{
 const s=acceptanceSandbox(),a=issuerAnalytics(s),withPrincipal=structuredClone(s);
 for(const b of withPrincipal.distributions.filter(b=>b.eventType==='债权本金'))b.gross*=100;
 assert.deepEqual(issuerAnalytics(withPrincipal).incomeRows,a.incomeRows);
 const b=s.distributions.find(b=>b.eventType==='股息分配');
 if(b?.items?.length){const id=b.items[0].offeringId||b.offeringId;const v=issuerAnalytics(s,{offeringId:id});assert.ok(v.incomeRows.find(r=>r.label==='股息').confirmed<=b.gross);}
});

test('a conflicting escrow event is excluded from both cards and chart events',()=>{const s=acceptanceSandbox(),p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal),q=structuredClone(p);q.id='CHART-CONFLICT';q.fundsEvidence.deliveryTxHash='0x'+'e'.repeat(64);q.fundsEvidence.mintTxHash=q.fundsEvidence.deliveryTxHash;s.payments.push(q);const v=issuerAnalytics(s);assert.equal(v.received,81000);assert.equal(v.receipts.reduce((n,r)=>n+r.amount,0),81000);assert.ok(v.base.issues.length>0);});

test('the current fulfillment metric excludes the twelve future contractual periods',async()=>{const {finalProductDemo}=await import('./finalProductDemo.ts');const v=issuerAnalytics(finalProductDemo(),{offeringId:'PFO-MONTH'});assert.equal(v.base.metrics.find(m=>m.key==='fulfillment').value,3);assert.equal(v.base.metrics.find(m=>m.key==='enterpriseTodo').value,2);});
