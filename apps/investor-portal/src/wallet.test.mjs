import test from 'node:test';
import assert from 'node:assert/strict';
import { newAccount, withMpcResult, withOwnWallet, withDefaultWallet } from './account.ts';
import { applyMove, movementsFor, sandboxAddress, validateMove, walletKey } from './wallet.ts';
import { demoBalanceMicroU, chargeDemoWallet, creditDemoWalletMicroU } from './demoBalance.ts';

test('a selected wallet funds an order and receives a single six-decimal Claim without moving the MPC balance', t => {
  const saved=globalThis.localStorage;
  const data=new Map();
  globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
  t.after(()=>{if(saved===undefined)delete globalThis.localStorage;else globalThis.localStorage=saved});
  const base=withMpcResult(newAccount({kind:'v',issuerSlug:'sandbox-cg'},'user@example.test','now','op'),'ready');
  const address=sandboxAddress(base.id,'own');
  assert.notEqual(address,base.mpcAddress);
  const account=withDefaultWallet(withOwnWallet(base,address,true),'own');
  const id=account.id, key=walletKey(id,address);
  const move={network:'op',coin:'USDT',action:'转账',quantity:'650',to:address};
  assert.equal(applyMove(account,move,'m1'),'');
  assert.notEqual(applyMove(account,move,'m1'),'');
  assert.equal(demoBalanceMicroU(key),650000000);
  assert.equal(demoBalanceMicroU(walletKey(id,address,'op-test')),0);
  assert.equal(chargeDemoWallet(id,'test-1',60000,key),true);
  assert.equal(chargeDemoWallet(id,'test-1',60000,key),true);
  assert.equal(chargeDemoWallet(id,'test-2',6000,key),false);
  creditDemoWalletMicroU(id,'claim-1',4538356,key);
  creditDemoWalletMicroU(id,'claim-1',4538356,key);
  assert.equal(demoBalanceMicroU(key),54538356);
  assert.equal(demoBalanceMicroU(id),99350000000);
  for(const quantity of ['0','-1','1e3','1.1234567','100000','Infinity'])
    assert.equal(typeof validateMove(account,{...move,quantity}),'string');
});

test('sandbox transfers work in both directions and cannot debit an unverified address', t => {
  const saved=globalThis.localStorage;
  const data=new Map();
  globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
  t.after(()=>{if(saved===undefined)delete globalThis.localStorage;else globalThis.localStorage=saved});
  const base=withMpcResult(newAccount({kind:'m'},'demo@example.test','now','op'),'ready');
  const address=sandboxAddress(base.id,'own');
  const account=withOwnWallet(base,address,true);
  const move={network:'op-test',coin:'ETH',action:'充值',quantity:'0.000009',to:'',fromOwn:address};
  assert.equal(typeof validateMove(base,move),'string');
  assert.equal(typeof validateMove({...account,ownVerified:false},move),'string');
  assert.equal(typeof validateMove(account,{...move,fromOwn:address+'a'}),'string');
  assert.equal(applyMove(account,move,'in'),'');
  const send={...move,action:'转账',quantity:'0.000005',to:base.mpcAddress};
  assert.equal(typeof validateMove(account,{...send,to:address}),'string');
  assert.equal(applyMove(account,send,'out'),'');
  assert.equal(demoBalanceMicroU(walletKey(account.id,address,'op-test','ETH')),4);
  assert.equal(demoBalanceMicroU(walletKey(account.id,undefined,'op-test','ETH')),5);
  assert.equal(typeof validateMove(account,send),'string');
  assert.deepEqual(movementsFor(account,'op-test',address).map(row=>row.kind),['转出','充值']);
  assert.deepEqual(movementsFor(account,'op-test').map(row=>row.kind),['转入']);
  assert.deepEqual(movementsFor(account,'op'),[]);
});
