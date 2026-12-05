import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const source=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json'))).issuer;
const results=[];
for(const [version,location] of [['baseline-5e4cd7f',path.resolve(root,'../s06c-unified-distribution-safety')],['fixed-95fb0ce',root]]){
 const m=await import(pathToFileURL(location+'/apps/issuer/src/issuerModule04.ts'));
 const h=await import(pathToFileURL(location+'/apps/issuer/src/issuerModule03.ts'));
 for(const corruption of ['equal-total-wrong-split','all-history-missing']){
  let state=structuredClone(source);
  for(const key of ['holderSnapshots','distributions','distributionPayments','investorIncomes','rentReports','debtSchedules','debtInterestEvents','debtCompletions'])state[key]=[];
  state.tokens=state.tokens.filter(t=>t.operation==='Mint / 交付');
  state.holders=state.holders.map(holder=>{const a=state.allocations.find(a=>a.id===holder.allocationId);return {...holder,rights:a.rights,tokens:a.quantity,registration:'登记有效',settledAt:undefined}});
  state.instruments[0].type='收益参与权';state.offerings[0].confirmationSnapshot.instrument.type='收益参与权';
  state=h.createHolderSnapshot(state,'OFF-3001','2027-12-01','2027-12-02T00:00:00+08:00').state;
  state=m.createRentReport(state,{offeringId:'OFF-3001',period:'2027-12',recordDate:'2027-12-01',sourceAmount:2000,sourceCurrency:'USD',exchangeRate:1,deductionsU:0,proofFile:{id:'FINAL-PROOF',name:'rent.pdf',category:'收益依据',status:'可引用'},at:'2027-12-02'}).state;
  state=m.confirmRentReport(state,'RPT-3001','2027-12-02').state;
  const made=m.createRentBatch(state,'RPT-3001','2027-12-02','claim');
  assert.equal(made.changed,true,made.error);state=made.state;
  if(corruption==='equal-total-wrong-split'){state.distributions[0].items[0].amount=1500;state.distributions[0].items[1].amount=500}
  else {state.orders=[];state.allocations=[];state.holders=[];state.tokens=[]}
  const steps=[];
  for(const [name,fn] of [['confirm',s=>m.confirmRentBatch(s,'DST-1001')],['fund',s=>m.fundClaimBatch(s,'DST-1001','2027-12-02')],['request',s=>m.recordClaimRequest(s,'DST-1001','HOL-3001','COUNTEREXAMPLE','2027-12-02')],['paid',s=>m.recordClaimOutcome(s,'DST-1001','HOL-3001','COUNTEREXAMPLE','paid','2027-12-02')]]){
   const result=fn(state);steps.push({name,changed:result.changed,error:result.error});state=result.state;
  }
  if(version.startsWith('baseline'))assert.equal(state.distributionPayments[0]?.status,'已支付');
  else {assert.equal(steps.every(s=>s.changed===false),true);assert.equal(state.distributionPayments.length,0)}
  results.push({version,corruption,offeringId:'OFF-3001',batchId:'DST-1001',steps,payments:state.distributionPayments});
 }
}
fs.writeFileSync(path.join(root,'docs/V1.1/S06/evidence/final-20261205/security-counterexample.json'),JSON.stringify(results,null,2));
console.log(JSON.stringify(results.map(r=>({version:r.version,corruption:r.corruption,paid:r.payments.length}))));
