import { useState } from 'react';
import { cancelAtPeriodEnd, createOrder, setAutoRenew, setOrderStatus, useBusiness, type PaymentMethod, type Period } from './data/business';

const planText = { free: 'Free', pending: '待支付', standard: 'Standard 有效', grace: '宽限期', downgraded: '已降级 · 历史只读' };
const orderText = { pending: '待支付', confirming: '确认中', success: '支付成功', failed: '支付失败', canceled: '已取消', unknown: '结果待核实' };
const dateText = (value: string | null) => value ? new Date(value).toLocaleDateString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '—';
const rows = [
  ['费用', '免费', '固定月付或年付，实际价格以有效报价为准'],
  ['企业 KYB', '通过后使用业务', '同样需要通过'],
  ['企业钱包', '真实 MPC 与多个已验证自有钱包', '同 Free'],
  ['资产资料', '创建、编辑、保存正式 Asset', '同 Free'],
  ['权益结构', '创建、编辑、保存正式 Instrument', '同 Free'],
  ['发行方案', '创建、编辑、保存正式 Offering；不可真实发布', '准入通过后可发布'],
  ['Token 部署与 Mint', '不支持', '独立生产准入后支持'],
  ['公开上架资产', '不支持', '上架及业务准入后支持'],
  ['投资者门户', '内部只读预览；不可配置或发布', '按开放范围配置与发布，须准入'],
  ['投资者认购与募集资金', '不支持', '独立生产准入后支持'],
  ['投资者持仓与锁仓', '不支持', '真实记录与运营，须准入'],
  ['收益与资金运营', '不支持', '相应准入后支持'],
  ['发行后运营与报表', '不支持；可看自身资料准备状态', '按开放范围提供'],
  ['白标与 API', '不支持', '套餐归属及交付条件待决策'],
] as const;
export function Subscription({ email }: { email: string }) {
  const data = useBusiness(email);
  const subscription = data.subscription;
  const [purchase, setPurchase] = useState(false);
  const [period, setPeriod] = useState<Period>('month');
  const [method, setMethod] = useState<PaymentMethod>('usdt');
  const [confirmOrder, setConfirmOrder] = useState(false);
  const [cancelRenewal, setCancelRenewal] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const startPurchase = () => { setPurchase(true); setFeedback(''); setError(''); };
  const placeOrder = () => {
    const order = createOrder(email, period, method);
    setPurchase(false); setConfirmOrder(false); setFeedback(`订单 ${order.id} 已建立。请等待有效报价与支付渠道信息。`);
  };
  const autoRenew = (enabled: boolean) => {
    const message = setAutoRenew(email, enabled);
    if (message) setError(message);
    else { setError(''); setFeedback(enabled ? '自动续费已开启。' : '自动续费已关闭；当前服务期仍然有效。'); }
  };
  const remindDates = subscription.endAt ? [7, 3, 1, 0].map(days => ({ days, date: new Date(new Date(subscription.endAt!).getTime() - days * 86_400_000).toISOString() })) : [];
  return <div className="r2-business-stack">
    <section className="r2-business-card"><div className="r2-card-heading"><div><span className="r2-kicker">订阅管理</span><h2>当前套餐</h2><p>订阅权益与真实业务准入分别核验。购买 Standard 不会自动发布发行方案。</p></div><span className="r2-plan-badge">{planText[subscription.status]}</span></div>
      <div className="r2-summary-grid"><div><small>套餐</small><strong>{['standard', 'grace'].includes(subscription.status) ? 'Standard' : 'Free'}</strong></div><div><small>状态</small><strong>{planText[subscription.status]}</strong></div><div><small>计费周期</small><strong>{subscription.period === 'month' ? '月付' : subscription.period === 'year' ? '年付' : '—'}</strong></div><div><small>服务到期日</small><strong>{dateText(subscription.endAt)}</strong></div></div>
      {subscription.status === 'grace' && <p className="r2-info-banner">已进入 7 天宽限期，停止新增真实发行；必要存续操作按业务准入继续。宽限期截止：{dateText(subscription.graceEndsAt)}。</p>}
      {subscription.status === 'downgraded' && <p className="r2-info-banner">已降级为 Free。历史业务资料只读，不按新开通 Free 的编辑权限恢复。钱包与历史记录继续保留。</p>}
      {subscription.status === 'free' && <p className="r2-info-banner">Free 可创建、编辑并保存正式资产、权益结构与发行方案资料；不开放真实发行、认购、持仓或收益运营。</p>}
      <div className="r2-row-actions"><button className="r2-primary" type="button" onClick={startPurchase}>{subscription.status === 'downgraded' ? '续费恢复 Standard' : subscription.status === 'standard' || subscription.status === 'grace' ? '手动续费' : '订阅 Standard'}</button>{subscription.status === 'standard' && <button className="r2-secondary" type="button" onClick={() => setCancelRenewal(true)}>取消后续续费</button>}</div>
      {subscription.status === 'standard' && <div className="r2-renew-settings"><div><strong>自动续费</strong><p>仅在支付渠道取得有效周期扣款授权后可开启。关闭后当前已付周期不提前结束。</p></div><label className="r2-switch"><input type="checkbox" checked={subscription.autoRenew} disabled={!subscription.autoRenewEligible} onChange={event => autoRenew(event.target.checked)} /><span>{subscription.autoRenew ? '已开启' : subscription.autoRenewEligible ? '已关闭' : '当前渠道不可用'}</span></label></div>}
      {subscription.status === 'standard' && subscription.cancelAtPeriodEnd && <p className="r2-muted">已取消后续续费；当前服务保留至到期日。</p>}
    </section>
    {subscription.endAt && <section className="r2-business-card"><h3>到期提醒计划</h3><p className="r2-muted">到期前 7 天、3 天、1 天及到期当天提醒；实际通知以开通的站内和邮件能力为准。</p><div className="r2-reminders">{remindDates.map(item => <div key={item.days}><span>{item.days === 0 ? '到期当天' : `提前 ${item.days} 天`}</span><strong>{dateText(item.date)}</strong></div>)}</div></section>}
    <section className="r2-business-card"><h3>订单与支付状态</h3>{!data.orders.length ? <p className="r2-muted">暂无订阅订单。</p> : <div className="r2-order-list">{[...data.orders].reverse().map(order => <div className="r2-order-row" key={order.id}><div><strong>{order.id}</strong><small>{order.period === 'month' ? '月付' : '年付'} · {order.method === 'usdt' ? 'USDT' : '法币'} · {dateText(order.createdAt)}</small></div><span className="r2-pill">{orderText[order.status]}</span><p>应付金额：{order.amount || '待报价'}；结算币种：{order.currency || '待确认'}；支付网络：{order.network || '待确认'}；报价有效期：{dateText(order.quoteExpiresAt)}</p>{order.status === 'success' && <p>确认时间：{dateText(order.confirmedAt)}</p>}{['pending', 'confirming', 'unknown'].includes(order.status) && <p>付款结果尚未由可信支付渠道最终确认，不会激活 Standard。</p>}{['pending', 'unknown'].includes(order.status) && <button className="r2-secondary" type="button" onClick={() => { setOrderStatus(email, order.id, 'canceled'); setFeedback('订单已取消，未激活 Standard。'); }}>取消订单</button>}{order.status === 'failed' && <button className="r2-secondary" type="button" onClick={() => { const retry = createOrder(email, order.period, order.method); setFeedback(`新订单 ${retry.id} 已建立，原失败订单保留。`); }}>重新建立订单</button>}</div>)}</div>}</section>
    <section className="r2-business-card"><h3>Free / Standard 权益对比</h3><p className="r2-muted">以下为产品权益范围；尚未开通的能力和真实资金、链上操作仍须满足独立生产准入。</p><div className="r2-entitlements"><table><thead><tr><th>核心能力</th><th>Free 免费版</th><th>Standard 企业版</th></tr></thead><tbody>{rows.map(([name, free, standard]) => <tr key={name}><th>{name}</th><td>{free}</td><td>{standard}</td></tr>)}</tbody></table></div></section>
    {feedback && <p className="r2-notice" role="status">{feedback}</p>}{error && <p className="r2-error" role="alert">{error}</p>}
    {purchase && <div className="r2-business-modal"><section role="dialog" aria-modal="true" aria-label={subscription.status === 'downgraded' ? '续费恢复 Standard' : '订阅 Standard'}><h2>{subscription.status === 'downgraded' ? '续费恢复 Standard' : '订阅 Standard'}</h2><p>选择周期和支付方式。金额、法币结算币种、报价有效期及 USDT 支付网络均须以有效订单为准。</p><div className="r2-choice-grid"><fieldset><legend>订阅周期</legend><label><input type="radio" checked={period === 'month'} onChange={() => setPeriod('month')} />月付</label><label><input type="radio" checked={period === 'year'} onChange={() => setPeriod('year')} />年付</label></fieldset><fieldset><legend>支付方式</legend><label><input type="radio" checked={method === 'usdt'} onChange={() => setMethod('usdt')} />USDT</label><label><input type="radio" checked={method === 'fiat'} onChange={() => setMethod('fiat')} />法币</label></fieldset></div><p className="r2-info-banner">当前未取得有效报价或支付渠道信息，不能进行真实付款。</p><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setPurchase(false)}>取消</button><button className="r2-primary" type="button" onClick={() => setConfirmOrder(true)}>查看订单确认</button></div></section></div>}
    {confirmOrder && <div className="r2-business-modal top"><section role="alertdialog" aria-modal="true" aria-label="确认订阅订单"><h2>确认订阅申请</h2><dl className="r2-detail-list"><div><dt>套餐</dt><dd>Standard</dd></div><div><dt>周期</dt><dd>{period === 'month' ? '月付' : '年付'}</dd></div><div><dt>支付方式</dt><dd>{method === 'usdt' ? 'USDT' : '法币'}</dd></div><div><dt>应付金额</dt><dd>待报价</dd></div></dl><p>建立订单不会扣款，也不会激活 Standard。真实付款须取得有效报价和支付渠道。</p><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setConfirmOrder(false)}>返回修改</button><button className="r2-primary" type="button" onClick={placeOrder}>建立待支付订单</button></div></section></div>}
    {cancelRenewal && <div className="r2-business-modal"><section role="alertdialog" aria-modal="true" aria-label="取消后续续费"><h2>取消后续续费？</h2><p>当前已付服务期保留至 {dateText(subscription.endAt)}，不会提前终止。</p><div className="r2-modal-actions"><button className="r2-secondary" type="button" onClick={() => setCancelRenewal(false)}>返回</button><button className="r2-danger" type="button" onClick={() => { cancelAtPeriodEnd(email); setCancelRenewal(false); setFeedback('后续续费已取消，当前服务期保持有效。'); }}>确认取消</button></div></section></div>}
  </div>;
}
