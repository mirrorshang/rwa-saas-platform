import { investorRoute } from './issuerPublicScope.ts';
import { formalServiceError } from './formalCopy';
import React, { useEffect, useState } from 'react';
import { basePath, type Channel } from './domain';
import { activeAccount, emailError, newAccount, normalizeEmail, otpError, readAccount, safeAccountReturn, saveAccount, signOut, withMpcResult, type AccountRecord, type KycStatus } from './account';
import { TicketPanel } from './OrdersPage';
import { issuers } from './data';
import { WalletPanel } from './WalletPanel';

const labels: Record<KycStatus,string> = {
  'not-started':'未开始', processing:'认证中', supplement:'待补件', approved:'已通过',
  failed:'未通过', expired:'已过期', unknown:'结果待核实'
};
const mpcLabels = { creating:'创建中', ready:'已就绪', failed:'创建失败', unknown:'结果待核实', 'service-gated':'暂不可用' } as const;
const sections = [
  ['','账户概览'],['/profile','基本资料'],['/kyc','身份认证'],['/wallets','钱包管理'],['/tickets','我的工单']
] as const;

export function AccountPage({ channel, section }: { channel: Channel; section: string }) {
  const root = basePath(channel);
  const demoMode = true;
  const channelName = channel.kind === 'm' ? '总投资者平台' : issuers[channel.issuerSlug as keyof typeof issuers]?.name || '企业投资者平台';
  const from = new URLSearchParams(location.search).get('from');
  const back = investorRoute(safeAccountReturn(channel,from));
  const returnLink = from ? back : investorRoute(root + '/opportunities');
  const [account,setAccount] = useState<AccountRecord | null>(() => activeAccount(channel));
  const [email,setEmail] = useState('');
  const [code,setCode] = useState('');
  const [consent,setConsent] = useState(false);
  const [challenge,setChallenge] = useState<{email:string;issuedAt:number;used:boolean} | null>(null);
  const [seconds,setSeconds] = useState(0);
  const [error,setError] = useState('');
  const [statusNote,setStatusNote] = useState('');
  const [kycProfile,setKycProfile] = useState(() => account?.kycProfile || { fullName:'', nationality:'', documentType:'护照', documentNumber:'', documentFile:'' });
  const submitKyc = () => {
    if (!account) return;
    if (Object.values(kycProfile).some(value => !value.trim())) return setStatusNote('请填写完整身份信息并选择证明材料');
    update(withMpcResult({ ...account, kyc:'approved', kycProfile, kycUpdatedAt:new Date().toISOString() }, 'ready'));
    setStatusNote('身份认证已通过，钱包已就绪');
  };
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds-1),1000);
    return () => window.clearTimeout(timer);
  },[seconds]);
  const update = (next: AccountRecord) => { saveAccount(channel,next); setAccount(next); };
  const accountLink = (suffix: string) => investorRoute(root + '/account' + suffix + (from ? '?from=' + encodeURIComponent(from) : ''));
  if (!account && !demoMode) return <main className="container inner-page account-login"><div className="account-intro"><p className="eyebrow">ACCOUNT</p><h1>邮箱登录</h1><p>{channelName}的账户服务尚未开放。当前暂无法登录或创建账户。</p></div><section className="content-panel login-panel"><h2>服务暂不可用</h2><p>您可以继续浏览公开项目。认证和交易服务开放后，登录将在此处提供。</p><a className="button button-secondary" href={returnLink}>返回项目浏览</a></section></main>;
  if (!account) {
    const send = () => {
      const problem = emailError(email);
      if (problem) { setError(formalServiceError(problem)); return; }
      setChallenge({ email:normalizeEmail(email), issuedAt:Date.now(), used:false });
      setCode('246810'); setSeconds(30); setError('');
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
    return <main className="container inner-page account-login"><div className="account-intro"><p className="eyebrow">ACCOUNT</p><h1>邮箱登录</h1><p>使用邮箱登录{channelName}。</p></div><section className="content-panel login-panel"><label className="field-label" htmlFor="account-email">邮箱地址</label><input id="account-email" type="email" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setError(''); }} placeholder="investor@example.com" /><button className="button button-secondary" type="button" onClick={send} disabled={seconds > 0}>{seconds ? seconds + ' 秒后可重发' : '获取验证码'}</button>{challenge && <><label className="field-label" htmlFor="account-code">六位验证码</label><input id="account-code" inputMode="numeric" maxLength={6} value={code} onChange={event => setCode(event.target.value)} placeholder="输入六位验证码" /><label className="check-row"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />首次登录时，我已阅读使用条款与隐私政策</label><button className="button" type="button" onClick={verify}>验证并登录</button></>}{error && <p className="form-error" role="alert">{error}</p>}</section><p className="account-login-note">未登录仍可浏览公开项目。验证成功将返回原项目或认购页面。</p></main>;
  }
  const logout = () => {
    signOut(channel);
    location.replace(investorRoute(root));
  };
  const profile = account.kycProfile?.documentNumber === 'DEMO-PASSPORT-2026'
    ? { ...account.kycProfile, fullName: '投资者', documentFile: '身份证明.pdf' }
    : account.kycProfile;
  const editable = ['not-started','supplement','failed','expired'].includes(account.kyc);
  return <main className="container inner-page account-center">
    <div className="page-head">
      <div><p className="eyebrow">ACCOUNT</p><h1>我的账户</h1><p>{channelName}</p></div>
      <a className="text-link" href={returnLink}>{from ? '返回原页面' : '浏览投资机会'} →</a>
    </div>
    <div className="account-layout">
      <nav className="account-sidebar" aria-label="账户菜单">
        {sections.map(([suffix,label]) => <a key={suffix} aria-current={section === suffix ? 'page' : undefined}
          className={section === suffix ? 'active' : ''} href={accountLink(suffix)}>{label}</a>)}
        <button type="button" className="account-exit" onClick={logout}>退出登录</button>
      </nav>
      <div className="account-body">
        {section === '' && <section className="content-panel">
          <h2>账户概览</h2>
          <div className="account-rows">
            <div><span>身份认证</span><b>{labels[account.kyc]}</b><a href={accountLink('/kyc')}>{editable ? '去认证' : '查看认证记录'} →</a></div>
            <div><span>平台钱包</span><b>{mpcLabels[account.mpc]}</b><a href={accountLink('/wallets')}>管理钱包 →</a></div>
            <div><span>默认收付款钱包</span><b>{account.defaultWallet === 'own' ? '自有钱包' : account.defaultWallet === 'mpc' ? '平台 MPC 钱包' : '尚未设置'}</b><a href={accountLink('/wallets')}>更改设置 →</a></div>
          </div>
          <div className="account-cta"><a className="button" href={account.kyc==='approved' ? investorRoute(root+'/investments') : accountLink('/kyc')}>{account.kyc==='approved' ? '查看我的投资' : '查看认证状态'}</a></div>
        </section>}
        {section === '/profile' && <section className="content-panel">
          <h2>基本资料</h2>
          <dl className="account-facts">
            <div><dt>登录邮箱</dt><dd>{account.email}</dd></div>
            <div><dt>账户范围</dt><dd>{channelName}</dd></div>
            <div><dt>开户时间</dt><dd>{new Date(account.createdAt).toLocaleString('zh-CN')}</dd></div>
            <div><dt>认证姓名</dt><dd>{account.kyc==='approved' && profile ? profile.fullName : '暂无已核实姓名'}</dd></div>
          </dl>
        </section>}
        {section === '/kyc' && <section className="content-panel">
          <div className="account-title"><h2>身份认证</h2><span className={'account-pill '+(account.kyc==='approved'?'success':'')}>{labels[account.kyc]}</span></div>
          {account.kycUpdatedAt && <p className="hint">审核状态更新于 {new Date(account.kycUpdatedAt).toLocaleString('zh-CN')}</p>}
          {profile && account.kyc !== 'not-started' && <>
            <h3>已提交资料</h3>
            <dl className="account-facts">
              <div><dt>姓名</dt><dd>{profile.fullName}</dd></div><div><dt>国籍或地区</dt><dd>{profile.nationality}</dd></div>
              <div><dt>证件类型</dt><dd>{profile.documentType}</dd></div><div><dt>证件号码</dt><dd>•••• {profile.documentNumber.length > 4 ? profile.documentNumber.slice(-4) : ''}</dd></div>
              <div><dt>证明材料</dt><dd>{profile.documentFile}</dd></div>
            </dl>
          </>}
          {!editable && !profile && <p>暂无可查看的认证资料。</p>}
          {editable && <><p>仅保存材料名称，请勿提供敏感证件原件。</p>
      <div className="identity-form">
        <label>姓名<input value={kycProfile.fullName} onChange={event => setKycProfile({ ...kycProfile, fullName:event.target.value })} /></label>
        <label>国籍或地区<input value={kycProfile.nationality} onChange={event => setKycProfile({ ...kycProfile, nationality:event.target.value })} /></label>
        <label>证件类型<select value={kycProfile.documentType} onChange={event => setKycProfile({ ...kycProfile, documentType:event.target.value })}><option>护照</option><option>身份证</option></select></label>
        <label>证件号码<input value={kycProfile.documentNumber} onChange={event => setKycProfile({ ...kycProfile, documentNumber:event.target.value })} /></label>
        <label>证明材料<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={event => setKycProfile({ ...kycProfile, documentFile:event.target.files?.[0]?.name || '' })} />{kycProfile.documentFile && <small>已选材料 · {kycProfile.documentFile}</small>}</label>
      </div><div className="account-cta"><button className="button" type="button" onClick={submitKyc}>提交认证</button></div>
          </>}
          {statusNote && <p role="status" className="hint">{statusNote}</p>}
          <div className="account-cta"><a className="text-link" href={returnLink}>{from ? '返回原项目' : '浏览投资机会'} →</a></div>
        </section>}
        {section === '/wallets' && <WalletPanel account={account} update={update} channel={channel} status={mpcLabels[account.mpc]} kycUrl={accountLink('/kyc')}/>}
        {section === '/tickets' && <TicketPanel channel={channel} account={account} />}
      </div>
    </div>
  </main>;
}
