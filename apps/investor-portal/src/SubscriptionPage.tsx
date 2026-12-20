import { investorStorage, lifecyclePrefix } from './lifecycleStorage.ts';
import { usePaymentClock } from './usePaymentClock';
import { investorRoute } from './issuerPublicScope.ts';
import { formalServiceError } from './formalCopy';
import React, { useEffect, useState } from 'react';
import { activeAccount, canSubmitSubscription, type WalletChoice } from './account.ts';
import { basePath, draftStorageKey, minimumUnits, priceU, publicRef, quantityError, stepDisplayState, totalCents, type Channel, type Offering } from './domain.ts';

import { advanceFulfillment, localDemo, nextDemoStageAt, orderKey, beginPayment, canResumePayment, orderComplete, orderIsExpired, orderVisibleTo, paymentTarget, readAllOrders, remainingUnits, reserveOrder, resolvePayment, saveOrder, type MockOrder } from './subscription.ts';
import { orderStatus, orderDetailUrl, exceptionStatus } from './orders.ts';
import { jointTestEnabled } from './jointTestState';
import { currentPaymentOffering } from './data';
import { walletKey } from './wallet';
import { chargeDemoWallet } from './demoBalance';
import { DocumentList, DocumentReader } from './ProjectDocuments';
import { rentalReference } from './investmentSummary';

const names = ['确认认购', '确认付款', '认购结果'] as const;
const slugs = ['quote', 'payment', 'progress'] as const;
function resultTitle(order: MockOrder, now: number) {
  if (order.refund && order.refund !== 'none') return orderStatus(order, now);
  if (order.exception && order.exception !== 'none') return exceptionStatus(order);
  switch (order.payment) {
    case 'failed': return order.paymentFailureReason ? '付款失败，余额不足' : '付款失败';
    case 'unknown': return '付款状态未知，请核对原交易';
    case 'broadcast': return '付款已提交，等待确认';
    case 'not-started': return orderIsExpired(order, now) ? '订单已过期' : '订单已创建，等待付款';
  }
  if (order.allocation === 'unknown') return '配售结果待核实';
  if (order.allocation === 'pending') return '付款成功，等待配售';
  if (order.registration === 'unknown') return '登记结果待核实';
  if (order.registration === 'pending') return '配售成功，等待法定登记';
  if (order.delivery === 'unknown') return '凭证交付结果待核实';
  if (order.delivery === 'pending') return '登记完成，等待权益凭证交付';
  return orderComplete(order) ? '认购完成' : '认购进度待核实';
}

function ProgressTimeline({order}: {order: MockOrder}) {
  const paymentText = {
    'not-started': '未付款', broadcast: '待确认', matched: order.delivery === 'confirmed' ? '付款已匹配' : '已付款（合约托管中）',
    failed: order.paymentFailureReason ? '付款失败：余额不足' : '付款失败', unknown: '付款状态未知',
  };
  const stages = [
    { name: '付款', status: order.payment === 'matched' ? 'confirmed' : order.payment, label: paymentText[order.payment] },
    { name: '配售', status: order.allocation, label: '已确认' },
    { name: '法定登记', status: order.registration, label: localDemo() ? '平台记录已更新' : '已登记' },
    { name: '权益凭证交付', status: order.delivery, label: '已交付' },
  ];
  const active = stages.findIndex(stage => stage.status !== 'confirmed');
  const blocked = (order.exception && order.exception !== 'none') || (order.refund && order.refund !== 'none');
  return <div className="timeline subscription-timeline">
    {stages.map(({ name, status, label }, index) => {
      const done = status === 'confirmed';
      const current = !blocked && index === active;
      let text = label;
      if (status === 'pending') text = current ? '等待' + name : '未开始';
      if (index > 0 && status === 'unknown') text = '待核实';
      return <div key={name} className={done ? 'done' : ''} aria-current={current ? 'step' : undefined}>
        <span className="timeline-dot" aria-hidden="true">{done ? '✓' : ''}</span>
        <strong>{name}</strong><small>{text}</small>
      </div>;
    })}
  </div>;
}
const kycLabel: Record<string,string> = { 'not-started':'未开始', processing:'认证中', supplement:'待补件', approved:'已通过', failed:'未通过', expired:'已过期', unknown:'结果待核实' };

export function SubscriptionPage({ channel, offering, step }: { channel: Channel; offering: Offering; step: number }) {
  const jointMode = jointTestEnabled(investorStorage(), location.hostname);
  const account = activeAccount(channel);
  const root = basePath(channel);
  const detailUrl = root + '/opportunities/' + offering.id;
  const targetId = new URLSearchParams(location.search).get('order');
  const quantityKey = draftStorageKey(channel,offering,'quantity');
  const readKey = draftStorageKey(channel,offering,'documents-read') + ':' + (account?.id || 'guest');
  const requestKey = draftStorageKey(channel,offering,'request-id') + ':' + (account?.id || 'guest');
  const orderIdKey = draftStorageKey(channel,offering,'order-id') + ':' + (account?.id || 'guest');
  const visitedKey = draftStorageKey(channel,offering,'visited') + ':three:' + (account?.id || 'guest');
  const rent = rentalReference(offering);
  const documentSet = JSON.stringify([
    offering.sourcePublicationId, offering.instrumentVersion, offering.offeringVersion,
    offering.documents.map(file => [file.id, file.name, file.version]),
  ]);
  const [confirmedSet, setConfirmedSet] = useState(() => investorStorage(sessionStorage).getItem(readKey));
  const allRead = offering.documents.length > 0 && confirmedSet === documentSet;
  const [openDoc, setOpenDoc] = useState<number | null>(null);
  const confirmFiles = (checked: boolean) => {
    const storage = investorStorage(sessionStorage);
    if (checked) storage.setItem(readKey, documentSet);
    else storage.removeItem(readKey);
    setConfirmedSet(checked ? documentSet : null);
  };
  const [quantity,setQuantity] = useState(() => investorStorage(sessionStorage).getItem(quantityKey) || String(minimumUnits(offering)));
  const [order,setOrder] = useState<MockOrder | null>(() => {
    const id = targetId ?? investorStorage(sessionStorage).getItem(orderIdKey);
    const found = id ? readAllOrders().find(item => item.id === id) : null;
    if (!found || !account || !orderVisibleTo(found,account,channel) || found.offeringId !== offering.id) return null;
    if (step === 0 && !targetId && (found.payment === 'failed' || orderIsExpired(found, Date.now()))) return null;
    return found;
  });
  const stepUrl = (index:number, id = order?.id) => investorRoute(root + '/subscribe/' + offering.id + '/' + slugs[index]
    + (id ? '?order=' + encodeURIComponent(id) : ''));
  const { now, remaining } = usePaymentClock(order);
  const completed = order && orderComplete(order) && (!order.refund || order.refund === 'none');
  const resultId = step === 2 ? order?.id : undefined;
  const nextUpdate = step === 2 && order ? nextDemoStageAt(order) : undefined;
  useEffect(() => {
    if (!resultId) return;
    const refresh = () => {
      const currentAccount = activeAccount(channel);
      const latest = readAllOrders().find(item => item.id === resultId);
      setOrder(currentAccount && latest && latest.offeringId === offering.id &&
        orderVisibleTo(latest, currentAccount, channel) ? latest : null);
    };
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === lifecyclePrefix() + orderKey(resultId) ||
          event.key === lifecyclePrefix() + 'rwa-v11-joint-equity-orders') refresh();
    };
    const timer = nextUpdate === undefined ? undefined :
      window.setTimeout(refresh, Math.max(0, nextUpdate - Date.now()) + 25);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [resultId, nextUpdate, channel, offering.id]);
  const payable = order && canResumePayment(order, offering, now);
  const canRequote = order && ((orderComplete(order) && !lifecyclePrefix()) || orderIsExpired(order,now) || order.payment === 'failed');
  const newQuote = () => {
    if (!canRequote || !order) return;
    for (const key of [orderIdKey, requestKey, readKey, quantityKey, visitedKey]) investorStorage(sessionStorage).removeItem(key);
    if (orderIsExpired(order, now)) investorStorage(sessionStorage).setItem(quantityKey, String(order.units));
    location.href = investorRoute(root + '/subscribe/' + offering.id + '/quote');
  };
  const [wallet,setWallet] = useState<WalletChoice>(account?.defaultWallet || 'mpc');
  const [receiver,setReceiver] = useState<WalletChoice>(account?.defaultWallet || 'mpc');
  const [working,setWorking] = useState(false);
  const [error,setError] = useState('');
  const [visited] = useState<number[]>(() => [...new Set([...(investorStorage(sessionStorage).getItem(visitedKey) || '').split(',').filter(Boolean).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<names.length),step])]);
  useEffect(() => { investorStorage(sessionStorage).setItem(visitedKey,visited.join(',')); },[visitedKey,visited]);
  const available = remainingUnits(offering,readAllOrders(),Date.now());
  const quantityProblem = quantityError(quantity,offering) || (available != null && Number(quantity) > available ? '当前可售容量不足' : '');
  const amount = quantityProblem ? 0 : totalCents(quantity,offering);
  const addressFor = (choice:WalletChoice) => choice === 'mpc' ? (account?.mpc === 'ready' ? account.mpcAddress || '' : '') : (account?.ownVerified ? account.ownAddress || '' : '');
  const walletOptions = [{value:'mpc',label:account?.defaultWallet==='mpc'?'默认 MPC 钱包':'平台 MPC 钱包',enabled:account?.mpc === 'ready'},{value:'own',label:account?.defaultWallet==='own'?'默认自有钱包':'已验证自有钱包',enabled:!!account?.ownVerified}] as const;
  const chooseWallet = (label:string,value:WalletChoice,onChange:(value:WalletChoice)=>void) => <label className="subscription-select"><span>{label}</span><select value={value} onChange={event => {onChange(event.target.value as WalletChoice)}}>{walletOptions.map(option => <option key={option.value} value={option.value} disabled={!option.enabled}>{option.label}{!option.enabled ? ' · 不可用' : ''}</option>)}</select><small>{addressFor(value) || '地址未就绪'}</small></label>;
  const create = async () => {
    if (working || !allRead || quantityProblem || !canSubmitSubscription(account)) return;
    setWorking(true); setError('');
    try {
      let requestId = investorStorage(sessionStorage).getItem(requestKey);
      const prior = requestId && readAllOrders().find(item => item.requestId === requestId);
      if (prior && (prior.payment === 'failed' || orderIsExpired(prior,Date.now()))) {
        requestId = null;
        investorStorage(sessionStorage).removeItem(requestKey);
        investorStorage(sessionStorage).removeItem(orderIdKey);
      }
      if (!requestId) { requestId = crypto.randomUUID(); investorStorage(sessionStorage).setItem(requestKey,requestId); }
      const result = await reserveOrder(offering,account,channel,Number(quantity),requestId,allRead);
      if (!result.order) { setError(formalServiceError(result.error || '订单创建失败，请核对项目和账户状态')); return; }
      investorStorage(sessionStorage).setItem(orderIdKey,result.order.id);
      confirmFiles(false);
      setOrder(result.order);
      location.href = stepUrl(1, result.order.id);
    } finally { setWorking(false); }
  };
  const target = order && paymentTarget(offering, order);
  const startPayment = () => {
    if (!order || !account || !canSubmitSubscription(account) || !orderVisibleTo(order,account,channel)) return;
    const current = readAllOrders().find(row => row.id === order.id);
    if (!current || !orderVisibleTo(current,account,channel) || current.units !== order.units ||
        !canResumePayment(current,offering,Date.now())) {
      setError('订单已变化或过期，请返回我的投资核对原订单');
      return;
    }
    const latest = activeAccount(channel);
    if (!latest || latest.id !== account.id || latest.walletVersion !== account.walletVersion ||
        latest.ownAddress !== account.ownAddress || latest.ownVerified !== account.ownVerified ||
        latest.mpcAddress !== account.mpcAddress || latest.mpc !== account.mpc || !canSubmitSubscription(latest)) {
      setError('账户或钱包已变化，请刷新后重新核对地址');
      return;
    }
    const published = currentPaymentOffering(offering.id);
    if (!target || !published || paymentTarget(published,current) !== target) {
      setError('本期托管合约或发行状态已变化，请刷新页面后重新核对');
      return;
    }
    const result = beginPayment(current,addressFor(wallet),addressFor(receiver),new Date().toISOString(),published);
    if (!result.order) { setError(formalServiceError(result.error || '付款请求未记录，请核对原订单状态')); return; }
    const selectedOutcome = investorStorage().getItem(`rwa-demo-payment-outcome:${account.id}`);
    investorStorage().removeItem(`rwa-demo-payment-outcome:${account.id}`);
    const charged = selectedOutcome !== 'failed' && selectedOutcome !== 'unknown'
      && chargeDemoWallet(account.id, result.order.id, result.order.amountCents,
        walletKey(account.id,wallet==='own'?account.ownAddress:undefined));
    let next = charged
      ? resolvePayment(result.order, 'matched', new Date().toISOString())
      : selectedOutcome === 'unknown' ? resolvePayment(result.order, 'unknown', new Date().toISOString())
      : selectedOutcome === 'failed' ? resolvePayment(result.order, 'failed', new Date().toISOString())
      : { ...resolvePayment(result.order, 'failed', new Date().toISOString()), paymentFailureReason: '余额不足' as const };
    if (charged && !offering.equity && !localDemo()) {
      const businessDate = jointMode ? investorStorage().getItem('rwa-v11-demo-business-date') || undefined : undefined;
      const now = new Date().toISOString();
      for (let index = 0; index < 3; index += 1) next = advanceFulfillment(next, now, businessDate);
    }
    saveOrder(next); setOrder(next); location.href = stepUrl(2);
  };
  if (targetId !== null && !order) return <main className="container inner-page">
    <h1>订单不可访问</h1><a className="text-link" href={investorRoute(root+'/investments')}>返回我的投资</a>
  </main>;

  const title = step === 2 && order ? resultTitle(order, now) : offering.title;
  const inProgress = nextUpdate !== undefined || order?.payment === 'broadcast';
  const resultState = completed ? 'complete' : inProgress ? 'waiting' : 'attention';
  return <main className="container inner-page">
    <div className="breadcrumb"><a href={investorRoute(detailUrl)}>投资机会</a><span>/</span><span>认购流程</span></div>
    {step === 2 && order ? (
      <div className="subscription-result" data-state={resultState}>
        <span className="result-icon" aria-hidden="true">{resultState === 'attention' && '!'}</span>
        <div className="result-info">
          <h1 aria-label={title} aria-live="polite" aria-atomic="true">
            {title.split(/(?<=，)/).map(phrase => <span key={phrase}>{phrase}</span>)}
          </h1>
          <p><span>{offering.title}</span><span>订单号 {publicRef(order.id)}</span></p>
        </div>
        <div className="result-actions">
          <a className="button button-secondary" href={investorRoute(orderDetailUrl(channel, order.id))}>查看订单</a>
          {completed && <a className="button" href={investorRoute(root+'/investments?tab=holdings')}>查看有效持仓</a>}
          {orderIsExpired(order, now) ? <button className="button" onClick={newQuote}>发起新的认购</button> :
            order.payment === 'not-started' && <a className="button" href={stepUrl(1)}>查看付款步骤</a>}
        </div>
      </div>
    ) : (
      <div className="subscribe-head"><p className="eyebrow">SUBSCRIPTION</p><h1>{title}</h1></div>
    )}
    <nav className="stepper" aria-label="认购步骤">{names.map((name,index) => { const state=stepDisplayState(index,step,visited); const label=name+'，'+(state==='current'?'当前步骤':state==='viewed'?'已查看':'未查看'); return index<=step || state==='viewed' ? <a key={name} href={stepUrl(index)} className={state} aria-label={label} aria-current={state==='current'?'step':undefined}><span>{index+1}</span>{name}</a> : <span key={name} className="locked" aria-label={label}><span>{index+1}</span>{name}</span>; })}</nav>
    <div className="subscribe-grid"><section className="content-panel step-content"><p className="step-overline">STEP {step+1} / 03</p><h2>{step === 2 && order ? '认购进度' : names[step]}</h2>
      {step !== 2 && offering.equity && <div className="notice"><span>股</span><div><strong>{offering.equity.transaction === 'new_issue' ? '企业新股增发' : '单一股东老股转让'} · 直接持有发行企业普通股</strong><p>每份对应 {offering.equity.sharesPerUnit} 股；{quantityProblem && !order ? '请先核对份数' : `本次预计 ${Number(order?.units ?? quantity) * offering.equity.sharesPerUnit} 股`}。资金经济归属：{offering.equity.proceedsTo}。付款、配售、股东登记与凭证交付分别核对。</p></div></div>}
      {order && step < 2 && <div className="notice"><span>i</span><div>
        <strong>原订单 {publicRef(order.id)} · {order.units} 份 · {priceU(order.amountCents)}</strong>
        <p>{payable ? '份数和金额已锁定，请在 ' + new Date(order.expiresAt).toLocaleString('zh-CN') + ' 前完成付款，剩余 ' + remaining + '。'
          : orderIsExpired(order, now) ? '原订单已过期，请重新确认认购份数和文件后创建新订单。'
          : '当前订单不可再次付款，请查看订单状态。'}</p>
        {canRequote && <button className="button" onClick={newQuote}>发起新的认购</button>}
        {step === 0 && payable && <a className="button" href={stepUrl(1)}>继续支付原订单 →</a>}
        {order.payment !== 'not-started' && <a className="button" href={stepUrl(2)}>查看认购结果</a>}
        {!payable && <a className="text-link" href={investorRoute(root+'/investments/orders/'+encodeURIComponent(order.id))}>查看原订单 →</a>}
      </div></div>}
      {step===0 && order && <div className="step-actions"><a className="button button-secondary" href={investorRoute(detailUrl)}>返回项目详情</a></div>}
      {step === 0 && !order && <>
        <label className="field-label" htmlFor="quantity">认购份数</label>
        <div className="quantity-control">
          <input id="quantity" inputMode="numeric" value={quantity} disabled={working} aria-invalid={!!quantityProblem}
            onChange={event => {
              setQuantity(event.target.value);
              investorStorage(sessionStorage).setItem(quantityKey, event.target.value);
            }} />
          <span>份</span>
        </div>
        <small className={quantityProblem ? 'error' : 'hint'}>
          {quantityProblem || '最低 ' + minimumUnits(offering) + ' 份 · 当前可售 ' + (available == null ? '待核实' : available + ' 份')}
        </small>
        <div className="calculation">
          <div><span>每份价格</span><strong>{priceU(offering.priceCents)}</strong></div>
          <div><span>认购金额</span><strong>{quantityProblem ? '—' : priceU(amount)}</strong></div>
        </div>
        <h3>认购文件与风险披露</h3>
        <DocumentList offering={offering} open={setOpenDoc} />
        {!account ? <p className="blocked-note">请先<a href={investorRoute(root+'/account?from='+encodeURIComponent(stepUrl(0)))}>登录当前渠道账户</a>。</p> :
          !canSubmitSubscription(account) ? <p className="blocked-note">身份认证{kycLabel[account.kyc]}。
            <a href={investorRoute(root+'/account/kyc?from='+encodeURIComponent(stepUrl(0)))}>查看认证状态</a></p> :
          <label className="check-row files-consent">
            <input type="checkbox" checked={allRead} disabled={working || !offering.documents.length}
              onChange={event => confirmFiles(event.target.checked)} />
            <span>我已阅读并同意上述全部认购文件，已充分了解本次投资的相关风险。</span>
          </label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="step-actions">
          <a className="button button-secondary" href={investorRoute(detailUrl)}>返回项目详情</a>
          <button type="button" className="button" disabled={!allRead || !canSubmitSubscription(account) || working || !!quantityProblem} onClick={create}>
            {working ? '处理中' : '创建订单并继续付款'} →
          </button>
        </div>
        {openDoc !== null && <DocumentReader offering={offering} channel={channel} initialIndex={openDoc} close={() => setOpenDoc(null)} />}
      </>}
      {step === 1 && (!order || payable) && (!order ? <>
        <p>当前账户尚无待付款订单，请先完成文件阅读确认。</p>
        <a className="button button-secondary" href={stepUrl(0)}>返回确认认购</a>
      </> : <>
        <p>认购款由本期专属合约托管，登记生效后再向企业结算并交付权益凭证。</p>
        <div className="payment-card">
          <div><small>网络</small><strong>OP Mainnet</strong></div>
          <div><small>币种</small><strong>USDT</strong></div>
          <div className="payment-target"><small>本期支付托管合约</small><strong>{target || '待核验'}</strong></div>
          <div><small>应付金额</small><strong>{priceU(order.amountCents)}</strong></div>
        </div>
        {chooseWallet('USDT 付款钱包',wallet,setWallet)}
        {chooseWallet('权益凭证接收地址',receiver,setReceiver)}
        {target ? <div className="notice"><span>!</span>请核对本期托管合约、付款钱包和权益凭证接收地址。</div> :
          <p className="blocked-note" role="alert">本期托管合约待核验，暂时无法付款。请稍后刷新或联系项目方。</p>}
        {!canSubmitSubscription(account) && <p className="blocked-note">当前账户 KYC 未通过，请先核对认证状态。</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="step-actions">
          <a className="button button-secondary" href={stepUrl(0)}>返回确认认购</a>
          {(!target || error) && <a className="text-link" href={stepUrl(1)}>刷新付款信息</a>}
          <button className="button" disabled={!target || !canSubmitSubscription(account) || !addressFor(wallet) ||
            !addressFor(receiver) || order.payment !== 'not-started'} onClick={startPayment}>确认地址并付款 →</button>
        </div>
      </>)}
      {step === 2 && (order ? <>
        {nextUpdate !== undefined && <p className="hint">本页将自动更新，你也可以稍后在「我的投资」查看进度。</p>}
        {completed && <p>权益凭证已交付，可在「我的投资」查看本次认购的权益。</p>}
        <ProgressTimeline order={order} />
        <div className="result-footer">
          {order.paymentReference && <p className="hint">最近更新于 {new Date(order.updatedAt).toLocaleString('zh-CN')}</p>}
          <a className="text-link" href={investorRoute(root+'/support?from='+encodeURIComponent(stepUrl(2)))}>
            {order.payment === 'failed' || order.payment === 'unknown' ? '联系支持并查询原交易' : '联系支持'}
          </a>
        </div>
      </> : <>
        <p>当前账户尚无此项目订单。</p>
        <div className="entry-links result-links">
          <a className="button" href={stepUrl(0)}>开始认购流程</a>
          <a className="button button-secondary" href={investorRoute(root+'/support')}>联系支持</a>
        </div>
      </>)}
    </section><aside className="summary-card"><p className="eyebrow">ORDER SUMMARY</p><h2>认购摘要</h2><div className="summary-row"><span>项目</span><strong>{offering.title}</strong></div><div className="summary-row"><span>权益</span><strong>{offering.right}</strong></div><div className="summary-row"><span>每份价格</span><strong>{priceU(order?.priceCents ?? offering.priceCents)}</strong></div><div className="summary-row"><span>份数</span><strong>{order?.units ?? (quantityProblem?'—':quantity)}</strong></div>{step === 2 && offering.equity && order && <div className="summary-row"><span>{order.allocation === "confirmed" ? "配售股数" : "预计股数"}</span><strong>{(order.allocatedUnits ?? order.units) * offering.equity.sharesPerUnit} 股</strong></div>}{rent && <div className="summary-row"><span>参考年化租金分配率</span><strong>{rent.rate}</strong></div>}
      {offering.investmentSchedule?.exitArrangement && <div className="summary-row"><span>退出安排</span><strong>{offering.investmentSchedule.exitArrangement}</strong></div>}
      <div className="summary-total"><span>认购总额</span><strong>{order ? priceU(order.amountCents) : quantityProblem ? '—' : priceU(amount)}</strong></div><p className="summary-foot">金额与付款结果以最终核实为准；阅读确认不构成法律签署</p></aside></div></main>;
}
