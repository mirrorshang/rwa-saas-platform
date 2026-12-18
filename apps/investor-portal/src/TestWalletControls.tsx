import { investorStorage } from './lifecycleStorage.ts';
import React, { useState } from 'react';
import { basePath, type Channel } from './domain';
import { activeAccount, readAccount, saveAccount, withDefaultWallet, withMpcResult, withOwnWallet, type AccountRecord } from './account';
import { internalControlAllowed } from './testHost';

/** The former wallet result controls live only inside the unified console frame. */
export function TestWalletControls({ channel }: { channel: Channel }) {
  const account = activeAccount(channel);
  const [email, setEmail] = useState(account?.email || '');
  const [address, setAddress] = useState(account?.ownAddress || '');
  const [note, setNote] = useState('');
  if (!internalControlAllowed()) return null;
  const accounts: AccountRecord[] = [];
  for (let i=0;i<investorStorage().length;i++) {
    const key=investorStorage().key(i);
    if (!key?.startsWith('rwa-mock-account:'+encodeURIComponent(basePath(channel))+':')) continue;
    try { const value=JSON.parse(investorStorage().getItem(key)||'null'); if(value?.email) accounts.push(value); } catch { /* invalid record is not selectable */ }
  }
  const update=(next: AccountRecord) => { saveAccount(channel,next); setNote('结果已保存；刷新模块查看最新状态。'); };
  return <section className="content-panel"><h2>账户选择与钱包外部结果</h2><p>仅选择本场景、当前渠道已有账户。新账户由正式登录页建立；本机验证码 246810，不发送邮件。</p>
    <label>已有账户<select value={email} onChange={e=>setEmail(e.target.value)}><option value="">请选择</option>{accounts.map(a=><option key={a.id} value={a.email}>{a.email}</option>)}</select></label>
    <button className="button" disabled={!email} onClick={()=>{const selected=readAccount(channel,email);if(selected){saveAccount(channel,selected);location.reload();}}}>选定测试账户</button>
    {account && <><p>{account.email} · MPC {account.mpc} · 默认钱包 {account.defaultWallet||'无'}</p><div className="wallet-actions">
      <button onClick={()=>update(withMpcResult(account,'ready','0x1111111111111111111111111111111111111111'))}>模拟钱包就绪</button>
      <button disabled={account.mpc!=='ready'} onClick={()=>update(withDefaultWallet(account,'mpc'))}>设为示例默认钱包 MPC</button></div>
      <label>演示钱包地址<input value={address} onChange={e=>setAddress(e.target.value)} placeholder="0x + 40 位十六进制" /></label><div className="wallet-actions">
      <button onClick={()=>{if(!/^0x[0-9a-fA-F]{40}$/.test(address.trim())){setNote('请输入有效测试地址');return;}update(withOwnWallet(account,address,false));}}>创建演示挑战</button>
      <button disabled={!account.ownAddress||account.ownVerified} onClick={()=>update(withOwnWallet(account,account.ownAddress!,true))}>模拟签名验证</button>
      <button disabled={!account.ownVerified} onClick={()=>update(withDefaultWallet(account,'own'))}>设为示例默认钱包 自有</button></div></>}
    <p role="status">{note}</p>
  </section>;
}
