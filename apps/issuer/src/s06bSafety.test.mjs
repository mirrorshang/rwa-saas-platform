import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHolderSnapshot, deliverMockTokens } from "./issuerModule03.ts";
import { createDebtSchedule, createDebtPrincipalBatch, createDebtInterestBatch, confirmDebtBatch, settleDebtRegistry, disposeDebtTokens, completeDebt } from "./issuerModule05.ts";
import { payMockDistributionLine, fundClaimBatch, recordClaimRequest, recordClaimOutcome } from "./issuerModule04.ts";
import { parseIssuerState, serializeIssuerState } from "./issuerModule01.ts";
import { emptyState } from "./data.ts";
const original = JSON.parse(fs.readFileSync(new URL("../../../docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json", import.meta.url))).issuer;
function fixture(half=false) {
  const s=structuredClone(original);
  for(const k of ["holderSnapshots","distributions","distributionPayments","investorIncomes","debtCompletions"])s[k]=[];
  s.tokens=s.tokens.filter(t=>t.operation==="Mint / 交付");
  s.holders=s.holders.map(h=>{const a=s.allocations.find(a=>a.id===h.allocationId);return {...h,rights:a.rights,tokens:a.quantity,registration:"登记有效",reconciliation:"一致",lock:"锁定中"}});
  if(half){const id=s.holders[0].orderId;s.holders=s.holders.slice(0,1);for(const k of ["orders","allocations","tokens","payments"])s[k]=s[k].filter(r=>r.orderId===id || r.id===id);}
  return s;
}
const snapshot=(s,date="2027-12-01")=>{const r=createHolderSnapshot(s,"OFF-3001",date,"2027-12-01");assert.equal(r.changed,true,r.error);return r.state};
const principal=(s,method="push")=>{s=snapshot(s);const r=createDebtPrincipalBatch(s,"OFF-3001",method);assert.equal(r.changed,true,r.error);return r.state};
const transfer=(s,at,amount=1000)=>{const [a,b]=s.holders;s.tokens.push({id:"TRANSFER-1",offeringId:"OFF-3001",orderId:a.orderId,sourceHolderId:a.id,targetHolderId:b.id,sequence:1,operation:"Transfer / 转让",amount,status:"模拟确认",time:at,tx:"SANDBOX-TRANSFER-1"});a.rights-=amount*100;a.tokens-=amount;b.rights+=amount*100;b.tokens+=amount;return s};

test("S06-B original 400000 and partial issuance 200000 never normalize to full principal",()=>{
  for(const half of [false,true]){let s=principal(fixture(half));const b=s.distributions[0];assert.equal(b.gross,half?200000:400000);assert.ok(b.items.every(l=>l.amount===200000));s=confirmDebtBatch(s,b.id).state;for(const l of b.items)s=payMockDistributionLine(s,b.id,l.holderId,"pay:"+l.holderId,"success","2027-12-01").state;assert.equal(s.distributionPayments.reduce((n,p)=>n+p.amount,0),half?200000:400000);assert.equal(payMockDistributionLine(s,b.id,b.items[0].holderId,"repeat","success","2027-12-01").changed,false);}
});
test("S06-B partial interest uses authorized denominator and preserves six decimals",()=>{
  const s=snapshot(fixture(true),"2026-12-31"),r=createDebtInterestBatch(s,s.debtInterestEvents[0].id);
  assert.equal(r.changed,true,r.error);assert.equal(r.state.distributions[0].gross,2038.356165);
});
test("S06-B transfer before/after Record Date conserves seller and buyer entitlement",()=>{
  let s=transfer(fixture(),"2027-06-01T12:00:00+08:00");
  s=snapshot(s,"2027-05-31");assert.deepEqual(s.holderSnapshots[0].lines.map(l=>l.rights),[200000,200000]);
  s=principal(s);assert.deepEqual(s.distributions[0].items.map(l=>l.amount),[100000,300000]);assert.equal(s.distributions[0].gross,400000);
});
test("S06-B native post-date delivery is absent from historical tokens; frozen snapshot survives reload",()=>{
  let s=fixture(true);s.tokens=[];s.holders[0].tokens=0;s.orders[0].delivery="未开始";s.orders[0].status="待交付";
  const before=snapshot(s,"2026-12-31").holderSnapshots[0];
  const d=deliverMockTokens(s,s.orders[0].id,"2027-01-02T00:00:00Z");assert.equal(d.changed,true,d.error);
  const rebuilt=snapshot(d.state,"2026-12-31").holderSnapshots[0];assert.equal(rebuilt.lines[0].tokens,0);assert.deepEqual(rebuilt.lines,before.lines);
  const frozen=structuredClone(rebuilt);const stored={...d.state,holderSnapshots:[rebuilt]};
  assert.equal(createHolderSnapshot(stored,"OFF-3001","2026-12-31","2027-02-01").changed,false);
  assert.deepEqual(parseIssuerState(serializeIssuerState(stored),"v4",emptyState).state.holderSnapshots[0],frozen);
  const later=snapshot(d.state,"2027-01-02");assert.equal(later.holderSnapshots[0].lines[0].tokens,2000);
});
test("S06-B missing events, mapping, unknown changes and over-allocation fail closed",()=>{
  for(const mutate of [
    s=>{s.allocations=[]},s=>{s.tokens=[]},s=>{s.holders[0].rights=100000;s.holders[0].tokens=1000},
    s=>{s.tokens[0].time="invalid"},s=>{s.holders[0].allocationId="missing"}
  ]){const s=fixture();mutate(s);assert.equal(createHolderSnapshot(s,"OFF-3001","2027-12-01","2027-12-01").changed,false);}
  let s=principal(fixture());s.offerings[0].confirmationSnapshot.instrument.mappingConfirmedAt=undefined;
  assert.equal(confirmDebtBatch(s,s.distributions[0].id).changed,false);
  s=fixture();s.holders=[];assert.equal(createHolderSnapshot(s,"OFF-3001","2027-12-01","2027-12-01").changed,false);
});
test("S06-B old overpaid preview rejected at confirm/funding/Claim/push and tampered paid status cannot repay",()=>{
  let s=principal(fixture(true));const b=s.distributions[0];b.gross=400000;b.items[0].amount=400000;
  assert.equal(confirmDebtBatch(s,b.id).changed,false);
  b.status="已确认";assert.equal(payMockDistributionLine(s,b.id,b.items[0].holderId,"bad","success","2027-12-01").changed,false);
  b.paymentMethod="claim";b.fundingStatus="未备付";assert.equal(fundClaimBatch(s,b.id,"2027-12-01").changed,false);
  b.fundingStatus="已备付";assert.equal(recordClaimRequest(s,b.id,b.items[0].holderId,"bad","2027-12-01").changed,false);
  s=principal(fixture(true));const batch=s.distributions[0];s=confirmDebtBatch(s,batch.id).state;s=payMockDistributionLine(s,batch.id,batch.items[0].holderId,"ok","success","2027-12-01").state;
  s.distributions[0].items[0].status="待支付";assert.equal(payMockDistributionLine(s,batch.id,batch.items[0].holderId,"again","success","2027-12-01").changed,false);
  s.distributions[0].status="已作废";s=createDebtPrincipalBatch(s,"OFF-3001").state;assert.equal(confirmDebtBatch(s,s.distributions.at(-1).id).changed,false);
});
test("S06-B principal Claim resolves original Unknown once; token changes after Record Date retain entitlement",()=>{
  let s=principal(fixture(),"claim"),b=s.distributions[0];s=confirmDebtBatch(s,b.id).state;s=fundClaimBatch(s,b.id,"2027-12-01").state;const h=b.items[0].holderId;
  s=recordClaimRequest(s,b.id,h,"claim-1","2027-12-01").state;s=recordClaimOutcome(s,b.id,h,"claim-1","unknown","2027-12-01").state;
  assert.equal(recordClaimRequest(s,b.id,h,"claim-2","2027-12-01").changed,false);
  s=recordClaimOutcome(s,b.id,h,"claim-1","paid","2027-12-01").state;assert.equal(s.distributionPayments.length,1);
  assert.equal(recordClaimOutcome(s,b.id,h,"claim-1","paid","2027-12-01").changed,false);assert.equal(s.investorIncomes.length,0);
});
test("S06-B 12 interest periods 48000, two principals 200000, settlement and two disposals",()=>{
 let s=fixture();
 for(const e of s.debtInterestEvents){s=snapshot(s,e.recordDate);s=createDebtInterestBatch(s,e.id).state;let b=s.distributions.at(-1);s=confirmDebtBatch(s,b.id).state;for(const l of b.items)s=payMockDistributionLine(s,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;}
 assert.equal(s.debtInterestEvents.length,12);assert.equal(Math.round(s.investorIncomes.reduce((n,i)=>n+i.amount,0)*1e6),48000000000);
 s=principal(s);const b=s.distributions.at(-1);s=confirmDebtBatch(s,b.id).state;for(const l of b.items)s=payMockDistributionLine(s,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;
 assert.deepEqual(b.items.map(l=>l.amount),[200000,200000]);s=settleDebtRegistry(s,"OFF-3001").state;const d=disposeDebtTokens(s,"OFF-3001","2027-12-02");assert.equal(d.changed,true,d.error);s=d.state;assert.equal(disposeDebtTokens(s,"OFF-3001","2027-12-02").changed,false);assert.equal(s.tokens.filter(t=>t.operation==="到期模拟处置").length,2);assert.equal(completeDebt(s,"OFF-3001","2027-12-02").changed,true);
});
test("S06-B discounted subscription does not alter contractual principal",()=>{
 const s=fixture();s.offerings[0].price=90;s.offerings[0].confirmationSnapshot.offeringTerms.price=90;s.debtSchedules=[];s.debtInterestEvents=[];
 const r=createDebtSchedule(s,"OFF-3001","2026-12-04");assert.equal(r.changed,true,r.error);assert.equal(r.state.debtSchedules[0].principal,400000);
});

function soleTransfer(amount) {
 const s=fixture();const [seller,buyer]=s.holders;const sellerOrder=seller.orderId;
 s.orders=s.orders.filter(o=>o.id===sellerOrder);s.payments=s.payments.filter(p=>p.orderId===sellerOrder);s.allocations=s.allocations.filter(a=>a.orderId===sellerOrder);s.tokens=s.tokens.filter(t=>t.orderId===sellerOrder);
 Object.assign(s.orders[0],{requested:4000,confirmed:4000,amount:400000});Object.assign(s.payments[0],{expected:400000,received:400000});
 Object.assign(s.allocations[0],{quantity:4000,rights:400000});s.tokens[0].amount=4000;
 Object.assign(seller,{rights:400000-amount*100,tokens:4000-amount});
 Object.assign(buyer,{orderId:"TRANSFER-NEW",allocationId:undefined,registrationEventId:"TRANSFER-NEW",effectiveAt:"2027-06-01T12:00:00+08:00",rights:amount*100,tokens:amount});
 s.tokens.push({id:"TRANSFER-NEW",offeringId:"OFF-3001",orderId:sellerOrder,sourceHolderId:seller.id,targetHolderId:buyer.id,sequence:1,operation:"Transfer / 转让",amount,status:"模拟确认",time:buyer.effectiveAt,tx:"SANDBOX-LEGAL-TRANSFER"});
 return s;
}

test("S06-B original sole 400000 holder transfers 200000 to a newly registered holder",()=>{
 const s=soleTransfer(2000);
 const pre=snapshot(s,"2027-05-31").holderSnapshots[0];assert.equal(pre.lines.length,1);assert.equal(pre.lines[0].rights,400000);
 const post=principal(s);assert.deepEqual(post.distributions[0].items.map(l=>l.amount),[200000,200000]);
  let life=s;
 for(const e of life.debtInterestEvents){life=snapshot(life,e.recordDate);life=createDebtInterestBatch(life,e.id).state;const b=life.distributions.at(-1);life=confirmDebtBatch(life,b.id).state;for(const l of b.items)life=payMockDistributionLine(life,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;}
 life=principal(life);const b=life.distributions.at(-1);life=confirmDebtBatch(life,b.id).state;for(const l of b.items)life=payMockDistributionLine(life,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;
 life=settleDebtRegistry(life,"OFF-3001").state;const d=disposeDebtTokens(life,"OFF-3001","2027-12-01");assert.equal(d.changed,true,d.error);life=completeDebt(d.state,"OFF-3001","2027-12-01").state;
 assert.equal(parseIssuerState(serializeIssuerState(life),"v4",emptyState).source,"v4","新受让人完整清偿与Token处置后必须可重载");
 assert.equal(disposeDebtTokens(life,"OFF-3001","2027-12-01").changed,false);
 const noEvidence=structuredClone(s);delete noEvidence.holders[1].registrationEventId;assert.equal(createHolderSnapshot(noEvidence,"OFF-3001","2027-12-01","2027-12-01").changed,false);
});

test("S06-B independent review: partial history loss rejects snapshot and unpaid batch",()=>{
 let s=fixture();const lost=s.holders[1].orderId;
 const fixed=snapshot(s);
 const lose=x=>{x.holders=x.holders.filter(h=>h.orderId!==lost);x.tokens=x.tokens.filter(t=>t.orderId!==lost);return x};
 s=lose(s);const r=createHolderSnapshot(s,"OFF-3001","2027-12-01","2027-12-01");assert.equal(r.changed,false);assert.match(r.error,/缺少唯一有效登记历史/);
 assert.equal(createDebtPrincipalBatch(lose(fixed),"OFF-3001").changed,false);
 s=fixture();s.tokens=s.tokens.filter(t=>t.orderId!==lost);s.holders[1].tokens=0;assert.match(createHolderSnapshot(s,"OFF-3001","2027-12-01","2027-12-01").error,/缺少唯一最终交付历史/);
});

test("S06-B independent review: full transfer keeps zero-balance history and disposes only actual holder",()=>{
  let life=soleTransfer(4000);
 for(const e of life.debtInterestEvents){life=snapshot(life,e.recordDate);life=createDebtInterestBatch(life,e.id).state;const b=life.distributions.at(-1);life=confirmDebtBatch(life,b.id).state;for(const l of b.items)life=payMockDistributionLine(life,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;}
 life=principal(life);const b=life.distributions.at(-1);life=confirmDebtBatch(life,b.id).state;for(const l of b.items)life=payMockDistributionLine(life,b.id,l.holderId,b.id+":"+l.holderId,"success","2027-12-01").state;
 life=settleDebtRegistry(life,"OFF-3001").state;const d=disposeDebtTokens(life,"OFF-3001","2027-12-01");assert.equal(d.changed,true,d.error);life=completeDebt(d.state,"OFF-3001","2027-12-01").state;
 assert.equal(parseIssuerState(serializeIssuerState(life),"v4",emptyState).source,"v4","新受让人完整清偿与Token处置后必须可重载");
 assert.equal(disposeDebtTokens(life,"OFF-3001","2027-12-01").changed,false);
 assert.equal(life.holders.length,2);assert.deepEqual(life.holders.map(h=>h.tokens),[0,0]);assert.equal(life.tokens.filter(t=>t.operation==="到期模拟处置").length,1);assert.equal(life.debtCompletions.length,1);
});
