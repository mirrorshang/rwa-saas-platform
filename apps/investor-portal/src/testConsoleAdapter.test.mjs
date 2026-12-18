import test from 'node:test';import assert from 'node:assert/strict';
import { testOrderOutcome } from './testConsoleAdapter.ts';
const order={id:'test-1',units:10,priceCents:5000,amountCents:50000,requestId:'request-original',paymentReference:'Mock-TX-original',payment:'broadcast',allocation:'pending',registration:'pending',delivery:'pending'};
test('unified outcome adapter preserves original payment and guarded fulfillment',()=>{
 let current=testOrderOutcome(order,'unknown','2026-12-02');
 assert.equal(current.payment,'unknown');assert.equal(current.requestId,order.requestId);
 current=testOrderOutcome(current,'matched','2026-12-02');assert.equal(current.payment,'matched');
 assert.equal(testOrderOutcome(current,'delivery','2026-12-02'),current);
 for(const action of ['allocation','registration','delivery'])current=testOrderOutcome(current,action,'2026-12-02');
 assert.equal(current.allocatedUnits,10);assert.equal(current.refundDueCents,0);
 assert.equal(current.delivery,'confirmed');assert.equal(current.requestId,order.requestId);assert.equal(current.paymentReference,order.paymentReference);
 assert.equal(testOrderOutcome(current,'failed','2026-12-02'),current);
 const broken={...current,exception:'fulfillment-failed',delivery:'pending'};
 assert.equal(testOrderOutcome(broken,'delivery','2026-12-02'),broken);
});
test('insufficient and authorization failures never advance fulfillment or create a request',()=>{
 for(const action of ['insufficient','authorization-failed','failed']){
  const next=testOrderOutcome(order,action,'2026-12-02');assert.equal(next.payment,'failed');assert.equal(next.requestId,order.requestId);assert.equal(next.allocation,'pending');
  assert.equal(testOrderOutcome(next,'matched','2026-12-02'),next);
  assert.equal(next.paymentFailureReason,action==='insufficient'?'余额不足':undefined);
 }
 for(const value of [{...order,requestId:''},{...order,paymentReference:''},{...order,payment:'not-started'}])assert.equal(testOrderOutcome(value,'matched','2026-12-02'),value);
});
