import test from 'node:test';
import assert from 'node:assert/strict';
import { newAccount } from './account.ts';
import { advanceFulfillment, beginPayment, canResumePayment, createOrder, orderComplete, orderVisibleTo, paymentTarget, readAllOrders, remainingUnits, resolvePayment, saveOrder } from './subscription.ts';
import { mockDocumentText } from './legalDocs.ts';

const m = {kind:'m'};
const v = {kind:'v',issuerSlug:'harbor'};
const now=Date.parse('2026-11-26T08:00:00Z');
const residence={id:'residence-01',issuerId:'harbor',issuerSlug:'harbor',issuerName:'海岚资产',title:'住宅收益计划',category:'住宅物业',right:'收益参与权',status:'认购中',listing:'active',priceCents:10000,minimumCents:100000,maxUnits:500,availableUnits:25,documents:[{name:'认购协议',version:'Mock v1'},{name:'权益条款',version:'Mock v1'},{name:'风险披露',version:'Mock v1'}],terms:[['收益来源','核实后的净收益']],risk:'经营收入存在波动'};
const mAccount={...newAccount(m,'same@example.test','now','op-m'),kyc:'approved'};
const otherMAccount={...newAccount(m,'other@example.test','now','op-m2'),kyc:'approved'};
const vAccount={...newAccount(v,'same@example.test','now','op-v'),kyc:'approved'};
test('document preview keeps rights, risks and non-signature semantics without a false file claim',()=>{
  for(const document of residence.documents){
    const text=mockDocumentText(residence,document.name).join('\n');
    assert.ok(mockDocumentText(residence,document.name).length>=3);
    assert.match(text,/文件预览内容|预览/);
    assert.match(text,/不构成|不产生/);
    assert.doesNotMatch(text,/正式法律文件原件已提供|有效电子签署已完成/);
  }
  assert.match(mockDocumentText(residence,'权益条款').join(''),/核实后的净收益/);
  assert.match(mockDocumentText(residence,'风险披露').join(''),/经营收入存在波动/);
});
test('order creation requires KYC, all documents, visibility and capacity',()=>{
  assert.match(createOrder(residence,null,m,10,'a',[],now,true).error,/登录/);
  assert.match(createOrder(residence,{...mAccount,kyc:'processing'},m,10,'a',[],now,true).error,/KYC/);
  assert.match(createOrder(residence,mAccount,m,10,'a',[],now,false).error,/文件/);
  assert.match(createOrder(residence,mAccount,m,26,'a',[],now,true).error,/容量/);
  assert.match(createOrder({...residence,listing:'pending'},mAccount,m,10,'a',[],now,true).error,/不可认购/);
  const first=createOrder(residence,mAccount,m,15,'first',[],now,true).order;
  assert.equal(first.legalSignatureValid,false);
  assert.equal(first.amountCents,150000);
  assert.equal(remainingUnits(residence,[first],now),10);
  assert.match(createOrder(residence,vAccount,v,11,'second',[first],now,true).error,/容量/);
  assert.equal(createOrder(residence,mAccount,m,15,'first',[first],now,true).order.id,first.id);
  assert.match(createOrder(residence,vAccount,v,15,'first',[first],now,true).error,/其他认购/);
  assert.equal(orderVisibleTo(first,mAccount,m),true);
  assert.equal(orderVisibleTo(first,vAccount,v),false);
  assert.equal(orderVisibleTo(first,otherMAccount,m),false);
  assert.match(createOrder(residence,otherMAccount,m,15,'first',[first],now,true).error,/其他认购/);
});
test('payment, allocation, registration and delivery advance independently',()=>{
  let order=createOrder(residence,mAccount,m,10,'flow',[],now,true).order;
  assert.equal(orderComplete(order),false);
  assert.match(beginPayment(order,'','receiver',new Date(now).toISOString()).error,/分别确认/);
  order=beginPayment(order,'payer','receiver',new Date(now).toISOString()).order;
  assert.equal(order.payment,'broadcast');
  assert.equal(order.allocation,'pending');
  assert.match(beginPayment(order,'payer','receiver',new Date(now).toISOString()).error,/原付款/);
  assert.deepEqual(advanceFulfillment(order,new Date(now).toISOString()),order);
  order=resolvePayment(order,'matched',new Date(now+1000).toISOString());
  assert.equal(order.delivery,'pending');
  for(const expected of ['allocation','registration','delivery']) {
    order=advanceFulfillment(order,new Date(now+2000).toISOString());
    assert.equal(order[expected],'confirmed');
    if(expected!=='delivery') assert.equal(orderComplete(order),false);
  }
  assert.equal(orderComplete(order),true);
  assert.deepEqual(advanceFulfillment(order,new Date(now+3000).toISOString()),order);
});
test('joint demo registration follows shared business date while audit update remains real time',()=>{
  let order=createOrder(residence,mAccount,m,10,'business-date',[],now,true).order;
  order={...order,payment:'matched'};
  const at='2026-12-09T12:00:00Z';
  order=advanceFulfillment(order,at,'2026-12-06');
  order=advanceFulfillment(order,at,'2026-12-06');
  assert.equal(order.registeredAt,'2026-12-06T12:00:00+08:00');
  assert.equal(order.updatedAt,at);
});

test('partial allocation records actual units and exact refundable difference',()=>{
  let order=createOrder(residence,mAccount,m,10,'partial',[],now,true).order;
  order=advanceFulfillment({...order,payment:'matched'},'2026-12-09T12:00:00Z',undefined,6);
  assert.equal(order.allocatedUnits,6);
  assert.equal(order.refundDueCents,4*order.priceCents);
  assert.equal(order.refund,'under-review');
  assert.equal(remainingUnits(residence,[order],now),19);
});
test('failed and unknown payment never imply allocation or delivery',()=>{
  const order=createOrder(residence,mAccount,m,10,'failure',[],now,true).order;
  const broadcast=beginPayment(order,'payer','receiver',new Date(now).toISOString()).order;
  for(const result of ['failed','unknown']) {
    const settled=resolvePayment(broadcast,result,new Date(now+1000).toISOString());
    assert.equal(settled.payment,result);
    assert.deepEqual(advanceFulfillment(settled,new Date(now+2000).toISOString()),settled);
    assert.equal(orderComplete(settled),false);
    assert.equal(remainingUnits(residence,[settled],now+2000),result==='failed'?25:15);
  }
  assert.equal(remainingUnits(residence,[order],now+16*60_000),25);
});

test('an existing request cannot silently accept a different quote', () => {
  const order = createOrder(residence,mAccount,m,13,'original',[],now,true).order;
  const retry = (offer,units) => createOrder(offer,mAccount,m,units,'original',[order],now+1,true);
  assert.equal(retry(residence,13).order,order);
  assert.ok(retry(residence,15).error);
  assert.ok(retry({...residence,priceCents:9000},13).error);
  assert.ok(retry({...residence,documents:[{name:'认购协议',version:'v2'}]},13).error);
  assert.ok(retry({...residence,sourcePublicationId:'new-version'},13).error);
});

test('only a current, unchanged and unpaid order can resume payment', () => {
  const order = createOrder(residence,mAccount,m,10,'resume',[],now,true).order;
  assert.ok(canResumePayment(order,residence,now));
  assert.equal(canResumePayment(order,residence,Date.parse(order.expiresAt)),false);
  for (const change of [{payment:'unknown'},{payment:'matched'},{refund:'processing'},{exception:'rollback'},{amountCents:1}])
    assert.equal(canResumePayment({...order,...change},residence,now),false);
});

test('published orders require a verified, dedicated OP escrow matching the quote and current publication', () => {
  const escrow = { address:'0x'+'a'.repeat(40), offeringId:'residence-01', publicationId:'pub1', chainId:10, verified:true };
  const offer = { ...residence, sourcePublicationId:'pub1', escrow };
  const order = createOrder(offer,mAccount,m,10,'escrow',[],now,true).order;
  const pay = current => beginPayment(order,'payer','receiver',new Date(now).toISOString(),current);
  assert.equal(pay(offer).order.escrowAddress,escrow.address);
  for (const change of [{verified:false},{address:'0x123'},{address:'0x'+'0'.repeat(40)},
    {chainId:1},{offeringId:'other'},{publicationId:'old'},{address:'0x'+'b'.repeat(40)}]) {
    assert.ok(pay({...offer,escrow:{...escrow,...change}}).error);
  }
  assert.ok(pay({...offer,escrow:undefined}).error);
  assert.ok(pay({...offer,equity:{collectionWalletAddress:escrow.address}}).error);
  assert.ok(pay(undefined).error);
});

test('an old V site can pay locally and reload the matched payment without an issuer receipt', t => {
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  t.after(() => {
    for (const name of ['document', 'window', 'localStorage']) {
      if (previous[name]) Object.defineProperty(globalThis, name, previous[name]);
      else delete globalThis[name];
    }
  });
  const rows = new Map();
  globalThis.localStorage = {
    get length() { return rows.size; },
    key: index => [...rows.keys()][index],
    getItem: key => rows.get(key) ?? null,
    setItem: (key, value) => rows.set(key, value),
  };
  globalThis.document = { querySelector: () => ({ getAttribute: () => 'v1.1' }) };
  globalThis.window = { location: new URL('http://127.0.0.1/v/harbor/subscribe/residence-01/payment?closureDemo=normal') };

  const offer = { ...residence, sourcePublicationId: 'pub1' };
  const draft = createOrder(offer, vAccount, v, 10, 'legacy', [], now, true).order;
  const legacy = { ...draft, escrowAddress: undefined };
  const pay = current => beginPayment(legacy, 'payer', 'receiver', new Date(now).toISOString(), current);
  const payment = pay(offer).order;
  assert.match(payment.escrowAddress, /^0x[0-9a-f]{40}$/);
  assert.equal(payment.escrowAddress, draft.escrowAddress);
  assert.notEqual(paymentTarget({ ...offer, sourcePublicationId: 'pub2' }), payment.escrowAddress);
  assert.ok(pay({ ...offer, equity: { collectionWalletAddress: payment.escrowAddress } }).error);
  const matched = resolvePayment(payment, 'matched', new Date(now).toISOString());
  saveOrder(matched);
  let elapsed = 0;
  t.mock.method(Date, 'now', () => now + elapsed);
  const read = () => readAllOrders().find(row => row.id === legacy.id);
  assert.equal(read().payment, 'matched');
  assert.equal(read().allocation, 'pending');
  elapsed = 4000;
  assert.equal(read().allocation, 'confirmed');
  assert.equal(read().registration, 'pending');
  elapsed = 8000;
  assert.equal(read().registration, 'confirmed');
  assert.equal(read().delivery, 'pending');
  elapsed = 12000;
  assert.equal(orderComplete(read()), true);
  const deliveredAt = read().deliveredAt;
  elapsed = 60000;
  assert.equal(read().deliveredAt, deliveredAt);

  for (const change of [{ payment:'failed' }, { payment:'unknown' }, { exception:'rollback' },
    { refund:'processing' }, { allocation:'unknown' }]) {
    saveOrder({ ...matched, ...change });
    assert.equal(read().registration, 'pending');
    assert.equal(read().delivery, 'pending');
  }

  window.location = new URL('https://example.invalid/v/harbor');
  assert.ok(pay(offer).error);
});
