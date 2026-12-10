import { formalServiceError } from './formalCopy';
import React, { useEffect, useState } from 'react';
import { activeAccount, canSubmitSubscription, type WalletChoice } from './account.ts';
import { basePath, draftStorageKey, minimumUnits, priceU, publicRef, quantityError, stepDisplayState, totalCents, type Channel, type Offering } from './domain.ts';

import { advanceFulfillment, beginPayment, orderComplete, orderIsExpired, orderVisibleTo, readAllOrders, remainingUnits, reserveOrder, resolvePayment, saveOrder, type MockOrder } from './subscription.ts';
import { isLoopbackHost, jointTestEnabled, testSessionEnabled } from './jointTestState';
import { chargeDemoWallet } from './demoBalance';
import { DemoDocumentPreview } from './DemoDocumentPreview';

const names = ['确认认购','法律文件确认','钱包付款','交易进度'] as const;
const slugs = ['quote','documents','payment','progress'] as const;
const docId = (name:string,version:string) => name + '@' + version;
const stageText = (stage: 'pending'|'confirmed'|'unknown', done: string) => stage === 'confirmed' ? done+'' : stage === 'unknown' ? '待核实' : '未开始';
const kycLabel: Record<string,string> = { 'not-started':'未开始', processing:'认证中', supplement:'待补件', approved:'已通过', failed:'未通过', expired:'已过期', unknown:'结果待核实' };
const publicVersion = (version:string) => version.replace(/^Mock\s*/i, '');
const publicDocumentName = (document:{ name:string; id?:string; status?:string; visibility?:string }) =>
  document.name || '项目文件';

export function SubscriptionPage({ channel, offering, step, scenario }: { channel:Channel; offering:Offering; step:number; scenario:string }) {
  const jointMode = jointTestEnabled(localStorage, location.hostname);
  const demoMode = true;
  const account = activeAccount(channel);
  const root = basePath(channel);
  const detailUrl = root + '/opportunities/' + offering.id;
  const stepUrl = (index:number) => root + '/subscribe/' + offering.id + '/' + slugs[index];
  const quantityKey = draftStorageKey(channel,offering,'quantity');
  const readKey = draftStorageKey(channel,offering,'documents-read') + ':' + (account?.id || 'guest');
  const requestKey = draftStorageKey(channel,offering,'request-id') + ':' + (account?.id || 'guest');
  const orderIdKey = draftStorageKey(channel,offering,'order-id') + ':' + (account?.id || 'guest');
  const visitedKey = draftStorageKey(channel,offering,'visited');
  const [quantity,setQuantity] = useState(() => sessionStorage.getItem(quantityKey) || String(minimumUnits(offering)));
  const [read,setRead] = useState<Record<string,boolean>>(() => { try { return JSON.parse(sessionStorage.getItem(readKey) || '{}'); } catch { return {}; } });
  const [openDoc,setOpenDoc] = useState<string | null>(null);
  const [order,setOrder] = useState<MockOrder | null>(() => {
    const id = sessionStorage.getItem(orderIdKey);
    const found = id ? readAllOrders().find(item => item.id === id) : null;
    return found && account && orderVisibleTo(found,account,channel) && found.offeringId === offering.id ? found : null;
  });
  const [wallet,setWallet] = useState<WalletChoice>(account?.defaultWallet || 'mpc');
  const [receiver,setReceiver] = useState<WalletChoice>(account?.defaultWallet || 'mpc');
  const [addressesConfirmed,setAddressesConfirmed] = useState(false);
  const [allocationUnits,setAllocationUnits] = useState(() => String(order?.allocatedUnits ?? order?.units ?? quantity));
  const [working,setWorking] = useState(false);
  const [error,setError] = useState('');
  const [visited] = useState<number[]>(() => [...new Set([...(sessionStorage.getItem(visitedKey) || '').split(',').filter(Boolean).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<4),step])]);
  useEffect(() => { sessionStorage.setItem(visitedKey,visited.join(',')); },[visitedKey,visited]);
  const available = remainingUnits(offering,readAllOrders(),Date.now());
  const quantityProblem = quantityError(quantity,offering) || (available != null && Number(quantity) > available ? '当前可售容量不足' : '');
  const amount = quantityProblem ? 0 : totalCents(quantity,offering);
  const allRead = offering.documents.every(document => read[docId(document.name,document.version)]);
  const updateRead = (id:string,value:boolean) => { const next={...read,[id]:value}; setRead(next); sessionStorage.setItem(readKey,JSON.stringify(next)); };
  const addressFor = (choice:WalletChoice) => choice === 'mpc' ? (account?.mpc === 'ready' ? account.mpcAddress || '' : '') : (account?.ownVerified ? account.ownAddress || '' : '');
  const walletOptions = [{value:'mpc',label:'默认 MPC 钱包',enabled:account?.mpc === 'ready'},{value:'own',label:'已验证自有钱包',enabled:!!account?.ownVerified}] as const;
  const chooseWallet = (label:string,value:WalletChoice,onChange:(value:WalletChoice)=>void) => <label className="subscription-select"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value as WalletChoice)}>{walletOptions.map(option => <option key={option.value} value={option.value} disabled={!option.enabled}>{option.label}{!option.enabled ? ' · 不可用' : ''}</option>)}</select><small>{addressFor(value) || '地址未就绪'}</small></label>;
  const create = async () => {
    if (working) return;
    setWorking(true); setError('');
    try {
      let requestId = sessionStorage.getItem(requestKey);
      const prior = requestId && readAllOrders().find(item => item.requestId === requestId);
      if (prior && (prior.payment === 'failed' || orderIsExpired(prior,Date.now()))) {
        requestId = null;
        sessionStorage.removeItem(requestKey);
        sessionStorage.removeItem(orderIdKey);
      }
      if (!requestId) { requestId = crypto.randomUUID(); sessionStorage.setItem(requestKey,requestId); }
      const result = await reserveOrder(offering,account,channel,Number(quantity),requestId,allRead);
      if (!result.order) { setError(formalServiceError(result.error || '订单创建失败，请核对项目和账户状态')); return; }
      sessionStorage.setItem(orderIdKey,result.order.id);
      setOrder(result.order);
      location.href = stepUrl(2);
    } finally { setWorking(false); }
  };
  const startPayment = () => {
    if (!order || !account || !canSubmitSubscription(account) || !orderVisibleTo(order,account,channel)) return;
    if (offering.equity && (!Number.isSafeInteger(Number(allocationUnits)) || Number(allocationUnits) < 1 || Number(allocationUnits) > order.units)) {
      setError('实际配售份额须在 1 至认购份额之间'); return;
    }
    const result = beginPayment(order,addressFor(wallet),addressFor(receiver),new Date().toISOString());
    if (!result.order) { setError(formalServiceError(result.error || '付款请求未记录，请核对原订单状态')); return; }
    const selectedOutcome = localStorage.getItem(`rwa-demo-payment-outcome:${account.id}`);
    localStorage.removeItem(`rwa-demo-payment-outcome:${account.id}`);
    const charged = selectedOutcome !== 'failed' && selectedOutcome !== 'unknown'
      && chargeDemoWallet(account.id, result.order.id, result.order.amountCents);
    let next = charged
      ? resolvePayment(result.order, 'matched', new Date().toISOString())
      : selectedOutcome === 'unknown' ? resolvePayment(result.order, 'unknown', new Date().toISOString())
      : selectedOutcome === 'failed' ? resolvePayment(result.order, 'failed', new Date().toISOString())
      : { ...resolvePayment(result.order, 'failed', new Date().toISOString()), paymentFailureReason: '余额不足' as const };
    if (charged) for (let index = 0; index < 3; index += 1) next = advanceFulfillment(next, new Date().toISOString(), jointMode ? localStorage.getItem('rwa-v11-demo-business-date') || undefined : undefined, offering.equity ? Number(allocationUnits) : order.units);
    saveOrder(next); setOrder(next); location.href = stepUrl(3);
  };
  const paymentText = order?.payment === 'matched' ? 'Sandbox 模拟付款已匹配' : order?.payment === 'broadcast' ? '交易已发起，待核实' : order?.payment === 'failed' ? order.paymentFailureReason === '余额不足' ? '付款失败：余额不足' : '付款失败' : order?.payment === 'unknown' ? '付款状态未知' : '未发起';
  if (!demoMode) return <main className="container inner-page"><div className="breadcrumb"><a href={detailUrl}>项目详情</a><span>/</span><span>认购流程</span></div><div className="subscribe-head"><p className="eyebrow">SUBSCRIPTION</p><h1>{offering.title}</h1><p>认购分为金额确认、文件确认、付款和进度查询四个阶段。当前文件原件与签署服务尚未开放，暂不能提交认购；请返回项目详情关注开放状态。</p></div><nav className="stepper" aria-label="认购步骤">{names.map((name,index) => <a key={name} href={stepUrl(index)} className={index === step ? 'current' : ''} aria-current={index === step ? 'step' : undefined}><span>{index+1}</span>{name}</a>)}</nav><div className="subscribe-grid"><section className="content-panel step-content"><p className="step-overline">步骤 {step+1} / 4</p><h2>{names[step]}</h2>
    {step === 0 && <><p>先核对项目、权益类型、每份价格和计划认购金额。当前仅供浏览，暂不能提交认购。</p><div className="rights-chain"><div><small>项目</small><strong>{offering.title}</strong><span>{offering.issuerName}</span></div><div><small>投资份额</small><strong>{minimumUnits(offering)} 份起</strong><span>每份 {priceU(offering.priceCents)}</span></div><div><small>认购金额</small><strong>{priceU(offering.minimumCents)} 起</strong><span>可售 {offering.sourcePublicationId && available != null ? available + ' 份' : '待正式披露'}</span></div><div><small>取得的合同权益</small><strong>{offering.right}</strong><span>以有效合同与法定登记为准</span></div></div><p className="rights-note">份额凭证与链上记录不自动等于完整法律权利；认购金额不等于债权本金或可分配收益，实际应付金额与登记结果以有效文件为准。</p><a className="button button-secondary" href={stepUrl(1)}>了解文件确认 →</a></>}
    {step === 1 && <><p>认购前需要阅读有效法律文件，并完成正式电子签署。正式文件尚未开放；阅读记录不构成法律同意或有效签署。</p><div className="document-list">{offering.documents.map(document => <div key={document.name}><span>{publicDocumentName(document)}</span><small>正式版本待披露</small></div>)}</div><p className="blocked-note">签署服务未开放，暂不能创建正式待付款订单。</p><a className="button button-secondary" href={stepUrl(2)}>了解付款阶段 →</a></>}
    {step === 2 && <><p>正式认购仅支持 OP Mainnet 网络上的 USDT。付款钱包与权益凭证接收地址需要分别确认。</p><div className="payment-card"><div><small>网络</small><strong>OP Mainnet</strong></div><div><small>币种</small><strong>USDT</strong></div><div><small>收款信息</small><strong>待核实</strong></div><div><small>付款状态</small><strong>尚未发起</strong></div></div><p className="blocked-note">真实钱包签名与付款服务尚未开放。查看本页不会发送交易或占用资金。</p><a className="button button-secondary" href={stepUrl(3)}>查看交易进度说明 →</a></>}
    {step === 3 && <><p>付款、配售、法定登记与权益凭证交付分别核对。发起付款不代表收款成功，配售不等于法定登记，登记也不等于凭证交付。</p><div className="timeline">{['付款','配售','法定登记','权益凭证交付'].map(name => <div key={name}><span className="timeline-dot"/><strong>{name}</strong><small>待核实</small></div>)}</div>{order && <p>当前订单可在订单页查询；其状态不代表真实交易完成。</p>}<h3>接下来可以做什么</h3><p>查看订单确认认购记录，查看有效持仓核对法定登记与凭证交付；如状态异常或待核实，可联系支持查询原记录。</p><div className="entry-links"><a className="button button-secondary" href={root+'/investments?tab=orders'}>查看订单</a><a className="button button-secondary" href={root+'/investments?tab=holdings'}>查看有效持仓</a><a className="button button-secondary" href={root+'/support'}>联系支持</a></div></>}
  </section><aside className="summary-card"><h2>当前状态</h2><p>真实认购服务暂不可用。您可以返回项目详情查看底层资产、权益安排和风险披露。</p><a className="text-link" href={detailUrl}>返回项目详情 →</a>{!account && <p><a className="text-link" href={root+'/account?from='+encodeURIComponent(stepUrl(step))}>查看账户服务 →</a></p>}</aside></div></main>;
  return <main className="container inner-page"><div className="breadcrumb"><a href={detailUrl}>投资机会</a><span>/</span><span>认购流程</span></div><div className="subscribe-head"><p className="eyebrow">SUBSCRIPTION</p><h1>{offering.title}</h1><p>按四步核对金额、文件、付款与进度。</p></div>
    <nav className="stepper" aria-label="认购步骤">{names.map((name,index) => { const state=stepDisplayState(index,step,visited); const label=name+'，'+(state==='current'?'当前预览':state==='viewed'?'已查看':'未查看'); return index<=step || state==='viewed' ? <a key={name} href={stepUrl(index)} className={state} aria-label={label} aria-current={state==='current'?'step':undefined}><span>{index+1}</span>{name}</a> : <span key={name} className="locked" aria-label={label}><span>{index+1}</span>{name}</span>; })}</nav><p className="stepper-note">步骤查看记录不代表文件签署、付款、配售、登记或交付完成。</p>
    {step===2 && offering.equity && order?.payment==='not-started' && <label className="subscription-select"><span>Sandbox 实际配售份额</span><input type="number" min={1} max={order.units} step={1} value={allocationUnits} onChange={event=>setAllocationUnits(event.target.value)} /><small>可少于认购份额；差额将标记为待核实退款。</small></label>}
    <div className="subscribe-grid"><section className="content-panel step-content"><p className="step-overline">STEP {step+1} / 04</p><h2>{names[step]}</h2>
      {offering.equity && <div className="notice"><span>股</span><div><strong>{offering.equity.transaction === 'new_issue' ? '企业新股增发' : '单一股东老股转让'} · 直接持有发行企业普通股</strong><p>每份对应 {offering.equity.sharesPerUnit} 股；{quantityProblem && !order ? '请先核对份数' : `本次预计 ${Number(order?.units ?? quantity) * offering.equity.sharesPerUnit} 股`}。资金经济归属：{offering.equity.proceedsTo}。付款、配售、股东登记与 Token 交付分别核对。</p></div></div>}
      {step===0 && <><p>核对份数与金额。报价暂不占用容量；创建待付款订单时将重新核对价格与剩余容量。</p><label className="field-label" htmlFor="quantity">认购份数</label><div className="quantity-control"><input id="quantity" inputMode="numeric" value={quantity} onChange={event => {setQuantity(event.target.value);sessionStorage.setItem(quantityKey,event.target.value);}} aria-invalid={!!quantityProblem} /><span>投资份额</span></div><small className={quantityProblem?'error':'hint'}>{quantityProblem || `最低 ${minimumUnits(offering)} 份 · 当前可售 ${available == null ? '待核实' : available+' 份'}`}</small><div className="calculation"><div><span>每份价格</span><strong>{priceU(offering.priceCents)}</strong></div><div><span>本次份数</span><strong>{quantityProblem?'待修正':quantity+' 份'}</strong></div><div><span>认购金额</span><strong>{quantityProblem?'—':priceU(amount)}</strong></div></div><p>订单会关联当前项目版本；创建时将再次检查剩余容量。</p><div className="step-actions"><a className="button button-secondary" href={detailUrl}>返回项目详情</a>{quantityProblem?<button className="button" disabled>核对法律文件 →</button>:<a className="button" href={stepUrl(1)}>核对法律文件 →</a>}</div></>}
      {step===1 && <><p>请阅读每份演示文件摘要并核对版本，再继续模拟认购。正式文件以发行方有效版本为准。</p><div className="legal-docs">{offering.documents.map(document => { const id=docId(document.name,document.version); return <div className="legal-doc" key={id}><button type="button" onClick={() => setOpenDoc(openDoc===id?null:id)} aria-expanded={openDoc===id}>{publicDocumentName(document)} <small>{publicVersion(document.version)}</small> <span>{openDoc===id?'收起':'查看文件信息'}</span></button>{openDoc===id && <div className="legal-body"><DemoDocumentPreview document={document} offering={offering} /><label className="check-row"><input type="checkbox" checked={!!read[id]} onChange={event => updateRead(id,event.target.checked)} />我已阅读本演示文件摘要并核对版本</label></div>}</div>; })}</div><div className="notice"><span>!</span>阅读确认不构成有效电子签署或法律同意；请以正式签署文件为准。</div>{!account && <p className="blocked-note">请先<a href={root+'/account?from='+encodeURIComponent(stepUrl(1))}>登录当前渠道账户</a>。</p>}{account && !canSubmitSubscription(account) && <p className="blocked-note">提交前需完成 KYC。当前状态：{kycLabel[account.kyc]}。<a href={root+'/account/kyc?from='+encodeURIComponent(stepUrl(1))}>查看认证状态</a></p>}{order && <p className="hint">已创建待付款订单；文件信息确认不构成阅读原件或有效法律签署。</p>}{error && <p className="form-error" role="alert">{error}</p>}<div className="step-actions"><a className="button button-secondary" href={stepUrl(0)}>上一步</a><button className="button" disabled={!allRead || !canSubmitSubscription(account) || working || !!quantityProblem} onClick={create}>{working?'处理中':'确认演示文件并创建待付款订单'} →</button></div></>}
      {step===2 && <>{!order ? <><p>当前账户尚无待付款订单，请先完成文件阅读确认。</p><a className="button button-secondary" href={stepUrl(1)}>返回文件确认</a></> : <><p>付款网络为 OP Mainnet、币种为 USDT。请分别核对付款钱包与权益凭证接收地址。</p><div className="payment-card"><div><small>网络</small><strong>OP Mainnet</strong></div><div><small>币种</small><strong>USDT · U</strong></div><div><small>目标</small><strong>{offering.equity ? `${offering.equity.proceedsTo} · ${offering.equity.collectionWalletAddress}` : 'Sandbox 演示收款目标（真实地址未核验）'}</strong></div><div><small>应付金额</small><strong>{priceU(order.amountCents)}</strong></div></div>{chooseWallet('USDT 付款钱包',wallet,setWallet)}{chooseWallet('权益凭证接收地址',receiver,setReceiver)}<label className="check-row"><input type="checkbox" checked={addressesConfirmed} onChange={event => setAddressesConfirmed(event.target.checked)} />我已分别核对付款与接收地址</label><div className="notice"><span>!</span>{offering.equity ? '请核对收款钱包及实际经济归属；' : '仅在 Sandbox 模拟付款，真实收款目标未核验；'}记录付款请求不代表实收、配售或交付。</div>{!canSubmitSubscription(account) && <p className="blocked-note">当前账户 KYC 未通过，请先核对认证状态。</p>}{error && <p className="form-error" role="alert">{error}</p>}<div className="step-actions"><a className="button button-secondary" href={stepUrl(1)}>返回文件确认</a><button className="button" disabled={!canSubmitSubscription(account) || !addressesConfirmed || !addressFor(wallet) || !addressFor(receiver) || order.payment!=='not-started'} onClick={startPayment}>{order.payment==='not-started'?'记录 USDT 付款请求':'付款请求已存在'} →</button></div></>}</>}
      {step===3 && <><p className="progress-preview">交易进度 · 页面访问本身不会改变任何业务状态。</p>{order ? <><p>订单 {publicRef(order.id)} · {order.units} 份投资份额 · {priceU(order.amountCents)}；文件信息确认不构成阅读原件或有效法律签署。</p><div className="timeline"><div><span className="timeline-dot"/><strong>付款</strong><small>{paymentText}</small></div><div><span className="timeline-dot"/><strong>配售</strong><small>{stageText(order.allocation,'已确认')}</small></div><div><span className="timeline-dot"/><strong>法定登记</strong><small>{stageText(order.registration,'已登记')}</small></div><div><span className="timeline-dot"/><strong>权益凭证交付</strong><small>{stageText(order.delivery,'已交付')}</small></div></div>{order.paymentReference && <p className="hint">付款记录已提交；原付款结果以查询为准；更新时间：{new Date(order.updatedAt).toLocaleString('zh-CN')}</p>}{orderComplete(order) ? <div className="notice"><span>✓</span>四个独立业务阶段均已记录；不构成真实法定登记或链上交付。</div> : <div className="notice"><span>!</span>仅完成已明确标记的阶段。未核实、失败或未开始均不得视为认购完成。</div>}{(order.payment==='failed'||order.payment==='unknown') && <a className="text-link" href={root+'/support?from='+encodeURIComponent(stepUrl(3))}>联系支持并查询原交易 →</a>}{order.payment==='not-started' && <a className="button button-secondary" href={stepUrl(2)}>查看付款步骤</a>}<h3>接下来可以做什么</h3><p>查看订单确认认购记录，查看有效持仓核对法定登记与凭证交付；如状态异常或待核实，可联系支持查询原记录。</p><div className="entry-links"><a className="button button-secondary" href={root+'/investments?tab=orders'}>查看订单</a><a className="button button-secondary" href={root+'/investments?tab=holdings'}>查看有效持仓</a><a className="button button-secondary" href={root+'/support'}>联系支持</a></div></> : <><p>当前账户尚无此项目订单。付款、配售、法定登记与权益凭证交付均为未开始。</p><div className="timeline">{['付款','配售','法定登记','权益凭证交付'].map(name => <div key={name}><span className="timeline-dot"/><strong>{name}</strong><small>未开始</small></div>)}</div><h3>接下来可以做什么</h3><p>先核对文件信息与付款请求，再回到本页核对各阶段状态；如状态异常，可联系支持查询原记录。</p><div className="entry-links"><a className="button button-secondary" href={stepUrl(0)}>开始认购流程</a><a className="button button-secondary" href={root+'/support'}>联系支持</a></div></>}</>}
    </section><aside className="summary-card"><p className="eyebrow">ORDER SUMMARY</p><h2>认购摘要</h2><div className="summary-row"><span>项目</span><strong>{offering.title}</strong></div><div className="summary-row"><span>权益</span><strong>{offering.right}</strong></div><div className="summary-row"><span>每份价格</span><strong>{priceU(offering.priceCents)}</strong></div><div className="summary-row"><span>份数</span><strong>{order?.units ?? (quantityProblem?'—':quantity)}</strong></div><div className="summary-total"><span>认购总额</span><strong>{order ? priceU(order.amountCents) : quantityProblem ? '—' : priceU(amount)}</strong></div><p className="summary-foot">金额与付款结果以最终核实为准；阅读确认不构成法律签署</p></aside></div></main>;
}
