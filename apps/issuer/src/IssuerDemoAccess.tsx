import { useState } from 'react';
import { emptyState } from './data';
import { ISSUER_STORAGE_KEY, serializeIssuerState } from './issuerModule01';
import { cedarDemoState, seedCedarMListings } from './cedarDemoState';
import { publishJointState } from './jointTestState';
import { ACCEPTANCE_TENANT, acceptanceSandbox } from './acceptanceSandbox';

const ACTIVE = 'rwa-v11-demo-issuer-active';
const LEGACY = 'rwa-v11-demo-issuer-preexisting';
const PREFIX = 'rwa-v11-demo-issuer:';
export const ISSUER_DEMO_CODE = '246810';
const CEDAR = 'cedar-demo';

function tenantKey(id: string) { return PREFIX + id; }

export function activeDemoIssuer(): string | null {
  try { return localStorage.getItem(ACTIVE); } catch { return null; }
}

export function enterDemoIssuer(id: string) {
  const previous = activeDemoIssuer();
  const current = localStorage.getItem(ISSUER_STORAGE_KEY);
  if (previous && current) localStorage.setItem(tenantKey(previous), current);
  if (!previous && current && !localStorage.getItem(LEGACY)) localStorage.setItem(LEGACY, current);
  const existing = localStorage.getItem(tenantKey(id));
  const next = existing || serializeIssuerState(id === ACCEPTANCE_TENANT ? acceptanceSandbox() : id === CEDAR ? cedarDemoState() : emptyState);
  localStorage.setItem(tenantKey(id), next);
  localStorage.setItem(ISSUER_STORAGE_KEY, next);
  localStorage.setItem(ACTIVE, id);
  try {
    const date = JSON.parse(next).sandboxClock;
    if (date) localStorage.setItem('rwa-v11-demo-business-date', date);
    else localStorage.removeItem('rwa-v11-demo-business-date');
  } catch { /* 无效原始数据由状态恢复页处理，不覆盖 */ }
  if (id === CEDAR) {
    if (!localStorage.getItem('rwa-v11-joint-listings')) seedCedarMListings(localStorage);
    publishJointState(localStorage, JSON.parse(next));
  }
  location.href = '/issuer';
}

export function leaveDemoIssuer() {
  const id = activeDemoIssuer();
  if (id) {
    const current = localStorage.getItem(ISSUER_STORAGE_KEY);
    if (current) localStorage.setItem(tenantKey(id), current);
  }
  localStorage.removeItem(ACTIVE);
  location.href = '/issuer';
}

export function IssuerDemoAccess() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState('');
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  return <main className="issuer-demo-access">
    <section className="issuer-demo-login">
      <p className="eyebrow">RWA OS · 产品演示</p>
      <h1>企业发行管理后台</h1>
      <p>使用测试邮箱体验企业入驻，或直接进入演示企业。请勿输入真实敏感资料。</p>
      <label htmlFor="issuer-demo-email">邮箱</label>
      <input id="issuer-demo-email" type="email" value={email} onChange={event => { setEmail(event.target.value); setRequested(false); setError(''); }} placeholder="name@example.com" />
      <button type="button" onClick={() => { if (!validEmail) return setError('请输入有效的邮箱'); setRequested(true); setError(''); }}>获取验证码</button>
      {requested && <><p role="status">演示验证码：<strong>{ISSUER_DEMO_CODE}</strong></p>
        <label htmlFor="issuer-demo-code">验证码</label>
        <input id="issuer-demo-code" inputMode="numeric" maxLength={6} value={code} onChange={event => setCode(event.target.value)} />
        <button type="button" onClick={() => { if (code !== ISSUER_DEMO_CODE) return setError('演示验证码不正确'); enterDemoIssuer(email.trim().toLowerCase()); }}>登录并体验新企业</button></>}
      {error && <p role="alert">{error}</p>}
      <hr /><a className="btn primary" href="/issuer?closureDemo=normal">进入最终完整验收演示</a><p>房地产、债权、股权及履约全场景，独立保存，可随时退出。</p>
      <button type="button" onClick={() => enterDemoIssuer(ACCEPTANCE_TENANT)}>体验 V1.1 标准验收数据</button>
      <p>独立保存标准验收场景，不覆盖已有演示企业或邮箱测试记录。</p>
      <button type="button" onClick={() => enterDemoIssuer(CEDAR)}>体验演示企业 — 杉衡资本</button>
    </section>
  </main>;
}
