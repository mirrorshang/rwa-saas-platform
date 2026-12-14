import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { sandboxWalletBalance, transferSandboxWallet } from './sandboxWallet.ts';

test('sandbox transfer debits only its wallet once and never touches escrow or refunds', () => {
  const state = acceptanceSandbox();
  const opening = sandboxWalletBalance(state, 'SBW-OWN');
  assert.equal(opening, 5000_000000);
  const input = { walletId: 'SBW-OWN', recipient: '0x0000000000000000000000000000000000000333', amount: '25.123456', requestId: 'SBOUT-TEST', at: '2026-12-12T08:00:00Z' };
  const result = transferSandboxWallet(state,input);
  assert.equal(result.error, undefined);
  assert.equal(sandboxWalletBalance(result.state,'SBW-OWN'), 4974_876544);
  assert.deepEqual(result.state.payments,state.payments);
  assert.deepEqual(transferSandboxWallet(result.state,input).state,result.state);
  assert.match(transferSandboxWallet(state,{...input,amount:'5001'}).error,/余额/);
  assert.match(transferSandboxWallet(state,{...input,recipient:'bad'}).error,/地址/);
  assert.match(transferSandboxWallet(state,{...input,amount:'0.0000001'}).error,/数量/);
});
