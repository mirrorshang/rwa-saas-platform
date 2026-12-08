import { useEffect, useState, type FormEvent } from 'react';
import { finishLogin, generateKybScenario, issueCode, logout, prepareScenario, readPreview, resetKyb, resetPreview, setKybReview, updatePreview, usePreview, verifyCode, type KybStatus } from './data/preview';
import { Kyb } from './Kyb';
import { Wallets } from './Wallets';
import { Subscription as SubscriptionPage } from './Subscription';
import { resetSubscription, resetWallet, useBusiness } from './data/business';
import { MockBusinessControls } from './MockBusinessControls';
import { AssetRoutes } from './AssetPages';
import { setAssetScan, useAssets } from './data/assets';
import { setInstrumentScan, useInstruments } from './data/instruments';
import './styles/r2.scss';
import './styles/business.scss';
import './styles/assets.scss';
import './styles/instruments.scss';
import './styles/offerings.scss';

declare const __WDEX_DEMO_BUILD__: boolean;
const base = '/issuer-r2';
const stepsForMock = ['企业基本信息', '企业业务信息', '企业关联人员', '企业证明材料'];
const previewEnabled = (import.meta.env.DEV || __WDEX_DEMO_BUILD__)
  && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const menu: { title: string; entries: [string, string][] }[] = [
  { title: '工作台', entries: [['工作台首页', base]] },
  { title: '资产与发行', entries: [['资产管理', base + '/assets'], ['认购记录', base + '/subscription-records'], ['锁仓记录', base + '/lockups']] },
  { title: '投资者业务', entries: [['投资者门户', base + '/portal'], ['投资者与认购', base + '/investors']] },
  { title: '业务运营', entries: [['资金与结算', base + '/settlement'], ['Token 管理', base + '/tokens'], ['收益与分配', base + '/servicing'], ['数据与报告', base + '/reports']] },
  { title: '企业设置', entries: [['企业信息', base + '/settings/company'], ['企业认证', base + '/settings/kyb'], ['钱包管理', base + '/settings/wallets'], ['订阅管理', base + '/settings/subscription']] },
] ;
const allEntries = menu.flatMap(group => group.entries);
const kybText = { none: '尚未创建企业', draft: '企业资料草稿', submitted: '认证申请已提交', reviewing: '企业认证审核中', supplement: '等待补充资料', approved: '企业认证已通过', rejected: '企业认证未通过' };

function Brand() {
  return <a className="r2-brand" href="/" aria-label="WDEX SaaS 首页"><span className="r2-brand-mark"><i /><i /><i /></span><span>WDEX <b>SaaS</b></span></a>;
}

function Login() {
  const [step, setStep] = useState<'email' | 'code' | 'terms'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const fill = (event: Event) => {
      const detail = (event as CustomEvent<{ overwrite: boolean }>).detail;
      if (!email || detail.overwrite) setEmail('demo@wdex.example');
      if (step === 'code' && (!code || detail.overwrite)) setCode('123456');
    };
    window.addEventListener('r2-fill-form', fill);
    return () => window.removeEventListener('r2-fill-form', fill);
  }, [email, code, step]);
  const request = (event: FormEvent) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) { setError('请输入有效的邮箱地址。'); return; }
    const result = issueCode(normalized);
    if (result) { setError(result); return; }
    setEmail(normalized); setCode(''); setError(''); setNotice('验证码已发送，请查收邮箱。'); setStep('code');
  };
  const verify = (event: FormEvent) => {
    event.preventDefault();
    if (!code) { setError('请输入邮箱验证码。'); return; }
    if (!/^\d{6}$/.test(code)) { setError('请输入 6 位数字验证码。'); return; }
    const result = verifyCode(email, code);
    if (result) { setError(result); return; }
    setError('');
    if (readPreview().accounts.some(item => item.email === email)) {
      const failure = finishLogin(email, false);
      if (failure) setError(failure); else location.href = base;
    } else setStep('terms');
  };
  const create = (event: FormEvent) => {
    event.preventDefault();
    const result = finishLogin(email, agree);
    if (result) { setError(result); return; }
    location.href = base;
  };
  return <div className="r2-login-layout">
    <aside className="r2-login-story"><Brand /><div className="r2-login-copy"><span className="r2-kicker">企业工作台</span><h1>让资产发行<br /><em>有序发生。</em></h1><p>从企业身份到发行管理，在同一个清晰的工作台中推进每一步。</p><div className="r2-story-line"><span>01 / 身份验证</span><span>02 / 企业认证</span><span>03 / 业务开展</span></div></div><span className="r2-story-footer">WDEX SaaS · 企业服务</span></aside>
<main className="r2-login-main"><div className="r2-login-top"><a href="/">返回官网 ↗</a><span className="r2-preview-tag">演示 / 测试环境 · 数据与钱包并非真实</span></div><section className="r2-login-card">
      <div className="r2-step">账号入口 <span>／ {step === 'email' ? '01' : step === 'code' ? '02' : '03'}</span></div>
      <h2>{step === 'terms' ? '确认协议，创建账号' : '登录或创建企业账号'}</h2>
      <p className="r2-lead">{step === 'email' ? '使用企业邮箱继续。新邮箱验证成功后将自动创建账号。' : step === 'code' ? `验证码已发送至 ${email}` : '首次使用，请阅读并确认服务条款及隐私政策。'}</p>
      {step === 'email' && <form onSubmit={request}><label htmlFor="r2-email">邮箱地址</label><input id="r2-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => { setEmail(event.target.value); setError(''); }} placeholder="name@company.com" /><button className="r2-primary">获取验证码 <span>→</span></button></form>}
      {step === 'code' && <form onSubmit={verify}><label htmlFor="r2-code">邮箱验证码</label><input id="r2-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => { setCode(event.target.value); setError(''); }} placeholder="请输入 6 位数字验证码" /><button className="r2-primary">验证并继续 <span>→</span></button><div className="r2-form-links"><button type="button" onClick={request}>重新发送</button><button type="button" onClick={() => { setStep('email'); setError(''); }}>修改邮箱</button></div></form>}
      {step === 'terms' && <form onSubmit={create}><div className="r2-confirm-email">{email}</div><label className="r2-check"><input type="checkbox" checked={agree} onChange={event => setAgree(event.target.checked)} />我已阅读并同意<a href="/policies/terms" target="_blank" rel="noreferrer">《服务条款》</a>与<a href="/policies/privacy" target="_blank" rel="noreferrer">《隐私政策》</a></label><button className="r2-primary">确认并进入工作台 <span>→</span></button></form>}
      {notice && <p className="r2-notice" role="status">{notice}</p>}{error && <p className="r2-error" role="alert">{error}</p>}
      <p className="r2-assist">需要帮助？<a href="/help">查看帮助中心</a></p>
    </section><footer className="r2-login-footer">© WDEX SaaS <span>简体中文</span></footer></main><MockConsole formHasInput={Boolean(email || code)} />
  </div>;
}

function MockConsole({ formHasInput = false, hasForm = true }: { formHasInput?: boolean; hasForm?: boolean }) {
  const data = usePreview();
  const assets = useAssets(data.session || '');
  const instruments = useInstruments(data.session || '');
  const [open, setOpen] = useState(false);
  const [scanAssetId, setScanAssetId] = useState('');
  const [assetScanOutcome, setAssetScanOutcome] = useState<'passed' | 'failed'>('passed');
  const [scanInstrumentAssetId, setScanInstrumentAssetId] = useState('');
  const [resetTarget, setResetTarget] = useState<'kyb' | 'wallet' | 'subscription' | 'all' | null>(null);
  const [uboScenario, setUboScenario] = useState<'shareholding' | 'other' | 'unidentified'>('shareholding');
  const [supplementGroup, setSupplementGroup] = useState(3);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const fill = () => {
    if (!hasForm) return;
    if (formHasInput && !window.confirm('当前表单已有内容。要覆盖已填写字段吗？')) return;
    const overwrite = formHasInput;
    window.dispatchEvent(new CustomEvent('r2-fill-form', { detail: { overwrite } }));
  };
  const confirmReset = () => {
    if (resetTarget === 'kyb') { resetKyb(); location.href = base; }
    if (resetTarget === 'wallet' && data.session) resetWallet(data.session);
    if (resetTarget === 'subscription' && data.session) resetSubscription(data.session);
    if (resetTarget === 'all') { resetPreview(); location.href = base + '/login'; }
    setResetTarget(null);
  };
  return <><button className="r2-mock-toggle" type="button" onClick={() => setOpen(true)} aria-label="打开测试工具">测试工具 <span>⚙</span></button>
    {open && <div className="r2-drawer-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <aside className="r2-mock-drawer" role="dialog" aria-modal="true" aria-label="Mock 控制台">
        <header><div><small>预览环境</small><h2>测试工具</h2></div><button type="button" onClick={() => setOpen(false)} aria-label="关闭测试工具">×</button></header>
        <p className="r2-mock-warning">仅演示环境。数据、验证码与钱包均非真实服务。</p>
        <section><h3>当前上下文</h3><p>账号：{data.session || '未登录'}<br />企业：{kybText[data.kyb]}<br />页面：{location.pathname}</p></section>
        <section><h3>账号场景</h3><div className="r2-segment">{(['new', 'existing', 'restricted'] as const).map(value => <button key={value} type="button" aria-pressed={data.scenario === value} onClick={() => { if (window.confirm('切换账号场景会退出当前演示账号，确定继续吗？')) { prepareScenario(value); location.href = base + '/login'; } }}>{value === 'new' ? '新账号' : value === 'existing' ? '已有账号' : '受限账号'}</button>)}</div><p>已有账号场景邮箱：demo@wdex.example；验证码：123456</p></section>
        <section><h3>邮件与验证码</h3><select aria-label="邮件发送结果" value={data.mail} onChange={event => updatePreview({ mail: event.target.value as typeof data.mail })}><option value="ok">发送成功</option><option value="rate">频率限制</option><option value="unavailable">发送失败</option><option value="network">网络异常</option></select><select aria-label="验证码结果" value={data.code} onChange={event => updatePreview({ code: event.target.value as typeof data.code })}><option value="ok">验证成功</option><option value="wrong">验证码错误</option><option value="expired">验证码过期</option><option value="used">验证码已使用</option><option value="network">网络异常</option></select><select aria-label="文件安全扫描结果" value={data.fileScan} onChange={event => updatePreview({ fileScan: event.target.value as typeof data.fileScan })}><option value="passed">文件扫描通过</option><option value="failed">文件扫描失败</option></select></section>
        <section><h3>数据填充</h3><button className="r2-drawer-action" type="button" onClick={fill} disabled={!hasForm}>填充当前表单</button><p>{hasForm ? '仅补空字段；已有内容覆盖前需确认。文件需手动上传。' : '当前页面没有可填写的表单。'}</p><select aria-label="受益所有人场景" value={uboScenario} onChange={event => setUboScenario(event.target.value as typeof uboScenario)}><option value="shareholding">持股识别</option><option value="other">其他控制</option><option value="unidentified">无法识别 · 高管替代</option></select><button className="r2-drawer-action" type="button" disabled={!data.session || data.submissions.length > 0 || data.kyb === 'approved'} onClick={() => { if (window.confirm('将替换当前尚未提交的企业认证草稿并生成完整申请，确定继续吗？')) { if (generateKybScenario('submitted', uboScenario)) { setOpen(false); location.href = base + '/settings/kyb'; } else window.alert('已有提交或审核记录。请使用独立重置功能后再生成场景。'); } }}>生成完整企业认证场景</button><p>已有提交和审核版本不可由场景生成覆盖。</p></section>
        <section><h3>企业认证审核</h3><select aria-label="待补件分组" value={supplementGroup} onChange={event => setSupplementGroup(Number(event.target.value))}>{stepsForMock.map((title, index) => <option value={index} key={title}>{title}</option>)}</select><select aria-label="企业认证审核结果" value={data.kyb} onChange={event => { const status = event.target.value as KybStatus; if (status === 'none') { setResetTarget('kyb'); return; } if (status === 'draft') { if (data.submissions.length) window.alert('已有提交记录，不能退回草稿。'); else if (data.kyb === 'none' && window.confirm('生成企业认证草稿？')) generateKybScenario('draft', uboScenario); return; } if (!readPreview().submissions.length) { window.alert('请先完成并提交认证申请，或生成完整企业认证场景。'); return; } if (status === 'submitted') return; const note = status === 'supplement' ? '请补充或更正' + stepsForMock[supplementGroup] + '。' : status === 'rejected' ? '企业登记资料需要进一步核实。' : ''; if (!setKybReview(status, note, [supplementGroup])) window.alert('当前审核状态不能直接切换。请核对申请版本。'); }}><option value="none">未创建</option><option value="draft">资料草稿</option><option value="submitted">已提交</option><option value="reviewing">审核中</option><option value="supplement">待补件</option><option value="approved">已通过</option><option value="rejected">未通过</option></select><p>审核通过后开通 Free，并生成独立演示 MPC 地址。真实钱包服务未接入。</p></section>
        <section><h3>资产文件扫描</h3><select aria-label="选择测试资产" value={scanAssetId || assets[0]?.id || ''} onChange={event => setScanAssetId(event.target.value)}><option value="">请选择资产</option>{assets.map(asset => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select><select aria-label="资产扫描结果" value={assetScanOutcome} onChange={event => setAssetScanOutcome(event.target.value as 'passed' | 'failed')}><option value="passed">扫描通过</option><option value="failed">扫描失败</option></select><button className="r2-drawer-action" type="button" disabled={!assets.length} onClick={() => { if (!setAssetScan(data.session || '', scanAssetId || assets[0]?.id || '', assetScanOutcome)) window.alert('请选择有效资产。'); }}>处理待扫描文件</button><p>仅改变该资产当前待扫描文件的测试结果；正式文件审查未接入。</p></section><section><h3>权益文件扫描</h3><select aria-label="选择权益结构" value={scanInstrumentAssetId || instruments[0]?.assetId || ''} onChange={event => setScanInstrumentAssetId(event.target.value)}><option value="">请选择权益结构</option>{instruments.map(item => <option key={item.id} value={item.assetId}>{item.name}</option>)}</select><select aria-label="权益文件扫描结果" value={assetScanOutcome} onChange={event => setAssetScanOutcome(event.target.value as 'passed' | 'failed')}><option value="passed">扫描通过</option><option value="failed">扫描失败</option></select><button className="r2-drawer-action" type="button" disabled={!instruments.length} onClick={() => { if (!setInstrumentScan(data.session || '', scanInstrumentAssetId || instruments[0]?.assetId || '', assetScanOutcome)) window.alert('没有待扫描的权益文件。'); }}>处理权益文件扫描</button></section><MockBusinessControls email={data.session || ''} certified={data.kyb === 'approved'} /><section><h3>重置</h3><button className="r2-drawer-action" type="button" disabled={!data.session} onClick={() => setResetTarget('wallet')}>重置钱包</button><button className="r2-drawer-action" type="button" disabled={!data.session} onClick={() => setResetTarget('subscription')}>重置订阅</button><button className="r2-drawer-action" type="button" onClick={() => setResetTarget('kyb')}>重置企业认证</button><button className="r2-reset" type="button" onClick={() => setResetTarget('all')}>重置整个演示企业与账号</button></section>
      </aside>
    </div>}{resetTarget && <div className="r2-confirm-backdrop"><section className="r2-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="r2-confirm-title"><h2 id="r2-confirm-title">确认重置？</h2><p>{resetTarget === 'kyb' ? '将清除当前账号的企业认证草稿、申请版本及演示钱包。账号保留。' : resetTarget === 'wallet' ? '将清除当前账号的钱包测试状态和地址。' : resetTarget === 'subscription' ? '将清除当前账号的订阅与订单测试记录。' : '将清除全部演示账号、企业认证和当前场景。'}</p><div><button type="button" className="r2-secondary" onClick={() => setResetTarget(null)}>取消</button><button type="button" className="r2-reset" onClick={confirmReset}>确认重置</button></div></section></div>}</>;
}

function Workspace() {
  const data = usePreview();
  const business = useBusiness(data.session || '');
  const [mobile, setMobile] = useState(false);
  const path = location.pathname;
  const current = allEntries.find(([, href]) => href === path);
  const label = path.startsWith(base + '/assets') ? '资产管理' : current?.[0] || '工作台首页';
  const openPage = path === base + '/settings/company' || path === base + '/settings/kyb' || path === base + '/help';
  const certified = data.kyb === 'approved';
  const status = kybText[data.kyb];
  const planLabel = business.subscription.status === 'standard' ? 'Standard' : business.subscription.status === 'grace' ? '宽限期' : business.subscription.status === 'downgraded' ? 'Free（历史只读）' : business.subscription.status === 'pending' ? 'Free（订单待确认）' : 'Free';
  return <div className="r2-workspace"><aside className={mobile ? 'r2-sidebar open' : 'r2-sidebar'}><div className="r2-side-brand"><Brand /><button type="button" onClick={() => setMobile(false)} aria-label="关闭导航">×</button></div><div className="r2-side-overline">企业服务</div><nav aria-label="企业业务导航">{menu.map(group => <div className="r2-nav-group" key={group.title}><div className="r2-nav-heading">{group.title}</div>{group.entries.map(([title, href]) => <a key={href} className={path === href ? 'active' : ''} aria-current={path === href ? 'page' : undefined} href={href}>{title}<span>↗</span></a>)}</div>)}</nav><div className="r2-side-bottom"><span className="r2-avatar">{data.session?.slice(0, 1).toUpperCase()}</span><div><strong>{data.session}</strong><small>企业账号</small></div></div></aside><div className="r2-main"><header className="r2-topbar"><button className="r2-menu-button" type="button" onClick={() => setMobile(true)} aria-label="打开导航">☰</button><div className="r2-breadcrumb">企业工作台 <span>/</span> {label}</div><div className="r2-top-actions"><span className="r2-preview-tag">演示 / 测试环境 · 数据与钱包并非真实</span><a href={base + '/help'}>帮助</a><button type="button" onClick={() => { logout(); location.href = base + '/login'; }}>退出</button></div></header><main className="r2-content"><div className="r2-page-heading"><div><span className="r2-kicker">企业工作台</span><h1>{label}</h1><p>{path === base ? '欢迎使用企业工作台。' : '管理企业资料与业务进度。'}</p></div><span className={certified ? 'r2-status good' : 'r2-status'}>{certified ? planLabel : status}</span></div>
  {path === base + '/settings/kyb' ? <Kyb /> : path === base + '/settings/company' ? <section className="r2-kyb-card"><h2>企业信息</h2>{data.draft.legalName ? <div className="r2-summary-grid"><div><small>企业法定名称</small><strong>{data.draft.legalName}</strong></div><div><small>注册国家或地区</small><strong>{data.draft.country}</strong></div><div><small>认证状态</small><strong>{status}</strong></div><div><small>当前套餐</small><strong>{data.freeActive ? planLabel : '尚未开通'}</strong></div></div> : <p>尚未填写企业资料。请先创建并认证企业。</p>}<a className="r2-primary" href={base + '/settings/kyb'}>{data.kyb === 'none' ? '创建并认证企业' : '查看企业认证'} <span>→</span></a></section> : path === base + '/help' ? <section className="r2-kyb-card"><h2>帮助与支持</h2><p>了解企业认证流程、资料准备和工作台使用方式。</p><a className="r2-secondary" href="/help">访问帮助中心</a></section> : !certified && !openPage ? <section className="r2-gate"><span className="r2-gate-icon">◇</span><span className="r2-kicker">企业认证</span><h2>{status}</h2><p>{data.kyb === 'none' ? '企业认证通过后可准备资产、权益结构与发行方案资料。' : data.kyb === 'draft' ? '您的资料已保存。继续完成企业认证并提交审核。' : data.kyb === 'supplement' ? '请根据审核意见补充资料并重新提交。' : '您可以查看申请进度；认证通过后将开放业务内容。'}</p><a className="r2-primary" href={base + '/settings/kyb'}>{data.kyb === 'none' ? '创建并认证企业' : data.kyb === 'draft' ? '继续填写' : '查看认证进度'} <span>→</span></a></section> : path === base ? <section className="r2-kyb-card"><span className="r2-kicker">企业概览</span><h2>企业已认证</h2><p>当前套餐为 {planLabel}。{business.subscription.status === 'downgraded' ? '历史业务资料仅可查看。续费恢复 Standard 后，真实业务仍须满足相应准入。' : '资产、权益结构与发行方案可作为正式资料准备；真实发行及投资者业务需满足相应权限与准入。'}</p><div className="r2-summary-grid"><div><small>企业名称</small><strong>{data.draft.legalName}</strong></div><div><small>认证状态</small><strong>已通过</strong></div><div><small>当前套餐</small><strong>{planLabel}</strong></div></div></section> : path === base + '/settings/wallets' ? <Wallets email={data.session || ''} legacyAddress={data.mpcAddress} /> : path === base + '/settings/subscription' ? <SubscriptionPage email={data.session || ''} /> : path.startsWith(base + '/assets') ? <AssetRoutes tenant={data.session || ''} kyb={data.kyb} plan={business.subscription.status} /> : path === base + '/portal' ? <section className="r2-gate"><span className="r2-gate-icon">□</span><h2>暂无可预览内容</h2><p>Free 仅支持企业内部只读预览，不开放对外门户配置或发布。</p></section> : ['/investors', '/settlement', '/tokens', '/servicing', '/reports'].some(route => path === base + route) ? <section className="r2-gate"><span className="r2-gate-icon">◇</span><h2>当前套餐不提供此业务</h2><p>真实发行及投资者运营须订阅 Standard，并通过相应生产准入后使用。</p></section> : <section className="r2-gate"><span className="r2-gate-icon">□</span><h2>暂无记录</h2><p>相关业务记录会在此显示。</p></section>}
</main></div><MockConsole hasForm={(path === base + '/settings/kyb' && !['submitted', 'reviewing', 'approved', 'rejected'].includes(data.kyb)) || path.includes('/offerings/')} formHasInput={path.includes('/offerings/') || Boolean(data.draft.legalName || data.draft.files.length || data.draft.contactName)} /></div>;
}

export function R2App() {
  const data = usePreview();
  useEffect(() => { document.title = '企业工作台 · WDEX SaaS'; }, []);
  if (!previewEnabled) return <main className="r2-unavailable"><Brand /><h1>新版工作台预览暂未开放</h1><p>此入口仅供本地演示与验收使用。</p><a href="/">返回官网</a></main>;
  if (!data.session && location.pathname !== base + '/login') { location.replace(base + '/login'); return null; }
  if (data.session && location.pathname === base + '/login') { location.replace(base); return null; }
  return data.session ? <Workspace /> : <Login />;
}
