import { investorStorage, lifecyclePrefix } from './lifecycleStorage.ts';
import { useState } from 'react';
import { testHostEnabled } from './testHost';
import { jointTestEnabled } from './jointTestState';
import { activeAccount, saveAccount, withMpcResult, type KycStatus } from './account';
import { investorRoute } from './issuerPublicScope';
import { basePath, type Channel } from './domain';
import { demoBalanceCents, setDemoBalanceCents } from './demoBalance';
import { clearJointDemoStorage } from '../../shared/demoReset';

const DATE_KEY = 'rwa-v11-demo-business-date';

export function QuickTestAssistant({ channel }: { channel: Channel }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [date, setDateValue] = useState(investorStorage().getItem(DATE_KEY) || '2026-12-06');
  const account = activeAccount(channel);
  const [kyc, setKyc] = useState<KycStatus>(account?.kyc || 'not-started');
  const [balance, setBalance] = useState(account ? String(demoBalanceCents(account.id) / 100) : '100000');
  const [paymentOutcome, setPaymentOutcome] = useState<'success' | 'failed' | 'unknown'>('success');
  const [claimOutcome, setClaimOutcome] = useState<'paid' | 'failed' | 'unknown'>('paid');
  if (!testHostEnabled() || !jointTestEnabled(investorStorage(), location.hostname)) return null;

  const applyKyc = () => {
    if (!account) return setNote('请先登录当前平台');
    saveAccount(channel, { ...(kyc === 'approved' ? withMpcResult(account, 'ready') : account), kyc, kycUpdatedAt: new Date().toISOString() });
    location.reload();
  };
  const applyBalance = () => {
    if (!account) return setNote('请先登录当前平台');
    const cents = Math.round(Number(balance) * 100);
    if (!Number.isSafeInteger(cents) || cents < 0) return setNote('请输入有效的模拟余额');
    setDemoBalanceCents(account.id, cents);
    setNote('模拟余额已更新');
  };
  const setDate = (next: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next)) return;
    investorStorage().setItem(DATE_KEY, next);
    setDateValue(next);
    location.reload();
  };
  const moveDate = (days: number) => {
    const next = new Date(`${date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + days);
    setDate(next.toISOString().slice(0, 10));
  };
  const reset = () => {
    if (!window.confirm('恢复演示场景？Issuer、V、M 的关联演示操作记录都将清除。')) return;
    clearJointDemoStorage(investorStorage(), sessionStorage);
    investorStorage().removeItem('rwa-v11-demo-issuer:cedar-demo');
    if (investorStorage().getItem('rwa-v11-demo-issuer-active') === 'cedar-demo') investorStorage().removeItem('rwa-issuer-state-v4');
    location.reload();
  };
  return <div className="quick-test-assistant">
    {open && <section className="quick-test-panel" aria-label="演示助手">
      <header><div><strong>演示助手</strong><small>{channel.kind === 'm' ? '总投资者平台' : '企业投资者平台'}</small></div><button type="button" onClick={() => setOpen(false)} aria-label="关闭">×</button></header>
      {account ? <>
        <div className="quick-test-section"><b>身份认证</b><div className="quick-test-fields"><select aria-label="KYC 状态" value={kyc} onChange={event => setKyc(event.target.value as KycStatus)}><option value="not-started">未开始</option><option value="processing">审核中</option><option value="supplement">待补件</option><option value="approved">已通过</option><option value="failed">未通过</option></select><button type="button" onClick={applyKyc}>应用状态</button></div></div>
        <div className="quick-test-section"><b>模拟 USDT 余额</b><div className="quick-test-fields"><input aria-label="模拟 USDT 余额" type="number" min="0" step="0.01" value={balance} onChange={event => setBalance(event.target.value)} /><button type="button" onClick={applyBalance}>更新余额</button></div></div>
        <div className="quick-test-section"><b>下一笔付款结果</b><div className="quick-test-fields"><select aria-label="下一笔付款结果" value={paymentOutcome} onChange={event => setPaymentOutcome(event.target.value as typeof paymentOutcome)}><option value="success">成功</option><option value="failed">失败</option><option value="unknown">待核实</option></select><button type="button" onClick={() => { investorStorage().setItem(`rwa-demo-payment-outcome:${account.id}`, paymentOutcome); setNote('下一笔付款结果已设置'); }}>设置下一笔</button></div></div>
        <div className="quick-test-section"><b>下一笔领取结果</b><div className="quick-test-fields"><select aria-label="下一笔领取结果" value={claimOutcome} onChange={event => setClaimOutcome(event.target.value as typeof claimOutcome)}><option value="paid">成功</option><option value="failed">失败</option><option value="unknown">待核实</option></select><button type="button" onClick={() => { investorStorage().setItem(`rwa-demo-claim-outcome:${account.id}`, claimOutcome); setNote('下一笔领取结果已设置'); }}>设置下一笔</button></div></div>
      </> : <div className="quick-test-section"><a className="quick-test-link" href={investorRoute(basePath(channel) + '/account')}>登录后体验账户操作 →</a></div>}
      <div className="quick-test-section"><b>演示业务日期</b><div className="quick-test-fields"><input aria-label="演示业务日期" type="date" value={date} onChange={event => setDate(event.target.value)} onBlur={event => setDate(event.target.value)} /></div><div className="quick-test-actions"><button type="button" onClick={() => moveDate(1)}>前进一天</button><button type="button" onClick={() => moveDate(30)}>前进一个月</button><button type="button" onClick={() => setDate(new Date().toISOString().slice(0, 10))}>恢复今天</button></div></div>
      {!lifecyclePrefix() && <div className="quick-test-section"><button type="button" onClick={reset}>恢复演示场景</button></div>}
      {note && <p className="quick-test-note" role="status">{note}</p>}
    </section>}
    <button className="quick-test-toggle" type="button" onClick={() => setOpen(value => !value)} aria-expanded={open}><span aria-hidden="true">✦</span><span>演示助手</span><span aria-hidden="true">{open ? '×' : '＋'}</span></button>
  </div>;
}
