import {issuerBusinessText, issuerRecordName} from './issuerPresentation';
import { useState } from 'react';
import type { AppState, Wallet } from './data';
import { sandboxWalletBalance, transferSandboxWallet, authorizeSandboxWallet, querySandboxWalletAuthorization } from './sandboxWallet';

export function SandboxWalletTransfer({ state, wallet, setState }: { state: AppState; wallet: Wallet; setState: React.Dispatch<React.SetStateAction<AppState>> }) {
  const [recipient,setRecipient] = useState('');
  const [amount,setAmount] = useState('');
  const [review,setReview] = useState(false);
  const [message,setMessage] = useState('');
  const [requestId,setRequestId] = useState('');
  const [outcome,setOutcome] = useState<'success'|'failed'|'unknown'>('success');
  const balance = sandboxWalletBalance(state,wallet.id);
  const preview = () => {
    const id = `SBOUT-${crypto.randomUUID()}`;
    const result = transferSandboxWallet(state,{ walletId: wallet.id,recipient,amount,requestId: id,at: new Date().toISOString() });
    if (result.error) { setMessage(result.error); return; }
    setRequestId(id); setMessage(''); setReview(true);
  };
  return <div className="sandbox-transfer">
    <p className="body-copy">转出仅更新当前工作区余额，不涉及实际签名或链上交易。认购托管款与退款不通过此入口处理。</p>
    <p>可用余额：{balance === undefined ? '待核实' : `${(balance / 1_000_000).toLocaleString("zh-CN",{maximumFractionDigits:6})} USDT`} · 网络费：0 USDT（仅供参考）</p>
    <label className="field"><span>目标地址</span><input value={recipient} onChange={e => {setRecipient(e.target.value);setReview(false);}} placeholder="0x 地址" /></label>
    <label className="field"><span>转出数量（USDT）</span><input inputMode="decimal" value={amount} onChange={e => {setAmount(e.target.value);setReview(false);}} placeholder="最多 6 位小数" /></label>
    {!review && <button className="btn secondary" type="button" onClick={preview}>预览 转出</button>}
    {review && <div className="card">
      <h4>确认 转出</h4><p className="body-copy">{wallet.network} · USDT · {issuerRecordName(wallet.name)}</p><p className="body-copy">目标：{recipient}</p><p>数量：{amount} USDT</p>
      <button className="btn secondary" onClick={() => setReview(false)}>返回修改</button>{' '}
      <label className="field"><span>授权响应场景</span><select value={outcome} onChange={e=>setOutcome(e.target.value as typeof outcome)}><option value="success">授权成功</option><option value="failed">授权失败</option><option value="unknown">结果待核实</option></select></label>
      <button className="btn primary" onClick={() => {
        setState(current => { const result = authorizeSandboxWallet(current,{walletId: wallet.id,recipient,amount,requestId,at: new Date().toISOString()},outcome); queueMicrotask(() => setMessage(result.error || (outcome==='success'?'工作区余额已更新，未发生实际转账':outcome==='failed'?'授权失败；未扣款或广播':'原授权结果待核实；未计成功，请查询原请求'))); return result.state; });
        setReview(false);
      }}>{issuerBusinessText(wallet.type.includes('MPC') ? 'MPC 授权并转出' : '所有者授权并转出')}</button>
    </div>}
    {message && <p role="status">{issuerBusinessText(message)}</p>}
    {state.sandboxWalletLedger?.authorizations?.filter(a=>a.walletId===wallet.id).map(a=><div className="file-box" key={a.requestId}><span>{a.requestId} · {a.amount} USDT · {a.reason && issuerBusinessText(a.reason)}</span>{a.status==='unknown'&&<button onClick={()=>{const r=querySandboxWalletAuthorization(state,a.requestId);setMessage(r.error||'已查询原授权请求：结果仍待核实，未重复扣款');}}>查询原授权请求</button>}</div>)}
  </div>;
}
