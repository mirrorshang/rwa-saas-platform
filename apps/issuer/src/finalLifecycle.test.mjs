import { deliverJointOrder } from './jointSettlement.ts';
import { orderProgress } from './projectCentered.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { finalProductDemo } from './finalProductDemo.ts';
import { syncJointOrders, confirmJointEquityPayment } from './jointOrderSync.ts';
import { publishJointState } from './jointTestState.ts';
import { allocateMockOrder, registerMockHolder } from './issuerModule03.ts';

function memory() {
  const m = new Map();
  return { get length(){return m.size}, key:i=>[...m.keys()][i]??null,
    getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v), removeItem:k=>m.delete(k) };
}

test('final V orders require Issuer confirmation, survive replay and stay in the same scenario', async () => {
  globalThis.window = { location:{search:'?closureDemo=normal',pathname:'/v/sandbox-cg', hostname:'127.0.0.1'} };
  globalThis.document = { querySelector:()=>({getAttribute:()=>'v1.1'}) };
  globalThis.localStorage = memory();
  globalThis.sessionStorage = memory();
  const {specialistStorage} = await import('./postInvestmentDemoStorage.ts?bridge');
  const {saveOrder,readAllOrders} = await import('../../investor-portal/src/subscription.ts');
  const {saveAccount} = await import('../../investor-portal/src/account.ts');
  const {chargeDemoWallet} = await import('../../investor-portal/src/demoBalance.ts');
  const store = specialistStorage(localStorage);
  const email='qa@example.test', channelPath='/v/sandbox-cg', accountId=channelPath+':'+email;
  saveAccount({kind:'v',issuerSlug:'sandbox-cg'},{id:accountId,email,kyc:'approved'});
  let state=finalProductDemo();
  const count=state.orders.length;
  for (const [id,units] of [['SBO-RE-A',2],['SBO-DEBT-A',3],['SBO-EQ-NEW',10]]) {
    const priceCents=state.offerings.find(o=>o.id===id).price*100;
    const order={id:'mock-'+id,requestId:id,channelPath,accountId,issuerId:'sandbox-cg',
      offeringId:'sandbox-cg--'+id,sourcePublicationId:'PUB-'+id,units,priceCents,amountCents:units*priceCents,
      paymentWallet:'Mock MPC',tokenReceiver:'0x'+'2'.repeat(40),payment:'matched',paymentReference:'Mock-TX-'+id,allocation:'confirmed',delivery:'confirmed',registration:'confirmed'};
    saveOrder(order);
    assert.equal(localStorage.getItem('rwa-mock-order:'+order.id),null);
    state=syncJointOrders(state,store,true);
    assert.equal(store.getItem('rwa-mock-account:'+encodeURIComponent(channelPath)+':'+encodeURIComponent(email)),null);
    const row=state.orders.find(o=>o.requestKey===id);
    assert.equal(row?.status,'待付款');
    const at='2026-12-14T09:00:00+08:00';
    assert.ok(confirmJointEquityPayment(state,store,row.id,at).error);
    assert.equal(orderProgress(state,row).status,'待付款');
    chargeDemoWallet(accountId,order.id,order.amountCents);
    state=syncJointOrders(state,store,true);
    const pending=orderProgress(state,state.orders.find(o=>o.id===row.id));
    assert.equal(pending.status,'付款确认中');
    assert.equal(pending.steps[1].state,'processing');
    assert.equal(pending.steps[2].state,'not-started');
    assert.equal(pending.escrowMinor,0);
    assert.equal(pending.receiptLabel,'—');
    assert.equal(state.payments.some(p=>p.orderId===row.id),false);
    assert.equal(allocateMockOrder(state,row.id,at).changed,false);
    state=confirmJointEquityPayment(state,store,row.id,at,true).state;
    assert.equal(orderProgress(state,row).view.receivedAmountMinor,0);
    state=allocateMockOrder(state,row.id,at).state;
    state=registerMockHolder(state,row.id,at).state;
    const delivered=deliverJointOrder(state,row.id,at);
    assert.equal(delivered.error,undefined);
    state=delivered.state;
    assert.equal(state.tokenQueryEvidence.observations.at(-1).to,order.tokenReceiver);
    assert.equal(orderProgress(state,row).view.receivedAmountMinor,units*priceCents*10000);
    assert.equal(deliverJointOrder(state,row.id,at).changed,false);
    state=syncJointOrders(state,store,true);
    publishJointState(store,state,true);
    const result=readAllOrders().find(o=>o.id===order.id);
    assert.equal(result.delivery,'confirmed');
    assert.equal(result.allocatedUnits,units);
    assert.equal(result.payment,'matched');
    assert.equal(state.tokens.filter(t=>t.orderId===row.id).length,1);
  }
  assert.equal(state.orders.length,count+3);
  assert.equal(state.investors.find(i=>i.requestKey==='joint:'+accountId).offeringIds.length,3);
  window.location.search='?closureDemo=exception';
  assert.deepEqual(readAllOrders(),[]);
});
