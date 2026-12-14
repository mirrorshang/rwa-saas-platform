import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { tokenRecordView, tokenContractView } from './tokenEvidence.ts';
test('历史Mint200/本金20000与清偿后的当前0/0分开，同交易不同Log',()=>{
  const s=acceptanceSandbox(),t=s.tokens.find(t=>t.id==='TOK-3009'),v=tokenRecordView(s,t);
  assert.equal(v.fundsVerified,true);assert.equal(v.reconciliation,'待核对（链上证据缺源）');assert.equal(v.receipt.receivedAmountMinor,20000e6);
  assert.notEqual(v.receipt.evidence.mintLogIndex,v.receipt.evidence.transferLogIndex);
  assert.equal(v.eventBalances[0].afterToken,200);assert.equal(v.current[0].tokens,0);assert.equal(v.current[0].rights,0);
});
test('Unknown、错误钱包、重复Mint和缺源都不能最终一致',()=>{
  for(const mutate of [s=>s.tokens.find(t=>t.id==='TOK-3007').status='Unknown',s=>s.payments.find(p=>p.orderId==='ORD-3018').fundsEvidence.transferTo='0x'+'f'.repeat(40),s=>s.tokens.push({...s.tokens.find(t=>t.id==='TOK-3007'),id:'DUP'}),s=>s.payments=[]]){
    const s=acceptanceSandbox();mutate(s);assert.equal(tokenRecordView(s,s.tokens.find(t=>t.id==='TOK-3007')).fundsVerified,false);
  }
});
test('多期容量沿用共享授权，不以Mint或余额反推，转让详情不套Mint检查',()=>{
  const s=acceptanceSandbox(),o=s.offerings.find(o=>o.id==='SBO-EQ-OLD'),v=tokenContractView(s,o);
  assert.equal(v.authorizedTokens,100000);assert.equal(v.plannedTokens,1000);assert.equal(v.reservedTokens+v.allocatedTokens+v.remainingTokens,100000);
  const transfer=tokenRecordView(s,s.tokens.find(t=>t.id==='SBT-TRANSFER-1'));
  assert.equal(transfer.kind,'transfer');assert.equal(transfer.eventBalances.length,2);assert.equal(transfer.eventBalances.find(b=>b.holderId===s.tokens.find(t=>t.id==='SBT-TRANSFER-1').sourceHolderId).beforeToken,100);
});
