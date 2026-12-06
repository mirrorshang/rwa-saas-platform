import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const out=path.join(root,'docs/V1.1/S06/evidence/final-20261205');
const raw=fs.readFileSync(path.join(root,'docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json'));
const ledger=JSON.parse(raw).issuer;
const rows=ledger.debtInterestEvents.map(event=>{
 const batch=ledger.distributions.find(b=>b.interestEventId===event.id);
 const payments=ledger.distributionPayments.filter(p=>p.batchId===batch?.id);
 const days=(Date.parse(event.accrualTo)-Date.parse(event.accrualFrom))/86400000;
 const expected=Number((400000n*12n*BigInt(days)*1000000n+18250n)/36500n)/1e6;
 assert.equal(event.days,days);assert.equal(event.amount,expected);
 assert.equal(payments.length,2);assert.equal(payments.every(p=>p.status==='已支付'),true);
 assert.equal(Math.round(payments.reduce((n,p)=>n+p.amount,0)*1e6),Math.round(expected*1e6));
 return {eventId:event.id,period:event.period,days,expectedU:expected,batchId:batch.id,snapshotId:batch.holderSnapshotId,
  payments:payments.map(p=>({id:p.id,holderId:p.holderId,amount:p.amount,status:p.status,request:p.intentId}))};
});
assert.equal(rows.length,12);assert.equal(rows.reduce((n,r)=>n+r.days,0),365);
assert.equal(Math.round(rows.reduce((n,r)=>n+r.expectedU,0)*1e6),48000e6);
const principal=ledger.distributions.find(b=>b.eventType==='债权本金');
const principalPayments=ledger.distributionPayments.filter(p=>p.batchId===principal.id);
assert.deepEqual(principalPayments.map(p=>p.amount),[200000,200000]);
assert.equal(new Set(principalPayments.map(p=>p.holderId)).size,2);
assert.equal(principalPayments.every(p=>p.status==='已支付'),true);
const reconciliation={mode:'Historical actual ledger independently recalculated; not a new current-browser 12-payment claim',
 sourceSha256:createHash('sha256').update(raw).digest('hex'),interest:rows,interestTotalU:48000,
 principal:{batchId:principal.id,snapshotId:principal.holderSnapshotId,payments:principalPayments,remainingU:0},
 holders:ledger.holders.map(h=>({id:h.id,rights:h.rights,tokens:h.tokens,registration:h.registration})),
 disposal:ledger.tokens.filter(t=>t.operation==='到期模拟处置'),completions:ledger.debtCompletions};
fs.writeFileSync(path.join(out,'historical-ledger-reconciliation.json'),JSON.stringify(reconciliation,null,2));
const builds=[];
for(const end of ['issuer','vm'])for(const file of fs.readdirSync(path.join(out,'build',end,'assets'))){
 const content=fs.readFileSync(path.join(out,'build',end,'assets',file));
 builds.push({end,file,bytes:content.length,sha256:createHash('sha256').update(content).digest('hex')});
}
fs.writeFileSync(path.join(out,'build-provenance.json'),JSON.stringify({issuerSource:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 vmSource:'30e3468ab19a1f709dc128f2b8246dce53865a42',assets:builds},null,2));
console.log(JSON.stringify({periods:rows.length,interestU:48000,principalU:400000,remainingU:0,assets:builds.length}));
