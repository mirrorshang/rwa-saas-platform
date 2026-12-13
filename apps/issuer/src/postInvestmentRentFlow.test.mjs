import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { appendPostInvestmentScenarios } from './postInvestmentScenarios.ts';
import { createHolderSnapshot } from './issuerModule03.ts';
import { createRentReport,confirmRentReport,createRentBatch,confirmRentBatch } from './issuerModule04.ts';
const at='2026-12-13T00:00:00Z';
function report(s,id,amount,sourceReportId){const r=createRentReport(s,{offeringId:id,period:'2026-12',recordDate:'2026-12-12',sourceAmount:amount,deductionsU:0,proofFile:s.mockEvidenceFiles.find(f=>f.id==='PI-RENT-PROOF'),sourceReportId,at});assert.equal(r.changed,true,r.error);s=r.state;const row=s.rentReports.at(-1);return confirmRentReport(s,row.id,at).state;}
test('部分发行新租金完整创建确认为60；冻结历史600不改，增量幂等',()=>{
  const base=acceptanceSandbox(),history=JSON.stringify([base.holderSnapshots,base.rentReports,base.distributions]);
  let s=appendPostInvestmentScenarios(base);assert.equal(appendPostInvestmentScenarios(s),s);
  assert.equal(JSON.stringify([base.holderSnapshots,base.rentReports,base.distributions]),history);
  s=report(s,'PIO-PART',600);let r=createRentBatch(s,s.rentReports.at(-1).id,at);assert.equal(r.changed,true,r.error);s=r.state;const b=s.distributions.at(-1);assert.equal(b.gross,60);assert.deepEqual(b.items.map(l=>l.amount),[30,30]);
  r=confirmRentBatch(s,b.id);assert.equal(r.changed,true,r.error);assert.equal(createRentBatch(r.state,b.reportId,at).changed,false);
  assert.equal(s.distributions.find(b=>b.id==='DST-1001').gross,600);
});
test('同物业多期引用同源600，6%+4%总60；不能复制来源或重复分配',()=>{
  let s=appendPostInvestmentScenarios(acceptanceSandbox());s=report(s,'PIO-MULTI-A',600);const source=s.rentReports.at(-1).id;
  const a=createRentBatch(s,source,at);assert.equal(a.changed,true,a.error);s=confirmRentBatch(a.state,a.state.distributions.at(-1).id).state;
  assert.equal(createRentReport(s,{offeringId:'PIO-MULTI-B',period:'2026-12',recordDate:'2026-12-12',sourceAmount:600,deductionsU:0,proofFile:s.mockEvidenceFiles[0],at}).changed,false);
  s=report(s,'PIO-MULTI-B',600,source);const b=createRentBatch(s,s.rentReports.at(-1).id,at);assert.equal(b.changed,true,b.error);
  assert.deepEqual(b.state.distributions.slice(-2).map(b=>b.gross),[36,24]);
});
test('转让后的新快照4/5/1按900分36/45/9；100%分全部600',()=>{
  let s=appendPostInvestmentScenarios(acceptanceSandbox());s=createHolderSnapshot(s,'SBO-RE-RENT','2026-12-12',at).state;s=report(s,'SBO-RE-RENT',900);
  let r=createRentBatch(s,s.rentReports.at(-1).id,at);assert.equal(r.changed,true,r.error);assert.deepEqual(r.state.distributions.at(-1).items.map(l=>l.amount).sort((a,b)=>a-b),[9,36,45]);
  s=report(r.state,'PIO-FULL',600);r=createRentBatch(s,s.rentReports.at(-1).id,at);assert.equal(r.state.distributions.at(-1).gross,600);
});
