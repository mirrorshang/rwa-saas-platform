// Reproducible isolated diagnostics. Never reads/writes a browser profile or production state.
// Financial mutations below call existing guarded Sandbox functions, not fabricated success flags.
import fs from 'node:fs/promises';
import path from 'node:path';
import { acceptanceSandbox } from '../src/acceptanceSandbox.ts';
import { appendFinalClosureScenarios } from '../src/finalClosureScenarios.ts';
import { fundsSummary } from '../src/fundsSummary.ts';
import { createHolderSnapshot } from '../src/issuerModule03.ts';
import { createRentReport, confirmRentReport, createRentBatch, confirmRentBatch, payMockDistributionLine, fundClaimBatch, recordClaimRequest, recordClaimOutcome } from '../src/issuerModule04.ts';
import { createDebtSchedule, createDebtInterestBatch, confirmDebtBatch, completeDebt } from '../src/issuerModule05.ts';
import { createEquityDividend, confirmEquityDividend } from '../src/equityDividend.ts';
import { equityCapital } from '../src/directEquity.ts';
import { serializeIssuerState, parseIssuerState } from '../src/issuerModule01.ts';
import { emptyState } from '../src/data.ts';

const out = path.resolve(process.argv[2] || 'D:/RWA-SAAS-Issuer-V11-Validation-Dependencies/post-investment-audit-evidence');
const checks = [];
const check = (name, passed, evidence) => checks.push({ name, status: passed ? 'PASS' : 'FAIL', evidence });
const apply = (result, label) => {
  if (result.error) throw new Error(`${label}: ${result.error}`);
  check(label, result.changed !== false, { changed: result.changed });
  return result.state;
};
const before = acceptanceSandbox();
const baseline = appendFinalClosureScenarios(before);
const initialFunds = fundsSummary(baseline);
check('original sandbox 106000 escrow / 91000 received', fundsSummary(before).escrowMinor === 106000e6 && fundsSummary(before).receivedMinor === 91000e6);
check('incremental escrow / receipt / refund / pending / allocation / external',
  JSON.stringify([initialFunds.escrowMinor, initialFunds.receivedMinor, initialFunds.refundedMinor, initialFunds.pendingMinor, initialFunds.allocatedMinor, initialFunds.externalMinor]) === JSON.stringify([109000,93000,2000,14000,97000,17000].map(n=>n*1e6)), initialFunds);
check('repeat append preserves exact existing state', JSON.stringify(appendFinalClosureScenarios(baseline)) === JSON.stringify(baseline));
const frozen = JSON.stringify(baseline.holderSnapshots);
let rent = baseline;
const proof = rent.rentReports[0].proofFile;
const rentInput = { offeringId:'SBO-RE-RENT', period:'2026-12', recordDate:'2026-12-12', sourceAmount:1000, deductionsU:100, proofFile:proof, at:'2026-12-12T04:00:00Z' };
check('new rent rejects foreign-currency relabeling', !createRentReport(rent,{...rentInput,sourceCurrency:'CNY'}).changed);
rent = apply(createRentReport(rent,rentInput),'create separate USDT rent report');
const reportId = rent.rentReports.at(-1).id;
check('1000 less 100 equals 900', rent.rentReports.at(-1).netU === 900);
check('rent duplicate period rejected', !createRentReport(rent,rentInput).changed);
rent = apply(confirmRentReport(rent,reportId,rentInput.at),'confirm existing referenced proof');
rent = apply(createHolderSnapshot(rent,'SBO-RE-RENT','2026-12-12',rentInput.at),'freeze post-transfer Record Date through normal reconstruction');
rent = apply(createRentBatch(rent,reportId,rentInput.at),'create separate rent batch');
const rentBatch = rent.distributions.at(-1);
check('post-transfer basis is 4 / 5 / 1, old snapshot remains 5 / 5',
  JSON.stringify(rentBatch.items.map(l=>l.basis).sort((a,b)=>a-b)) === '[1,4,5]' && JSON.stringify(rent.holderSnapshots.slice(0,baseline.holderSnapshots.length)) === frozen,
  { current:rentBatch.items.map(l=>({holder:l.holderId,basis:l.basis,amount:l.amount})), old:baseline.holderSnapshots.find(s=>s.id==='HSP-3001').lines });
check('six-decimal allocation conserves 900 exactly', rentBatch.items.reduce((n,l)=>n+Math.round(l.amount*1e6),0) === 900e6);
rent = apply(confirmRentBatch(rent,rentBatch.id),'confirm separate rent batch');
const first = rentBatch.items[0];
rent = apply(payMockDistributionLine(rent,rentBatch.id,first.holderId,'AUDIT-PUSH-1','unknown',rentInput.at),'record original push Unknown');
check('Unknown prevents new payment intent', !payMockDistributionLine(rent,rentBatch.id,first.holderId,'AUDIT-PUSH-2','success',rentInput.at).changed);
rent = apply(payMockDistributionLine(rent,rentBatch.id,first.holderId,'AUDIT-PUSH-1','success',rentInput.at),'resolve same original push intent');
check('paid line cannot pay again', !payMockDistributionLine(rent,rentBatch.id,first.holderId,'AUDIT-PUSH-3','success',rentInput.at).changed);
for (const [i,line] of rentBatch.items.slice(1).entries()) rent=apply(payMockDistributionLine(rent,rentBatch.id,line.holderId,`AUDIT-OTHER-${i}`,'success',rentInput.at),`pay remaining rent line ${i+1}`);
check('all rent payments total 900 and original historical snapshots unchanged', rent.distributionPayments.filter(p=>p.batchId===rentBatch.id&&p.status==='已支付').reduce((n,p)=>n+Math.round(p.amount*1e6),0)===900e6 && JSON.stringify(rent.holderSnapshots.slice(0,baseline.holderSnapshots.length))===frozen);

let debt=baseline;
debt=apply(createDebtSchedule(debt,'SBO-DEBT-A',rentInput.at),'create A fixed debt schedule');
check('same schedule cannot be duplicated',!createDebtSchedule(debt,'SBO-DEBT-A',rentInput.at).changed);
const event=debt.debtInterestEvents.find(e=>e.offeringId==='SBO-DEBT-A'&&e.period==='2026-11');
debt=apply(createHolderSnapshot(debt,'SBO-DEBT-A',event.recordDate,rentInput.at),'freeze A interest eligibility');
debt=apply(createDebtInterestBatch(debt,event.id,'claim'),'create A claim interest batch');
const db=debt.distributions.at(-1), line=db.items[0];
check('A interest uses issued 2000, not authorized 100000',db.gross===13.150685,{referencePlanAmount:event.amount,actualBatchAmount:db.gross,basis:line.basis});
check('unfunded Claim rejected',!recordClaimRequest(debt,db.id,line.holderId,'AUDIT-CLAIM-A',rentInput.at).changed);
debt=apply(confirmDebtBatch(debt,db.id),'confirm A interest');
debt=apply(fundClaimBatch(debt,db.id,rentInput.at),'record controlled A funding result');
debt=apply(recordClaimRequest(debt,db.id,line.holderId,'AUDIT-CLAIM-A',rentInput.at),'record A original Claim request');
debt=apply(recordClaimOutcome(debt,db.id,line.holderId,'AUDIT-CLAIM-A','unknown',rentInput.at),'record A original Claim Unknown');
check('Claim Unknown rejects another request',!recordClaimRequest(debt,db.id,line.holderId,'AUDIT-CLAIM-NEW',rentInput.at).changed);
const paymentId=debt.distributionPayments.find(p=>p.batchId===db.id).id;
debt=apply(recordClaimOutcome(debt,db.id,line.holderId,'AUDIT-CLAIM-A','paid',rentInput.at),'resolve A original Claim once');
check('same payment ID retained and no second income',debt.distributionPayments.filter(p=>p.batchId===db.id).length===1 && debt.distributionPayments.find(p=>p.batchId===db.id).id===paymentId && !recordClaimOutcome(debt,db.id,line.holderId,'AUDIT-CLAIM-A','paid',rentInput.at).changed);
check('unpaid C obligations prevent completion',!completeDebt(debt,'SBO-DEBT-C',debt.sandboxClock).changed);

const eqInput={assetId:'SBA-EQ-1',eventKey:'AUDIT-DIV-20261213',title:'Sandbox independent audit dividend',period:'2026年度',resolutionDate:'2026-12-12',recordDate:'2026-12-12',paymentDate:'2026-12-12',eligibleShares:equityCapital(baseline,'SBA-EQ-1','2026-12-12').issued,approvedAmountU:'100.123456',resolutionFile:baseline.distributions.find(b=>b.eventType==='股息分配').proofFile,at:rentInput.at};
check('new dividend rejects FX input',!createEquityDividend(baseline,{...eqInput,currency:'CNY',originalAmount:'100'}).changed);
let eq=apply(createEquityDividend(baseline,eqInput),'create independent corporate dividend');
const eb=eq.distributions.at(-1), ed=eb.equityDividend;
check('corporate eligibility includes external shareholders',ed.eligibleShares===1000300 && ed.platformShares===1300 && ed.externalShares===999000,ed);
check('platform plus external exactly equals approved micro-USDT',ed.platformGrossMicroU+ed.externalGrossMicroU===100123456 && Math.round(eb.gross*1e6)===130121);
check('same corporate event cannot duplicate across offerings',!createEquityDividend(eq,eqInput).changed);
eq=apply(confirmEquityDividend(eq,eb.id),'confirm independent dividend');
eq=apply(fundClaimBatch(eq,eb.id,rentInput.at),'record controlled dividend funding result');
const el=eb.items[0];
eq=apply(recordClaimRequest(eq,eb.id,el.holderId,'AUDIT-DIV-CLAIM',rentInput.at),'request independent dividend Claim');
eq=apply(recordClaimOutcome(eq,eb.id,el.holderId,'AUDIT-DIV-CLAIM','failed',rentInput.at),'record failed dividend Claim');
check('failed Claim does not create income or paid result',!eq.investorIncomes.some(i=>i.batchId===eb.id) && eq.distributionPayments.find(p=>p.batchId===eb.id).status==='失败');
check('original baseline snapshots untouched by all isolated scenarios',JSON.stringify(baseline.holderSnapshots)===frozen);
const reloaded=parseIssuerState(serializeIssuerState(debt),'v4',emptyState);
check('isolated original request and snapshots survive serialization',reloaded.state.distributionPayments.some(p=>p.id===paymentId) && JSON.stringify(reloaded.state.holderSnapshots)===JSON.stringify(debt.holderSnapshots));

const trace=['SBO-RE-RENT','SBO-DEBT-B','SBO-EQ-OLD','SBO-EQ-NEW'].map(id=>{
 const o=baseline.offerings.find(o=>o.id===id), orders=baseline.orders.filter(r=>r.offeringId===id);
 return {offering:id,asset:o.assetId,instrument:o.instrumentId,version:o.instrumentVersion,orders:orders.map(o=>o.id),payments:baseline.payments.filter(p=>orders.some(o=>o.id===p.orderId)).map(p=>p.id),allocations:baseline.allocations.filter(a=>a.offeringId===id).map(a=>a.id),holders:baseline.holders.filter(h=>h.offeringId===id).map(h=>({id:h.id,rights:h.rights,tokens:h.tokens})),tokens:baseline.tokens.filter(t=>t.offeringId===id).map(t=>({id:t.id,operation:t.operation,amount:t.amount})),snapshots:baseline.holderSnapshots.filter(s=>s.offeringId===id).map(s=>s.id),batches:baseline.distributions.filter(b=>b.offeringId===id||b.equityDividend?.assetId===o.assetId).map(b=>b.id)};
});
const bb=baseline.offerings.find(o=>o.id==='SBO-DEBT-B'), bi=baseline.instruments.find(i=>i.id===bb.instrumentId);
const paidB=baseline.distributionPayments.filter(p=>p.status==='已支付'&&baseline.distributions.some(b=>b.id===p.batchId&&b.offeringId===bb.id&&b.eventType==='债权本金')).reduce((n,p)=>n+p.amount,0);
const issuedB=baseline.allocations.filter(a=>a.offeringId===bb.id).reduce((n,a)=>n+a.rights,0);
const duplicate=structuredClone(baseline.payments.find(p=>p.status==='最终匹配'));duplicate.id='AUDIT-REPEATED-OBSERVATION';
const repeated={...baseline,payments:[...baseline.payments,duplicate]};
const observations={
 debtPrincipal:{authorized:bi.terms.principal,registered:issuedB,paid:paidB,correctOutstanding:issuedB-paidB,currentPageFormula:Math.max(0,bi.terms.principal-paidB),completed:baseline.debtCompletions.some(c=>c.offeringId===bb.id)},
 rentBasisDecision:{sourceNetPool:baseline.rentReports[0].netU,registeredPercent:baseline.holderSnapshots.find(s=>s.id==='HSP-3001').lines.reduce((n,l)=>n+l.rights,0),currentBatchTotal:baseline.distributions[0].gross,note:'Product decision required: property net income versus Offering-specific distributable pool. Do not infer or silently change approved payout basis.'},
 reportDedupCounterexample:{sourceEquivalentRawSum:baseline.payments.filter(p=>p.status==='最终匹配').reduce((n,p)=>n+p.received,0),repeatedRawSum:repeated.payments.filter(p=>p.status==='最终匹配').reduce((n,p)=>n+p.received,0),authoritativeSummaryAfterDuplicate:fundsSummary(repeated).escrowMinor/1e6,note:'Isolated negative fixture, not a new actual payment; browser did not load this fixture.'},
 reportFunnel:{holderRows:baseline.holders.length,allocatedOrderCount:new Set(baseline.allocations.map(a=>a.orderId)).size,deliveredRecords:baseline.tokens.filter(t=>t.operation==='Mint / 交付'&&['最终确认','模拟确认'].includes(t.status)).length},
 logCollectionsAfterRealGuardedDebtCreation:{activitiesBefore:baseline.activities.length,activitiesAfter:debt.activities.length,eventsBefore:baseline.mockEvents.length,eventsAfter:debt.mockEvents.length}
};
await fs.mkdir(out,{recursive:true});
const result={baseline:'753da71a37aaec902f6be052638222c1f1bafc08',kind:'isolated data/function audit, not browser PASS',checks,trace,observations,summary:{passed:checks.filter(c=>c.status==='PASS').length,failed:checks.filter(c=>c.status==='FAIL').length}};
await fs.writeFile(path.join(out,'data-audit-results.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({summary:result.summary,observations},null,2));
if(result.summary.failed)process.exitCode=1;
