import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {authorizeSandboxWallet,querySandboxWalletAuthorization,sandboxWalletBalance} from './sandboxWallet.ts';
test('failed and unknown authorization retain original request without debit or duplicate broadcast',()=>{
 const s=acceptanceSandbox(),input={walletId:'SBW-MPC',recipient:'0x9999999999999999999999999999999999999999',amount:'1',requestId:'AUTH-1',at:'2026-12-12T00:00:00Z'};
 const failed=authorizeSandboxWallet(s,input,'failed');assert.equal(failed.error,undefined);assert.equal(sandboxWalletBalance(failed.state,input.walletId),sandboxWalletBalance(s,input.walletId));
 const unknown=authorizeSandboxWallet(s,input,'unknown');assert.equal(unknown.error,undefined);
 assert.equal(querySandboxWalletAuthorization(unknown.state,'AUTH-1').state,unknown.state);
 assert.equal(authorizeSandboxWallet(unknown.state,input,'success').state,unknown.state);
 assert.ok(authorizeSandboxWallet(unknown.state,{...input,requestId:'AUTH-2'},'success').error);
});
