import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {setDefaultSandboxWallet,unbindUnusedSandboxWallet} from './sandboxWallet.ts';
test('wallet configuration rejects unverified defaults and retains every historical wallet reference',()=>{
 const s=acceptanceSandbox();s.wallets.push({id:'NEW',name:'Sandbox未验证',type:'自有钱包',address:'0x7777777777777777777777777777777777777777',network:'OP Mainnet',status:'待验证',isDefault:false});
 assert.ok(setDefaultSandboxWallet(s,'NEW').error);
 const changed=setDefaultSandboxWallet(s,'SBW-OWN');assert.equal(changed.error,undefined);assert.deepEqual(changed.state.offerings,s.offerings);
 assert.ok(unbindUnusedSandboxWallet(s,'SBW-MPC').error);assert.ok(unbindUnusedSandboxWallet(s,'SBW-OWN').error);
 const unbound=unbindUnusedSandboxWallet(s,'NEW');assert.equal(unbound.error,undefined);assert.equal(unbound.state.wallets.length,s.wallets.length-1);assert.deepEqual(unbound.state.sandboxWalletLedger,s.sandboxWalletLedger);
});
