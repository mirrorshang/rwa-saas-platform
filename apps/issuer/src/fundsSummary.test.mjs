import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { fundsSummary } from './fundsSummary.ts';
test('baseline totals distinguish escrow, allocation, receipts, refunds and external wallet funds',()=>{
  const s=acceptanceSandbox(),v=fundsSummary(s);
  assert.equal(v.escrowMinor,106000000000);assert.equal(v.receivedMinor,91000000000);
  assert.equal(v.refundedMinor,2000000000);assert.equal(v.pendingMinor,13000000000);
  assert.equal(v.externalMinor,17000000000);
  const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal);
  s.payments.push({...structuredClone(p),id:'DUP-EVENT'});
  const duplicate=fundsSummary(s);assert.equal(duplicate.escrowMinor,v.escrowMinor);assert.equal(duplicate.receivedMinor,v.receivedMinor);
});
test('UTC+8 date boundaries use event occurrence and not synchronization time',()=>{
  const s=acceptanceSandbox();const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal);
  p.time='2026-12-10T16:00:00Z';p.fundsEvidence.deliveryConfirmedAt='2026-12-10T16:00:00Z';p.fundsEvidence.lastSyncedAt='2026-12-12T10:00:00Z';
  assert.equal(fundsSummary(s,{from:'2026-12-11',to:'2026-12-11'}).receivedMinor,10000000000);
  assert.equal(fundsSummary(s,{from:'2026-12-10',to:'2026-12-10'}).receivedMinor,0);
});
