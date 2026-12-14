import { formalServiceError } from './formalCopy';
import React, { useEffect, useState } from 'react';
import { basePath, type Channel } from './domain';
import { activeAccount, emailError, newAccount, normalizeEmail, otpError, readAccount, safeAccountReturn, saveAccount, signOut, withDefaultWallet, withMpcResult, withOwnWallet, type AccountRecord, type KycStatus } from './account';
import { TicketPanel } from './OrdersPage';
import { issuers } from './data';
import { demoBalanceMicroU } from './demoBalance';

const labels: Record<KycStatus,string> = {
  'not-started':'未开始', processing:'认证中', supplement:'待补件', approved:'已通过',
  failed:'未通过', expired:'已过期', unknown:'结果待核实'
};
const mpcLabels = { creating:'创建中', ready:'已就绪', failed:'创建失败', unknown:'结果待核实', 'service-gated':'待服务准入' } as const;
const sections = [
  ['','账户概览'],['/profile','基本资料'],['/kyc','身份认证'],['/wallets','钱包管理'],['/security','账户安全'],['/tickets','我的工单']
] as const;

export function AccountPage({ channel, section }: { channel: Channel; section: string }) {
  const root = basePath(channel);
  const demoMode = true;
  const channelName = channel.kind === 'm' ? '总投资者平台' : issuers[channel.issuerSlug as keyof typeof issuers]?.name || '企业投资者平台';
  const from = new URLSearchParams(location.search).get('from');
  const back = safeAccountReturn(channel,from);
  const returnLink = from ? back : root + '/opportunities';
  const [account,setAccount] = useState<AccountRecord | null>(() => activeAccount(channel));
  const [email,setEmail] = useState('');
  const [code,setCode] = useState('');
  const [consent,setConsent] = useState(false);
  const [challenge,setChallenge] = useState<{email:string;issuedAt:number;used:boolean} | null>(null);
  const [seconds,setSeconds] = useState(0);
  const [error,setError] = useState('');
  const [statusNote,setStatusNote] = useState('');
  const [kycProfile,setKycProfile] = useState(() => account?.kycProfile || { fullName:'', nationality:'', documentType:'护照', documentNumber:'', documentFile:'' });
  const fillKyc = () => setKycProfile({ fullName:'演示投资者', nationality:'中国', documentType:'护照', documentNumber:'DEMO-PASSPORT-2026', documentFile:'演示身份证明.pdf' });
  const submitKyc = () => {
    if (!account) return;
    if (Object.values(kycProfile).some(value => !value.trim())) return setStatusNote('请填写全部演示身份信息并选择证明材料');
    update(withMpcResult({ ...account, kyc:'approved', kycProfile, kycUpdatedAt:new Date().toISOString() }, 'ready'));
    setStatusNote('模拟身份审核已通过，演示钱包已就绪');
  };
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds-1),1000);
    return () => window.clearTimeout(timer);
  },[seconds]);
  const update = (next: AccountRecord) => { saveAccount(channel,next); setAccount(next); };
  const accountLink = (suffix: string) => root + '/account' + suffix + (from ? '?from=' + encodeURIComponent(from) : '');
  if (!account && !demoMode) return <main className="container inner-page account-login"><div className="account-intro"><p className="eyebrow">ACCOUNT</p><h1>邮箱登录</h1><p>{channelName}的账户服务尚未开放。当前暂无法登录或创建账户。</p></div><section className="content-panel login-panel"><h2>服务暂不可用</h2><p>您可以继续浏览公开项目。认证和交易服务开放后，登录将在此处提供。</p><a className="button button-secondary" href={returnLink}>返回项目浏览</a></section></main>;
  if (!account) {
    const send = () => {
      const problem = emailError(email);
      if (problem) { setError(formalServiceError(problem)); return; }
      setChallenge({ email:normalizeEmail(email), issuedAt:Date.now(), used:false });
      setCode(''); setSeconds(30); setError('');
    };
    const verify = () => {
      if (!challenge || challenge.email !== normalizeEmail(email)) { setError('请重新获取当前邮箱的验证码'); return; }
      const problem = otpError(code,challenge.issuedAt,Date.now(),challenge.used);
      if (problem) { setError(formalServiceError(problem)); return; }
      const existing = readAccount(channel,email);
      if (!existing && !consent) { setError('首次建号需确认已查看必要协议与隐私政策'); return; }
      setChallenge({ ...challenge, used:true });
      const next = existing || newAccount(channel,email,new Date().toISOString(),crypto.randomUUID());
      update(next);
      location.href = back;
    };
    return <main className="container inner-page account-login"><div className="account-intro"><p className="eyebrow">ACCOUNT</p><h1>邮箱登录</h1><p>当前为 {channelName}独立账户。请使用当前渠道账户登录。</p></div><section className="content-panel login-panel"><label className="field-label" htmlFor="account-email">邮箱地址</label><input id="account-email" type="email" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setError(''); }} placeholder="investor@example.com" /><button className="button button-secondary" type="button" onClick={send} disabled={seconds > 0}>{seconds ? seconds + ' 秒后可重发' : '获取验证码'}</button>{challenge && <><p className="hint" role="status">演示验证码：<strong>246810</strong></p><label className="field-label" htmlFor="account-code">六位验证码</label><input id="account-code" inputMode="numeric" maxLength={6} value={code} onChange={event => setCode(event.target.value)} placeholder="输入六位验证码" /><label className="check-row"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />首次建号时确认已查看必要协议与隐私政策</label><p className="hint">当前阅读确认不构成有效法律签署。</p><button className="button" type="button" onClick={verify}>验证并登录</button></>}{error && <p className="form-error" role="alert">{error}</p>}</section><p className="account-login-note">未登录仍可浏览公开项目。验证成功将返回原项目或认购页面。</p></main>;
  }
  return <main className="container inner-page"><div className="page-head"><div><p className="eyebrow">ACCOUNT</p><h1>我的账户</h1><p>{account.email} · {channelName}</p></div><a className="text-link" href={returnLink}>{from ? '返回原页面' : '浏览投资机会'} →</a></div><div className="account-layout"><nav className="account-sidebar" aria-label="账户菜单">{sections.map(([suffix,label]) => <a key={suffix} className={section === suffix ? 'active' : ''} href={accountLink(suffix)}>{label}</a>)}</nav><div className="account-body">
    {section === '' && <section className="content-panel"><h2>账户概览</h2><div className="info-grid"><div><small>登录邮箱</small><strong>{account.email}</strong></div><div><small>身份认证</small><strong>{labels[account.kyc]}</strong></div><div><small>平台钱包</small><strong>{mpcLabels[account.mpc]}</strong></div><div><small>默认钱包</small><strong>{account.defaultWallet === 'own' ? '已验证自有钱包' : account.defaultWallet === 'mpc' ? '平台钱包' : '尚未设置'}</strong></div></div><p>浏览项目无需身份认证；提交真实认购前须完成身份与投资资格核验。账户与认证状态请以正式服务核验结果为准。</p><a className="text-link" href={accountLink('/kyc')}>查看认证状态 →</a></section>}
    {section === '/profile' && <section className="content-panel"><h2>基本资料</h2><div className="info-grid"><div><small>邮箱</small><strong>{account.email}</strong></div><div><small>账户范围</small><strong>{channelName}</strong></div><div><small>创建时间</small><strong>{new Date(account.createdAt).toLocaleString('zh-CN')}</strong></div><div><small>个人 / 机构资料</small><strong>尚未提交</strong></div></div><p>身份资料服务尚未开放，请勿在此输入真实证件或机构材料。</p></section>}
    {section === '/kyc' && <section className="content-panel"><h2>身份认证</h2><div className="account-status"><span>当前记录</span><strong>{labels[account.kyc]}</strong></div><p>填写模拟身份资料，提交后自动返回演示审核结果。请勿填写真实证件信息。</p>
      <div className="demo-account-controls">
        <label>姓名<input value={kycProfile.fullName} onChange={event => setKycProfile({ ...kycProfile, fullName:event.target.value })} /></label>
        <label>国籍或地区<input value={kycProfile.nationality} onChange={event => setKycProfile({ ...kycProfile, nationality:event.target.value })} /></label>
        <label>证件类型<select value={kycProfile.documentType} onChange={event => setKycProfile({ ...kycProfile, documentType:event.target.value })}><option>护照</option><option>身份证</option></select></label>
        <label>模拟证件号码<input value={kycProfile.documentNumber} onChange={event => setKycProfile({ ...kycProfile, documentNumber:event.target.value })} /></label>
        <label>模拟证明材料<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={event => setKycProfile({ ...kycProfile, documentFile:event.target.files?.[0]?.name || '' })} /></label>
      </div><div className="demo-controls"><button className="button button-secondary" type="button" onClick={fillKyc}>一键填入演示资料</button><button className="button" type="button" onClick={submitKyc}>提交模拟认证</button></div>
      {statusNote && <p className="hint" role="status">{statusNote}</p>}<a className="text-link" href={returnLink}>返回原项目 →</a></section>}
    {section === '/wallets' && <><section className="content-panel"><h2>平台钱包</h2><div className="account-status"><span>分配状态</span><strong>{mpcLabels[account.mpc]}</strong></div>{account.mpcAddress && <p>地址：{account.mpcAddress.replace(/^Mock\s*/i, '')}</p>}<p>演示 USDT 余额：<strong>{(demoBalanceMicroU(account.id)/1_000_000).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 6 })} USDT</strong></p><p className="hint">本页余额与地址仅供产品演示，不能用于真实收付款。</p></section><section className="content-panel"><h2>自有钱包</h2><p>真实钱包连接和签名验证尚未开放。输入地址本身不能证明持有权。</p>{account.ownAddress && <p>已记录地址：{account.ownAddress} · {account.ownVerified ? '已记录验证结果' : '未验证'}</p>}</section></>}
    {section === '/security' && <section className="content-panel"><h2>账户安全</h2><p>请保护账户安全，不要在此输入密码、私钥、助记词或验证码。</p><button className="button button-secondary" type="button" onClick={() => { signOut(channel); location.href=accountLink(''); }}>退出当前渠道账户</button></section>}
    {section === '/tickets' && <TicketPanel channel={channel} account={account} />}
  </div></div></main>;
}
