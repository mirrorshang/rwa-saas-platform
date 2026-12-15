import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {finalFulfillmentScenarios} from './finalFulfillmentScenarios.ts';
import {fulfillmentTasks,prepareFulfillment} from './projectFulfillment.ts';
import {revisePendingRentReport,createRentReport,confirmRentReport,createRentBatch,recordClaimRequest,fundClaimBatch,openClaimBatch,supplementClaimFunding} from './issuerModule04.ts';
import {createHolderSnapshot} from './issuerModule03.ts';
import {batchOperationView} from './distributionOperations.ts';
import {contractPlan} from './fulfillmentTerms.ts';
const at='2026-12-14T03:00:00Z';
test('到期且无登记权益的计划计入历史，不产生待办或支付',()=>{
 const s=prepareFulfillment(acceptanceSandbox());
 const tasks=fulfillmentTasks(s);
 const old=tasks.find(t=>t.offeringId==='SBO-DEBT-A'&&t.dueDate==='2026-11-01');
 assert.equal(old.future,false);
 assert.equal(old.needsAction,false);
 assert.equal(old.complete,true);
 assert.equal(old.amount,0);
 assert.ok(tasks.filter(t=>t.future).every(t=>t.dueDate>s.sandboxClock));
 assert.ok(tasks.some(t=>t.offeringId==='SBO-DEBT-A'&&t.dueDate==='2026-12-01'&&t.overdue));
});

test('正常演示：四周期、零订单、零收益、部分领取及跨期同源自洽；准备与刷新幂等',()=>{
 const s=finalFulfillmentScenarios(),raw=JSON.stringify(s),tasks=fulfillmentTasks(s),again=fulfillmentTasks(s);
 assert.equal(JSON.stringify(s),raw);assert.deepEqual(tasks,again);assert.equal(prepareFulfillment(s),s);
 assert.equal(new Set(tasks.map(t=>t.key)).size,tasks.length);
 const empty=tasks.find(t=>t.offeringId==='PFO-EMPTY'&&t.status==='暂无有效权益');assert.equal(empty.status,'暂无有效权益');assert.equal(empty.overdue,false);
 const open=tasks.find(t=>t.offeringId==='PFO-OPEN'&&t.batchId);assert.equal(open.needsAction,false);assert.equal(open.overdue,false);
 const zero=tasks.find(t=>t.offeringId==='PFO-ZERO'&&t.status==='本期无应付');assert.equal(zero.amount,0);assert.equal(zero.needsAction,false);assert.equal(s.distributions.some(b=>b.offeringId==='PFO-ZERO'),false);
 for(const id of ['MONTH','QUARTER','HALF','YEAR'])assert.ok(contractPlan(s.offerings.find(o=>o.id==='PFO-'+id).confirmationSnapshot.instrument).rows.length>0);
 const shared=s.rentReports.filter(r=>['PFO-MONTH','PFO-MONTH-B'].includes(r.offeringId)&&r.period==='2026-09');
 assert.equal(shared.length,2);assert.equal(shared[0].sourceReportId,shared[1].sourceReportId);assert.equal(s.distributions.filter(b=>shared.some(r=>r.id===b.reportId)).reduce((n,b)=>n+b.gross,0),125);
});
test('更正仅限原待确认来源，拒绝覆盖已确认、过期版本及共享收益',()=>{
 const s=finalFulfillmentScenarios();
 const input={offeringId:'PFO-MONTH-B',period:'2026-11',periodFrom:'2026-11-01',periodTo:'2026-11-30',recordDate:'2026-11-30',sourceAmount:800,deductionsU:200,proofFile:s.mockEvidenceFiles.find(f=>f.id==='PF-RENT-PROOF'),at};
 const saved=createRentReport(s,input).state,original=saved.rentReports.at(-1);
 const revised=revisePendingRentReport(saved,original,{...input,sourceAmount:900}).state;
 const report=revised.rentReports.at(-1);
 assert.equal(revised.rentReports.length,saved.rentReports.length);
 assert.equal(report.id,original.id);
 assert.equal(report.netU,700);
 assert.equal(report.status,'待确认');
 assert.equal(revisePendingRentReport(revised,original,input).changed,false);
 const shared=createRentReport(saved,{...input,offeringId:'PFO-MONTH',sourceReportId:original.id});
 assert.ok(shared.changed,shared.error);
 assert.equal(revisePendingRentReport(shared.state,original,input).changed,false);
 const confirmed=confirmRentReport(revised,report.id,at).state;
 assert.equal(revisePendingRentReport(confirmed,report,input).changed,false);
});

test('半年实际收入按合同期间分配；重叠月份、负收益及重复批次被拒绝',()=>{
 let s=finalFulfillmentScenarios();const input={offeringId:'PFO-HALF',period:'2026-06-01～2026-11-30',periodFrom:'2026-06-01',periodTo:'2026-11-30',recordDate:'2026-11-30',sourceAmount:2000,deductionsU:0,proofFile:s.mockEvidenceFiles.find(f=>f.id==='PF-RENT-PROOF'),at};
 let r=createRentReport(s,input);assert.equal(r.changed,true,r.error);s=r.state;const report=s.rentReports.at(-1);s=confirmRentReport(s,report.id,at).state;s=createHolderSnapshot(s,input.offeringId,input.recordDate,at).state;r=createRentBatch(s,report.id,at);assert.equal(r.changed,true,r.error);assert.equal(r.state.distributions.at(-1).gross,100);
 assert.equal(createRentBatch(r.state,report.id,at).changed,false);
 assert.equal(createRentReport(r.state,{...input,period:'2026-08',periodFrom:'2026-08-01',periodTo:'2026-08-31'}).changed,false);
 assert.equal(createRentReport(finalFulfillmentScenarios(),{...input,sourceAmount:10,deductionsU:11}).changed,false);
});
test('部分备付继续原批次，足额但未开放不能领取；明确开放后才允许原Claim',()=>{
 let s=finalFulfillmentScenarios();const b=s.distributions.find(b=>b.offeringId==='PFO-PARTIAL'),l=b.items[0];assert.equal(batchOperationView(s,b).funded,40);
 assert.equal(recordClaimRequest(s,b.id,l.holderId,'NO-EARLY',at).changed,false);
 let r=supplementClaimFunding(s,b.id,at);assert.equal(r.changed,true,r.error);s=r.state;assert.equal(batchOperationView(s,s.distributions.find(x=>x.id===b.id)).status,'待开放领取');
 assert.equal(recordClaimRequest(s,b.id,l.holderId,'NO-EARLY',at).changed,false);
 r=openClaimBatch(s,b.id,at);assert.equal(r.changed,true,r.error);s=r.state;assert.equal(recordClaimRequest(s,b.id,l.holderId,'LEGAL',at).changed,true);
 assert.equal(openClaimBatch(s,b.id,at).changed,false);assert.equal(fundClaimBatch(s,b.id,at).changed,false);
});
test('异常独立演示仅按原失败和Unknown恢复待办；跨日不重复已有批次',()=>{
 const s=finalFulfillmentScenarios('exception'),tasks=fulfillmentTasks(s);
 for(const id of ['PFO-FAILED','PFO-UNKNOWN'])assert.equal(tasks.find(t=>t.offeringId===id&&t.batchId).needsAction,true);
 const next=prepareFulfillment({...s,sandboxClock:'2026-12-15'});assert.equal(next.distributions.length,s.distributions.length);assert.equal(new Set(fulfillmentTasks(next).map(t=>t.key)).size,fulfillmentTasks(next).length);
});

test("月度与年度真实来源都按固定合同期间处理；零收益不产生付款",()=>{for(const [id,from,to,amount,expected] of [["PFO-YEAR","2025-12-01","2026-11-30",12000,600],["PFO-MONTH","2026-10-01","2026-10-31",1000,100]]){let state=finalFulfillmentScenarios();let r=createRentReport(state,{offeringId:id,period:from.slice(0,7)===to.slice(0,7)?from.slice(0,7):from+"～"+to,periodFrom:from,periodTo:to,recordDate:to,sourceAmount:amount,deductionsU:0,proofFile:state.mockEvidenceFiles.find(f=>f.id==="PF-RENT-PROOF"),at});assert.equal(r.changed,true,r.error);const report=r.state.rentReports.at(-1);state=confirmRentReport(r.state,report.id,at).state;state=createHolderSnapshot(state,id,to,at).state;r=createRentBatch(state,report.id,at);assert.equal(r.changed,true,r.error);assert.equal(r.state.distributions.at(-1).gross,expected);}});
