import { useState } from 'react';
import type { AppState, Wallet } from './data';
import { sandboxWalletBalance, transferSandboxWallet } from './sandboxWallet';

export function SandboxWalletTransfer({ state, wallet, setState }: { state: AppState; wallet: Wallet; setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [recipient,setRecipient] = useState('');
  const [amount,setAmount] = useState('');
  const [review,setReview] = useState(false);
  const [message,setMessage] = useState('');
  const [requestId,setRequestId] = useState('');
  const balance = sandboxWalletBalance(state,wallet.id);
  const preview = () => {
    const id = `SBOUT-${crypto.randomUUID()}`;
    const result = transferSandboxWallet(state,{ walletId: wallet.id,recipient,amount,requestId: id,at: new Date().toISOString() });
    if (result.error) { setMessage(result.error); return; }
    setRequestId(id); setMessage(''); setReview(true);
  };
  return <div className="sandbox-transfer">
    <p className="body-copy">Sandbox 模拟转出 · 仅更新本地演示账本，无真实签名或链上广播。认购托管款与退款不通过此入口处理。</p>
    <p>可用余额：{balance === undefined ? '待核实' : `${balance / 1_000_000} USDT`} · 模拟网络费：0 USDT（不模拟真实 Gas 报价）</p>
    <label className="field"><span>目标地址</span><input value={recipient} onChange={e => {setRecipient(e.target.value);setReview(false);}} placeholder="Sandbox 0x 地址" /></label>
    <label className="field"><span>转出数量（USDT）</span><input inputMode="decimal" value={amount} onChange={e => {setAmount(e.target.value);setReview(false);}} placeholder="最多 6 位小数" /></label>
    {!review && <button className="btn secondary" type="button" onClick={preview}>预览 Sandbox 转出</button>}
    {review && <div className="card">
      <h4>确认 Sandbox 模拟转出</h4><p className="body-copy">{wallet.network} · USDT · {wallet.name}</p><p className="body-copy">目标：{recipient}</p><p>数量：{amount} USDT</p>
      <button className="btn secondary" onClick={() => setReview(false)}>返回修改</button>{' '}
      <button className="btn primary" onClick={() => {
        setState(current => { const result = transferSandboxWallet(current,{walletId: wallet.id,recipient,amount,requestId,at: new Date().toISOString()}); queueMicrotask(() => setMessage(result.error || 'Sandbox 转出已模拟完成；未发生真实交易')); return result.state; });
        setReview(false);
      }}>{wallet.type.includes('MPC') ? '模拟 MPC 授权并转出' : '模拟所有者授权并转出'}</button>
    </div>}
    {message && <p role="status">{message}</p>}
  </div>;
}
