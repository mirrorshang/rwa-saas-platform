import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import {finalProductDemo} from './finalProductDemo.ts';
import { demoState } from './data.ts';
import { deliveryIssues, deliveredTokens, orderProgress, financeRows, completedOrderRows, publicationResult } from './projectCentered.ts';
import { lifecycleView } from './postInvestmentLifecycle.ts';
test('完成、未付款及未交付订单统一口径；正常无退款不制造未知',()=>{
 const s=finalProductDemo('normal');const o=s.orders.find(o=>o.id==='ORD-3001');
 const v=orderProgress(s,o);assert.equal(v.status,'已完成');assert.equal(v.refund.label,'—');assert.equal(v.steps.length,7);assert.ok(v.steps.every(s=>s.state==='complete'));
 assert.ok(completedOrderRows(s,[o]).some(row=>row[0]===o.id));
 const pending={...o,id:'R2-WAIT',status:'待付款',payment:'待付款',delivery:'未开始'};s.orders.push(pending);const w=orderProgress(s,pending);assert.equal(w.status,'待付款');assert.equal(w.refund.label,'—');assert.equal(w.receiptLabel,'—');assert.equal(w.steps[2].state,'not-started');
});
test('缺少实际Transfer不能完成；部分退款不误标整单退款；历史清偿保留订单完成',()=>{
 const s=acceptanceSandbox();const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal&&!p.refundEvidence);const o=s.orders.find(o=>o.id===p.orderId);p.fundsEvidence.transferTo='0x'+'f'.repeat(40);
 assert.equal(orderProgress(s,o).category,'异常');assert.equal(completedOrderRows(s,[o]).length,0);
 const old=demoState();assert.notEqual(orderProgress(old,old.orders.find(o=>o.status==='已完成')).status,'已完成');
 const cleared=finalProductDemo('normal');for(const o of cleared.orders.filter(o=>cleared.payments.some(p=>p.orderId===o.id&&p.fundsEvidence?.deliveryFinal))){const h=cleared.holders.find(h=>h.orderId===o.id);if(h?.registration==='模拟已清偿')assert.equal(orderProgress(cleared,o).status,'已完成');}
});
test('交付以原 Mint 证据为准，异常或缺源不误报完成，保留登记和独立到账',()=>{
 for (const [s,ok] of [[finalProductDemo('exception'),false],[acceptanceSandbox(),false],[finalProductDemo('normal'),true]]) {
  const o=s.orders.find(x=>x.id==='ORD-3001');
  const v=orderProgress(s,o);
  assert.equal(v.complete,ok);
  assert.equal(deliveredTokens(s,o.offeringId,deliveryIssues(s)),ok?1000:undefined);
  assert.equal(v.steps[4].state,'complete');
  assert.equal(v.steps[5].state,ok?'complete':'unknown');
  assert.equal(v.steps[6].state,'complete');
  assert.equal(v.receiptLabel,'10,000 USDT');
  assert.equal(completedOrderRows(s,[o]).length,ok?1:0);
 }
});

test('财务去重与权威汇总一致；普通业务等待不进异常',()=>{
 const s=acceptanceSandbox(),rows=financeRows(s);assert.equal(rows.reduce((n,r)=>n+r.view.receivedAmountMinor,0),91000000000);
 const p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal);s.payments.push({...structuredClone(p),id:'R2-DUP'});assert.equal(financeRows(s).reduce((n,r)=>n+r.view.receivedAmountMinor,0),91000000000);
 const normal=financeRows(s).filter(r=>r.payment.status==='最终匹配'&&!r.payment.refundEvidence&&r.progress.category!=='异常'&&!r.progress.refund.visible&&!['延迟','异常'].includes(r.view.evidence?.syncStatus||''));assert.ok(normal.length);assert.ok(normal.every(r=>!r.issue));
});
test('已发布零订单及完成发行仍有义务可运营；发行结果保持已发布',()=>{
 const s=acceptanceSandbox();const o=s.offerings.find(o=>o.publicationStatus==='Sandbox 已发布');const copy={...structuredClone(o),id:'R2-ZERO',phase:'Completed',status:'已完成'};s.offerings.push(copy);
 const v=lifecycleView(s,copy.id);assert.ok(v);assert.equal(v.status,'尚未产生履约义务');assert.equal(publicationResult(s,copy),'已发布');assert.equal(lifecycleView(s,'SBO-EQ-DRAFT'),undefined);
});

test('同托管事件冲突在订单与财务统一隔离，不计企业到账',()=>{const s=acceptanceSandbox(),p=s.payments.find(p=>p.fundsEvidence?.deliveryFinal);const duplicate={...structuredClone(p),id:'R2-CONFLICT'};duplicate.fundsEvidence.deliveryTxHash='0x'+'e'.repeat(64);duplicate.fundsEvidence.mintTxHash=duplicate.fundsEvidence.deliveryTxHash;s.payments.push(duplicate);const row=financeRows(s).find(r=>r.payment.id===p.id);assert.equal(row.view.receivedAmountMinor,0);assert.equal(row.progress.complete,false);});

test('实配已交付但差额未最终退款不进入完成CSV，仍保留已交付事实',()=>{const s=finalProductDemo('normal'),p=s.payments.find(p=>p.id==='PAY-3001'),o=s.orders.find(o=>o.id===p.orderId);p.fundsEvidence.escrowAmountMinor+=1000000;const v=orderProgress(s,o);assert.equal(v.complete,false);assert.equal(v.steps[5].state,'complete');assert.equal(v.steps[6].state,'complete');assert.equal(v.refund.label,'差额待退款');assert.equal(completedOrderRows(s,[o]).length,0);});
