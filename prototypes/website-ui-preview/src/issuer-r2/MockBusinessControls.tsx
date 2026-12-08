import { useState } from 'react';
import { addOwnWallet, reviewOwnWallet, setAutoRenewEligible, setMpcStatus, setOrderStatus, setSubscriptionScenario, setWalletInUse, useBusiness, type MpcStatus, type OrderStatus, type PlanStatus } from './data/business';
import { setOfferingScan, useOfferings } from './data/offerings';
import { fillOfferingScenario, getOfferingMock, resetOfferingMocks, setOfferingMock, type MockOfferingScenario } from './data/offeringMock';
import { MockOrderControls } from './MockOrderControls';

const testAddress = () => '0x' + Array.from(crypto.getRandomValues(new Uint8Array(20)), value => value.toString(16).padStart(2, '0')).join('');

export function MockBusinessControls({ email, certified }: { email: string; certified: boolean }) {
  const business = useBusiness(email);
  const offerings = useOfferings(email);
  const [offeringId, setOfferingId] = useState('');
  const [offeringScan, setOfferingScanOutcome] = useState<'passed' | 'failed'>('passed');
  const [feedback, setFeedback] = useState('');
  const enabled = Boolean(email && certified);
  const activeWallets = business.ownWallets.filter(wallet => wallet.status !== 'unbound');
  const latestOrder = business.orders.at(-1);
  const latestWallet = activeWallets.at(-1);
  const selectedOffering = offerings.find(item => item.id === offeringId) || offerings[0];
  const offeringScenario = selectedOffering ? getOfferingMock(email, selectedOffering.id)?.scenario || 'none' : 'none';
  return <>
    <section><h3>企业钱包</h3>
      <label>企业 MPC 状态<select aria-label="企业 MPC 状态" disabled={!enabled} value={business.mpcStatus} onChange={event => { setMpcStatus(email, event.target.value as MpcStatus); setFeedback('企业钱包状态已更新。'); }}><option value="opening">开通中</option><option value="ready">分配演示地址</option><option value="failed">开通失败</option></select></label>
      <button className="r2-drawer-action" type="button" disabled={!enabled} onClick={() => { addOwnWallet(email, '测试自有钱包 ' + (activeWallets.length + 1), testAddress()); setFeedback('测试钱包已添加，等待验证结果。'); }}>生成自有钱包测试数据</button>
      <label>最近添加的自有钱包<select aria-label="自有钱包验证结果" disabled={!enabled || !latestWallet} value={latestWallet?.status || 'pending'} onChange={event => { if (latestWallet) reviewOwnWallet(email, latestWallet.id, event.target.value as 'verified' | 'failed'); }}><option value="pending">待验证</option><option value="verified">验证通过</option><option value="failed">验证失败</option></select></label>
      <label className="r2-check"><input type="checkbox" disabled={!enabled || !latestWallet} checked={latestWallet?.inUse || false} onChange={event => { if (latestWallet) setWalletInUse(email, latestWallet.id, event.target.checked); }} />标记最近自有钱包正在使用</label>
    </section>
    <section><h3>订阅与订单</h3>
      <label>套餐场景<select aria-label="套餐场景" disabled={!enabled} value={business.subscription.status} onChange={event => { const next = event.target.value as PlanStatus; if (!setSubscriptionScenario(email, next)) setFeedback('已订阅企业不能重置为新开通 Free；可使用到期降级场景。'); else setFeedback('套餐场景已更新。'); }}><option value="free" disabled={business.subscription.everStandard}>新开通 Free</option><option value="pending">订单待支付</option><option value="standard">Standard 有效</option><option value="grace">7 天宽限期</option><option value="downgraded">到期降级 Free</option></select></label>
      <label>最近订单支付结果<select aria-label="订单支付结果" disabled={!enabled || !latestOrder} value={latestOrder?.status || 'pending'} onChange={event => { if (latestOrder) setFeedback(setOrderStatus(email, latestOrder.id, event.target.value as OrderStatus) || '订单状态已更新。'); }}><option value="pending">待支付</option><option value="confirming">支付确认中</option><option value="success">可信支付成功</option><option value="failed">支付失败</option><option value="unknown">状态未知</option></select></label>
      <label className="r2-check"><input type="checkbox" disabled={!enabled} checked={business.subscription.autoRenewEligible} onChange={event => setAutoRenewEligible(email, event.target.checked)} />支付渠道已授权自动续费</label>
      <p>成功支付仅为测试状态；真实订阅须由可信支付回执确认。</p>
    </section>
    <section><h3>发行方案测试场景</h3><p>仅作用于独立测试记录，不更改正式发行方案或产生真实订单、收款与 Token。</p><select aria-label="测试发行方案" disabled={!enabled || !offerings.length} value={selectedOffering?.id || ''} onChange={event => setOfferingId(event.target.value)}><option value="">请选择发行方案</option>{offerings.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><select aria-label="发行测试场景" disabled={!enabled || !selectedOffering} value={offeringScenario} onChange={event => { if (!selectedOffering) return; const result = setOfferingMock(email, selectedOffering.id, event.target.value as MockOfferingScenario); setFeedback(result || '发行测试场景已更新。'); }}><option value="none">无场景</option><option value="waiting">等待开始</option><option value="active">认购中</option><option value="paused">暂停</option><option value="ended">认购结束</option><option value="closed">已关闭</option><option value="payment-failed">支付失败</option><option value="payment-confirming">支付待确认</option><option value="delivery-failed">Token 交付异常</option><option value="refund-pending">退款待处理</option><option value="capacity-change">容量变化</option></select><label>文件扫描结果<select aria-label="发行文件扫描结果" value={offeringScan} onChange={event => setOfferingScanOutcome(event.target.value as 'passed' | 'failed')}><option value="passed">扫描通过</option><option value="failed">扫描失败</option></select></label><button type="button" className="r2-drawer-action" disabled={!selectedOffering} onClick={() => { if (selectedOffering) setFeedback(setOfferingScan(email, selectedOffering.id, offeringScan) ? '发行文件扫描状态已更新。' : '没有待扫描的发行文件。'); }}>处理发行文件扫描</button><button type="button" className="r2-drawer-action" disabled={!enabled || !offerings.length} onClick={() => { if (window.confirm('确认清除当前企业的全部发行测试场景？正式发行方案草稿仍会保留。')) { resetOfferingMocks(email); setFeedback('发行测试场景已重置。'); } }}>重置发行测试场景</button></section>
    <section><h3>发行资料一键填充</h3><p>仅为当前已建立的发行方案填充内部验收资料与可预览文件，文件扫描结果属于模拟状态。</p><button type="button" className="r2-drawer-action" disabled={!enabled || !selectedOffering} onClick={() => { if (!selectedOffering || !window.confirm('确认填充当前发行方案的测试资料？现有发行表单内容将被更新。')) return; void fillOfferingScenario(email, selectedOffering.id, business.subscription.status).then(result => setFeedback(result || '当前发行方案测试资料已填充，请返回页面查看。')); }}>填充完整发行资料</button></section>
    <MockOrderControls tenant={email} offeringId={selectedOffering?.id || ''} />
    {feedback && <p role="status" className="r2-notice">{feedback}</p>}
  </>;
}
