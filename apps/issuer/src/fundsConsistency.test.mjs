import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {fundsSummary} from './fundsSummary.ts';
import {orderProgress,financeRows} from './projectCentered.ts';
const delivered=s=>s.payments.find(p=>p.fundsEvidence?.deliveryFinal&&!p.refundEvidence);
test('fixed wallet filter controls totals and preserves current balance independently of period',()=>{
 const s=acceptanceSandbox(),p=delivered(s),o=s.orders.find(o=>o.id===p.orderId),off=s.offerings.find(x=>x.id===o.offeringId),wallet=off.confirmationSnapshot.walletAddress;
 const expected=s.offerings.filter(x=>x.confirmationSnapshot?.walletAddress?.toLowerCase()===wallet.toLowerCase()).reduce((n,x)=>n+fundsSummary(s,{offeringId:x.id}).receivedMinor,0);
 s.wallets.forEach(w=>w.address='0x'+'e'.repeat(40));
 assert.equal(fundsSummary(s,{walletAddress:wallet.toUpperCase()}).receivedMinor,expected);
 assert.equal(fundsSummary(s,{walletAddress:'0x'+'f'.repeat(40)}).receivedMinor,0);
 assert.equal(fundsSummary(s,{walletAddress:wallet,from:'2040-01-01'}).receivedMinor,0);
 assert.equal(fundsSummary(s,{walletAddress:wallet,from:'2040-01-01'}).pendingMinor,fundsSummary(s,{walletAddress:wallet}).pendingMinor);
});
function extraPayment(p){
 const q=structuredClone(p);q.id='EXTRA';q.intentId='EXTRA-INTENT';q.fundsEvidence.paymentIntentId=q.intentId;q.fundsEvidence.escrowTxHash='0x'+'a'.repeat(64);q.fundsEvidence.escrowAmountMinor=2000000;
 for(const k of ['deliveryIntentId','deliveryTxHash','mintTxHash','mintLogIndex','transferLogIndex','transferAmountMinor','releaseAmountMinor','deliveryFinal','deliveryConfirmedAt'])delete q.fundsEvidence[k];
 return q;
}
test('multiple payments retain their own receipt evidence and aggregate order totals',()=>{
 const s=acceptanceSandbox(),p=delivered(s),o=s.orders.find(o=>o.id===p.orderId),q=extraPayment(p);s.payments.unshift(q);
 const rows=financeRows(s).filter(r=>r.payment.orderId===o.id);
 assert.equal(rows.find(r=>r.payment.id===p.id).view.receivedAmountMinor,10000000000);
 assert.equal(rows.find(r=>r.payment.id===q.id).view.receivedAmountMinor,0);
 assert.equal(orderProgress(s,o).receiptLabel,'10,000 USDT');
 assert.equal(orderProgress(s,o).refund.differenceMinor,2000000);
 assert.equal(rows.reduce((n,r)=>n+r.view.receivedAmountMinor,0),fundsSummary(s,{offeringId:o.offeringId}).receivedMinor);
});
test('same hash different log remains distinct while conflicting same event is excluded',()=>{
 const s=acceptanceSandbox(),p=delivered(s),q=extraPayment(p);q.fundsEvidence.escrowTxHash=p.fundsEvidence.escrowTxHash;q.fundsEvidence.paymentLogIndex=9;s.payments.push(q);
 assert.equal(fundsSummary(s).escrowMinor,106002000000);
 assert.equal(financeRows(s).find(r=>r.payment.id===p.id).view.receivedAmountMinor,10000000000);
 const c=structuredClone(p);c.id='CONFLICT';c.fundsEvidence.escrowAmountMinor+=1000000;s.payments.push(c);
 assert.equal(financeRows(s).find(r=>r.payment.id===p.id).view.receivedAmountMinor,0);assert.ok(fundsSummary(s).issues.length);
});


test('a second independent full release cannot double the allocated amount',()=>{
 const s=acceptanceSandbox(),p=delivered(s),q=structuredClone(p);q.id='DOUBLE-RELEASE';q.intentId='DOUBLE-INTENT';q.fundsEvidence.paymentIntentId=q.intentId;q.fundsEvidence.escrowTxHash='0x'+'b'.repeat(64);q.fundsEvidence.deliveryTxHash='0x'+'c'.repeat(64);q.fundsEvidence.mintTxHash=q.fundsEvidence.deliveryTxHash;s.payments.push(q);
 assert.equal(fundsSummary(s).receivedMinor,81000000000);assert.equal(orderProgress(s,s.orders.find(o=>o.id===p.orderId)).complete,false);
});

test('refunds on a second payment stay linked to that original payment only',()=>{
 const s=acceptanceSandbox(),p=delivered(s),q=extraPayment(p);const template=s.payments.find(p=>p.refundEvidence?.status==='refunded').refundEvidence;
 q.refundEvidence={...structuredClone(template),originalPaymentId:q.id,amountMinor:2000000,transferAmountMinor:2000000,chainId:q.fundsEvidence.chainId,transferTokenAddress:q.fundsEvidence.tokenAddress,transferFrom:q.fundsEvidence.escrowContract,recipient:q.fundsEvidence.payerAddress,transferTo:q.fundsEvidence.payerAddress};s.payments.unshift(q);
 const rows=financeRows(s);assert.equal(rows.find(r=>r.payment.id===p.id).paymentRefund.visible,false);assert.equal(rows.find(r=>r.payment.id===q.id).paymentRefund.refundedMinor,2000000);assert.equal(orderProgress(s,s.orders.find(o=>o.id===p.orderId)).refund.refundedMinor,2000000);
});

test('conflicting refund observations are retained for investigation rather than choosing first',()=>{const s=acceptanceSandbox(),p=s.payments.find(p=>p.refundEvidence?.status==='refunded'),q=structuredClone(p);q.id='REFUND-CONFLICT';q.refundEvidence.amountMinor+=1;s.payments.push(q);const v=fundsSummary(s);assert.ok(v.issues.length);assert.equal(financeRows(s).filter(r=>[p.id,q.id].includes(r.payment.id)).length,2);});

test('case variants of the same delivery transfer cannot double one order receipt',()=>{const s=acceptanceSandbox();const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal&&/[a-f]/.test(p.fundsEvidence.deliveryTxHash.slice(2)));const q=structuredClone(p);q.id='CASE-DELIVERY';q.intentId='CASE-INTENT';q.fundsEvidence.paymentIntentId=q.intentId;q.fundsEvidence.escrowTxHash='0x'+'f'.repeat(64);q.fundsEvidence.deliveryTxHash='0x'+p.fundsEvidence.deliveryTxHash.slice(2).toUpperCase();q.fundsEvidence.mintTxHash=q.fundsEvidence.deliveryTxHash;s.payments.push(q);const order=s.orders.find(o=>o.id===p.orderId);assert.equal(orderProgress(s,order).view.receivedAmountMinor,0);});
