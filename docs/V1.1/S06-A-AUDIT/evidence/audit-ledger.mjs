import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateIssuerState} from '../../../../apps/issuer/src/issuerModule01.ts';
import {createHolderSnapshot,registerMockHolder,deliverMockTokens} from '../../../../apps/issuer/src/issuerModule03.ts';
import {createDebtSchedule,createDebtInterestBatch,createDebtPrincipalBatch,confirmDebtBatch,disposeDebtTokens,completeDebt} from '../../../../apps/issuer/src/issuerModule05.ts';
import {payMockDistributionLine,recordClaimRequest,recordClaimOutcome} from '../../../../apps/issuer/src/issuerModule04.ts';
const out=path.dirname(fileURLToPath(import.meta.url));
const s=JSON.parse(fs.readFileSync(path.join(out,'retained-ledger.json'),'utf8')).issuer;
const micro=x=>Math.round(x*1e6), sum=a=>a.reduce((v,x)=>v+micro(x),0)/1e6;
const ledger=s.debtInterestEvents.map(e=>{
  const b=s.distributions.find(b=>b.interestEventId===e.id);
  const snap=s.holderSnapshots.find(h=>h.id===b?.holderSnapshotId);
  const pays=s.distributionPayments.filter(p=>p.batchId===b?.id);
  const days=(Date.parse(e.accrualTo)-Date.parse(e.accrualFrom))/86400000;
  const expected=Number((48000000000n*BigInt(days)+182n)/365n)/1e6;
  return {event:e.id,period:e.period,from:e.accrualFrom,to:e.accrualTo,days,recordDate:e.recordDate,dueDate:e.dueDate,
    principal:s.debtSchedules[0].principal,contractRate:12,expectedReturn:s.publications[0].confirmedOffering.returnDisclosure,
    expected,actual:e.amount,batch:b?.id,snapshot:snap?.id,status:b?.status,method:b?.paymentMethod,
    lines:b?.items?.map(l=>({holder:l.holderId,basis:l.basis,amount:l.amount,status:l.status,claimState:l.claimState||null,request:l.claimRequestId||null,payments:pays.filter(p=>p.holderId===l.holderId)})),
    paid:sum(pays.filter(p=>p.status==='已支付').map(p=>p.amount)),
    checks:{days:days===e.days,amount:micro(expected)===micro(e.amount),sum:sum(b?.items?.map(l=>l.amount)||[])===e.amount,
      twoPayments:pays.length===2,paid:pays.every(p=>p.status==='已支付')&&sum(pays.map(p=>p.amount))===e.amount,snapshot:!!snap&&snap.recordDate===e.recordDate}};
});
const p=s.distributions.find(b=>b.eventType==='债权本金');
const principal={batch:p.id,gross:p.gross,schedule:p.debtScheduleId,snapshot:p.holderSnapshotId,method:p.paymentMethod,status:p.status,items:p.items,payments:s.distributionPayments.filter(x=>x.batchId===p.id)};
const summary={events:ledger.length,days:ledger.reduce((n,r)=>n+r.days,0),interest:sum(ledger.map(r=>r.actual)),paidInterest:sum(ledger.map(r=>r.paid)),
  principal:sum(principal.payments.filter(x=>x.status==='已支付').map(x=>x.amount)),principalPayments:principal.payments.length,
  paymentIdsUnique:new Set(s.distributionPayments.map(x=>x.id)).size===s.distributionPayments.length,
  paymentBatchHolderUnique:new Set(s.distributionPayments.map(x=>x.batchId+':'+x.holderId)).size===s.distributionPayments.length,
  eventChecks:ledger.every(r=>Object.values(r.checks).every(Boolean)),holders:s.holders,tokens:s.tokens,completion:s.debtCompletions};
// Synthetic read-only core probes; no browser storage is changed and these are not browser acceptance evidence.
const reset=()=>{const x=structuredClone(s);x.distributions=[];x.distributionPayments=[];x.investorIncomes=[];x.debtCompletions=[];x.holderSnapshots=[];x.holders=x.holders.map(h=>({...h,registration:'登记有效',rights:200000,tokens:2000}));return x;};
let x=reset();x.holders=x.holders.slice(0,1);x=createHolderSnapshot(x,'OFF-3001','2027-12-01','2027-12-01').state;
let r=createDebtPrincipalBatch(x,'OFF-3001');let b=r.state.distributions[0];let c=confirmDebtBatch(r.state,b.id);let paid=payMockDistributionLine(c.state,b.id,b.items[0].holderId,'audit-partial','success','2027-12-01');
const partial={soldTokens:2000,capacity:4000,legalPrincipalHeld:200000,allocatedPrincipal:b.items[0].amount,confirmation:c.changed,payment:paid.changed,overpay:b.items[0].amount-200000,validationBefore:validateIssuerState(x),validationAfter:validateIssuerState(paid.state)};
x=reset();x.holders=x.holders.slice(0,1);x=createHolderSnapshot(x,'OFF-3001',s.debtInterestEvents[0].recordDate,'2027-12-01').state;r=createDebtInterestBatch(x,s.debtInterestEvents[0].id);
const partialInterest={heldPrincipal:200000,allocated:r.state.distributions[0].gross,expected:Math.round(200000*0.12*31/365*1e6)/1e6};
x=reset();let before=createHolderSnapshot(x,'OFF-3001','2026-12-31','2027-12-01');x.holders[0].rights=100000;x.holders[0].tokens=1000;let after=createHolderSnapshot(x,'OFF-3001','2026-12-31','2027-12-01');
const historical={recordDate:'2026-12-31',sameEffectiveAt:x.holders[0].effectiveAt,before:before.state.holderSnapshots[0].lines[0],afterLaterCurrentChange:after.state.holderSnapshots[0].lines[0],alreadyFixedUnchanged:createHolderSnapshot(before.state,'OFF-3001','2026-12-31','2027-12-02').changed===false};
x=reset();x.holders=[];x.tokens=[];x=registerMockHolder(x,'ORD-3001','2026-12-20T00:00:00Z').state;
const preDelivery=createHolderSnapshot(x,'OFF-3001','2026-12-31','2027-01-03');
const delivered=deliverMockTokens(x,'ORD-3001','2027-01-02T00:00:00Z');
const postDelivery=createHolderSnapshot(delivered.state,'OFF-3001','2026-12-31','2027-01-03');
historical.nativeTokenDelivery={registeredAt:x.holders[0].effectiveAt,deliveryChanged:delivered.changed,deliveryAt:delivered.state.tokens[0]?.time,recordDate:'2026-12-31',tokensBefore:preDelivery.state.holderSnapshots[0].lines[0].tokens,tokensInBackdatedSnapshot:postDelivery.state.holderSnapshots[0].lines[0].tokens};
x=reset();x.offerings[0].price=90;x.offerings[0].confirmationSnapshot.offeringTerms.price=90;x.debtSchedules=[];x.debtInterestEvents=[];
const discounted=createDebtSchedule(x,'OFF-3001','2027-12-01');
const repeated={principal:createDebtPrincipalBatch(s,'OFF-3001').changed,tokenDisposal:disposeDebtTokens(s,'OFF-3001','2027-12-02').changed,completion:completeDebt(s,'OFF-3001','2027-12-02').changed,
  paidClaim:recordClaimRequest(s,'DST-1001','HOL-3002','audit-repeat','2027-12-02').changed,
  paidClaimOutcome:recordClaimOutcome(s,'DST-1001','HOL-3002',s.distributions[0].items.find(l=>l.holderId==='HOL-3002').claimRequestId,'paid','2027-12-02').changed};
const report={summary,ledger,principal,probes:{partial,partialInterest,historical,discounted:{changed:discounted.changed,error:discounted.error},repeated}};
fs.writeFileSync(path.join(out,'ledger-analysis.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({summary:{...summary,holders:summary.holders.length,tokens:summary.tokens.length},probes:report.probes},null,2));
