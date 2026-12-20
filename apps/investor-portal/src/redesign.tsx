import { investorStorage, lifecyclePrefix } from './lifecycleStorage.ts';
import {publicIssuerRoute,issuerPublicScope} from './issuerPublicScope';
import { demoHostEnabled, internalControlAllowed, testHostEnabled } from './testHost';
import { TestWalletControls } from './TestWalletControls';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ProjectFilter } from './ProjectFilter';
import { matchesSelection, selectedValues, type ProjectDimension, actionState, assetGroup, basePath, canShowCompany, filterOfferings, investmentFacts, investmentPeriod, minimumUnits, parseChannel, priceU, rightMapping, visibleOfferings, type Channel, type Offering, type OpportunityFilters } from './domain';
import { JOINT_TEST_APPLICATIONS, JOINT_TEST_LISTINGS, JOINT_TEST_PUBLICATIONS, isLoopbackHost, jointTestEnabled } from './jointTestState';
import { offerings, issuers, publishedDisclosureError,savedIssuerSite,savedIssuerSiteError,savedSiteMode } from './data';
import {ISSUER_SITES_KEY} from './issuerSites';
import { activeAccount, saveAccount, withMpcResult, type KycStatus, type MpcStatus } from './account';
import { formalFact, investorText, investorRecordName } from './formalCopy';
import { AccountPage } from './AccountPage';
import { SubscriptionPage } from './SubscriptionPage';
import { readAllOrders, remainingUnits } from './subscription.ts';
import { DemoBusinessControls, InvestmentsPage, OrderDetailPage, SupportPage, TicketDetailPage } from './OrdersPage';
import { DemoDistributionControls, DistributionDetailPage, HoldingDetailPage } from './PostInvestmentPage';
import { JOINT_TEST_CLAIM_EVENTS, loadJointClaimEvents } from './jointIncome';
import { claimAddress } from './postInvestment';
import { walletKey } from './wallet';
import { creditDemoWalletMicroU } from './demoBalance';
import { AnnouncementDetailPage, DisclosureDocumentPage, DisclosuresPage, MessageDetailPage, MessagesPage } from './InvestorContentPage';
import { InvestorHome } from './InvestorHome';
import residenceImage from './assets/dev01r-residence.png';
import debtImage from './assets/dev01r-debt.png';
import './redesign.css';
import './accountCenter.css';
import './postInvestment.css';
import './project.css';
import { DocumentList, DocumentReader } from './ProjectDocuments';
import { cardReturn, field, nextRentalDate, rentalReference, type Fields } from './investmentSummary';

const path = location.pathname.replace(/\/$/, '') || '/';
const channel = parseChannel(path);
const scenarioKey = 'rwa-investor-dev01-scenario';
const scenario = testHostEnabled() ? sessionStorage.getItem(scenarioKey) || 'normal' : 'normal';
const noListings = scenario === 'no-listings';
const safeDecode = (value:string) => { try { return decodeURIComponent(value); } catch { return ''; } };
const identityFor = (c: Channel): 'guest' | 'kyc' | 'ready' => {
  const account = activeAccount(c);
  if (account) return account.kyc === 'approved' ? 'ready' : 'kyc';
  return scenario === 'ready' ? 'ready' : scenario === 'kyc-required' ? 'kyc' : 'guest';
};
const root = (c: Channel) => basePath(c);
const url = (c: Channel, suffix = '') => publicIssuerRoute(root(c) + suffix,window.location.search);
const assetUrl = (c: Channel, o: Offering) => url(c, '/opportunities/' + o.id);
const companyUrl = (c: Channel, o: Offering, from = assetUrl(c,o)) => url(c, '/issuers/' + o.issuerId + '?from=' + encodeURIComponent(from));
const brand = (c: Channel) => c.kind === 'm' ? 'Valnori Invest' : savedIssuerSite?.slug===c.issuerSlug?investorRecordName(savedIssuerSite.name):(issuers[c.issuerSlug as keyof typeof issuers]?.name || offerings.find(o => o.issuerSlug === c.issuerSlug)?.issuerName || '企业投资平台');
if (channel?.kind === 'v') document.title = brand(channel) + '｜Valnori 投资者门户';
const visual = (o: Offering) => o.category === '住宅物业' || o.id === 'residence-01' ? residenceImage : debtImage;
const publicVersion = (value?: string) => value ? value.replace(/^Mock\s*(?:Asset|Rights|Offering)?\s*/i, '') : '待披露';
const publicTerm = (value: string) => investorText(formalFact(value, demoHostEnabled()));
const present = (o: Offering): Offering => {
  const status = o.id === 'residence-01' ? ({ upcoming: '即将开放', paused: '暂停', ended: '已结束', unknown: '待核实' } as Record<string, string>)[scenario] : undefined;
  return status ? { ...o, status } : o;
};
const publicOfferings = (c: Channel) => visibleOfferings(offerings, c, noListings).map(present);
const safeReturn = (c: Channel) => {
  const from = new URLSearchParams(location.search).get('from');
  if (from?.startsWith(root(c)) && !from.includes('\\')) {
    const target = new URL(from,location.origin);
    const tail = target.pathname.slice(root(c).length);
    if (target.pathname.startsWith(root(c)) && (!tail || /^\/opportunities(?:\/[^/]+)?$/.test(tail))) {
      return url(c,tail + target.search);
    }
  }
  return url(c,'/opportunities');
};

function Button({ href, children, secondary = false, disabled = false }: { href?: string; children: React.ReactNode; secondary?: boolean; disabled?: boolean }) {
  return href && !disabled ? <a className={'button' + (secondary ? ' button-secondary' : '')} href={href}>{children}</a> : <button className={'button' + (secondary ? ' button-secondary' : '')} type="button" disabled={disabled}>{children}</button>;
}
function Header({ c }: { c: Channel }) {
  const email = activeAccount(c)?.email;
  return <header className="site-header"><div className="header-inner"><a className="brand" href={url(c)} aria-label={brand(c) + ' 首页'}>{c.kind === 'v' && savedIssuerSite?.logo
    ? <img className="issuer-site-logo" src={savedIssuerSite.logo} alt="" />
    : <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>}
    <strong>{brand(c)}</strong></a><nav aria-label="主导航"><a className={path === root(c) ? 'active' : ''} href={url(c)}>首页</a><a className={path.includes('/opportunities') ? 'active' : ''} href={url(c, '/opportunities')}>投资机会</a><a href={url(c, '/investments')}>我的投资</a></nav><div className="header-actions"><a href={url(c, '/support')}>帮助</a><a href={url(c, '/messages')}>消息</a><a className="login-link" href={url(c, '/account')} title={email}>{email || '登录'}</a></div></div></header>;
}
function Footer({ c }: { c: Channel }) {
  return <footer className="footer"><div className="container footer-main"><div><strong>{brand(c)}</strong><p>{c.kind === 'v' ? '由 Valnori 提供技术支持' : '真实世界资产项目信息'}</p></div><nav aria-label="页脚"><a href={url(c, '/disclosures')}>风险提示</a><a href={url(c, '/support')}>帮助中心</a><a href={url(c, '/terms')}>使用条款</a><a href={url(c, '/privacy')}>隐私政策</a></nav></div><p className="container footer-note">投资具有风险。请核对项目披露、认购条件和当前业务状态；图片仅作示意，不构成投资建议或收益承诺。</p></footer>;
}
function Notice({ children }: { children: React.ReactNode }) { return <div className="notice" role="note"><span aria-hidden="true">!</span>{children}</div>; }
function Status({ value }: { value: string }) { return <span className={'status status-' + (value === '认购中' ? 'open' : 'closed')}>{value}</span>; }
function AssetVisual({ o, large = false }: { o: Offering; large?: boolean }) {
  if(o.siteImages?.length)return <div className={'asset-visual'+(large?' asset-visual-large':'')}><img src={o.siteImages[0]} alt={o.title+' 已发布房产封面'}/><span>已发布资产图片</span></div>;
  const template = o.listing === 'pending' && !o.sourcePublicationId;
  if (o.equity) return <div className={'asset-visual equity-asset-visual' + (large ? ' asset-visual-large' : '')}><div className="template-visual" role="img" aria-label="非上市普通股权益示意图"><b>DIRECT EQUITY</b><strong>非上市普通股</strong><small>股份权益 · 发行文件为准</small></div><span>权益示意图</span></div>;
  return <div className={'asset-visual' + (large ? ' asset-visual-large' : '')}>{template ? <div className="template-visual" role="img" aria-label={o.category + '资产类型示意，暂无项目实拍'}><b>{assetGroup(o)}</b><strong>{o.category}</strong><small>ASSET PREVIEW</small></div> : <img src={visual(o)} alt={o.category + '示意配图，非项目实拍'} />}<span>{template ? '资产类型示意' : '配图仅作示意'}</span></div>;
}
function Card({ c, o, from }: { c: Channel; o: Offering; from?: string }) {
  const metric = cardReturn(o);
  const template = o.listing === 'pending' && !o.sourcePublicationId;
  return <article className="offering-card">
    <a className="card-image-link" href={assetUrl(c,o)}><AssetVisual o={o} /><Status value={o.status} /></a>
    <div className="card-content">
      <h3><a href={assetUrl(c,o)}>{o.title}</a></h3>
      {c.kind === 'm' && <p className="issuer-line">发行企业 · {from
        ? <a href={companyUrl(c,o,from)}>{o.issuerName} ↗</a>
        : o.issuerName}</p>}
      <p className="card-type">{assetGroup(o)} / {o.category} <span>·</span> {o.right} <span>·</span> {o.place}</p>
      {template ? <p className="template-note">尚未开放。以下仅介绍资产和可能的权益结构，认购条件以未来正式披露为准。</p> : <>
        <div className="card-finance">
          <div>
            <small>最低认购额</small>
            <strong>{priceU(o.minimumCents)}</strong>
            <small>单价 {priceU(o.priceCents)} / 份</small>
          </div>
          <div>
            <small>{metric.label}</small>
            <strong className={metric.rate ? 'card-rate' : 'card-source'}>{metric.value}</strong>
            <small>{metric.note}</small>
          </div>
        </div>
        <p className="card-period"><span>投资期限</span>{investmentPeriod(o, 'term')}</p>
      </>}
      <a className="card-action" href={assetUrl(c,o)}>{template ? '了解资产类型' : '查看项目详情'} <span aria-hidden="true">→</span></a>
    </div>
  </article>;
}
const cardGridClass = (count: number) => 'card-grid' + (count === 1 ? ' card-grid-single' : count === 2 ? ' card-grid-two' : '');
function Empty({ c, title, detail, clear }: { c: Channel; title: string; detail: string; clear?: () => void }) {
  return <div className="empty"><h3>{title}</h3><p>{detail}</p>{clear ? <button type="button" className="button button-secondary" onClick={clear}>清空筛选</button> : <Button href={url(c,'/opportunities')} secondary>浏览投资机会</Button>}</div>;
}
function Breadcrumb({ c, tail, from }: { c: Channel; tail: string; from?: string }) {
  return <div className="breadcrumb"><a href={url(c)}>首页</a><span>/</span>{tail !== '投资机会' && <><a href={from || url(c,'/opportunities')}>投资机会</a><span>/</span></>}<span>{tail}</span></div>;
}
function List({ c }: { c: Channel }) {
  const all = publicOfferings(c).filter(o => o.listing === 'active' || Boolean(o.sourcePublicationId));
  const previews = c.kind === 'v' ? publicOfferings(c).filter(o => o.listing === 'pending' && !o.sourcePublicationId) : [];
  const market = c.kind === 'm';
  const query = new URLSearchParams(location.search);
  const unique = (values: string[]) => [...new Set(values)];
  const groups = unique(all.map(assetGroup));
  const subtypes = (selected: OpportunityFilters['category']) =>
    unique(all.filter(o => matchesSelection(assetGroup(o), selected)).map(o => o.category));
  const rights = unique(all.map(o => o.right));
  const places = unique(all.map(o => o.place));
  const issuers = unique(all.map(o => o.issuerName));
  const [filters,setFilters] = useState<OpportunityFilters>(() => {
    const read = (key: ProjectDimension, options: string[]) => {
      const values = unique(query.getAll(key)).filter(value => options.includes(value));
      return market ? values : values[0];
    };
    const category = read('category', groups);
    return {
      search: query.get('search') || '', category, subcategory: read('subcategory',subtypes(category)),
      right: read('right',rights), place: read('place',places), status: query.get('status') || '',
      issuer: market ? read('issuer',issuers) : undefined, sort: query.get('sort') === 'closing' ? 'closing' : 'latest'
    };
  });
  const list = filterOfferings(all, filters, c);
  const pages = Math.max(1, Math.ceil(list.length / 20));
  const [page,setPage] = useState(() => {
    const requested = Number(query.get('page'));
    return Number.isInteger(requested) && requested > 0 ? Math.min(requested, pages) : 1;
  });
  const params = new URLSearchParams();
  for (const [key,value] of Object.entries(filters)) {
    if (key === 'sort' && value === 'latest') continue;
    for (const item of selectedValues(value)) params.append(key,item);
  }
  if (page > 1) params.set('page', String(page));
  const listUrl = url(c,'/opportunities' + (params.size ? '?' + params.toString() : ''));
  useEffect(() => { history.replaceState(null,'',listUrl); }, [listUrl]);
  const update = (key: keyof OpportunityFilters, value: string | string[]) => {
    setPage(1);
    const next = { ...filters, [key]: value };
    if (key === 'category') {
      const allowed = subtypes(value);
      next.subcategory = market ? selectedValues(filters.subcategory).filter(name => allowed.includes(name)) : '';
    }
    setFilters(next);
  };
  const clear = () => { setFilters({sort:'latest'}); setPage(1); };
  const select = (label: string, key: ProjectDimension | 'status', options: string[]) =>
    market && key !== 'status'
      ? <ProjectFilter label={label} options={options} selected={selectedValues(filters[key])}
          searchable={key === 'issuer'} onChange={value => update(key,value)} />
      : <label><span>{label}</span><select value={filters[key] || ''} onChange={event => update(key,event.target.value)}>
          <option value="">全部</option>{options.map(value => <option key={value}>{value}</option>)}
        </select></label>;
  const dimensions = ['issuer','category','subcategory','right','place'] as const;
  const tags = dimensions.flatMap(key => selectedValues(filters[key]).map(name =>
    <button type="button" key={key + name} aria-label={'移除' + name}
      onClick={() => update(key, selectedValues(filters[key]).filter(item => item !== name))}>{name} ×</button>));
  return <main className="container inner-page">
    <Breadcrumb c={c} tail="投资机会" />
    {publishedDisclosureError && <Notice>部分项目资料有待核对，暂不可展示。请稍后查看或联系项目方。</Notice>}
    <div className="page-head"><div><p className="eyebrow">PROJECTS</p><h1>公开项目</h1><p>按底层资产、权益类型与发行企业浏览当前渠道的公开项目。</p></div><strong>{list.length} 个项目</strong></div>
    <div className={market ? 'filters market-filters' : 'filters'}>
      <label className="search-field"><span>{market ? '搜索项目、资产或发行企业' : '搜索项目或资产'}</span>
        <input type="search" value={filters.search || ''} onChange={event => update('search',event.target.value)}
          placeholder={market ? '项目、资产或发行企业名称' : '项目或资产名称'} />
      </label>
      {market && select('发行企业','issuer',issuers)}
      {select('资产大类','category',groups)}
      {select('资产子类','subcategory',subtypes(filters.category))}
      {select('权益类型','right',rights)}
      {select('地区','place',places)}
      {select('认购状态','status',unique(all.map(o => o.status)))}
      <label><span>排序</span><select value={filters.sort || 'latest'} onChange={event => update('sort',event.target.value)}><option value="latest">最新上架</option><option value="closing">认购截止时间</option></select></label>
      <button type="button" className="clear-filter" onClick={clear}>清空筛选</button>
      {market && tags.length > 0 && <div className="filter-tags">{tags}</div>}
    </div>
    {list.length ? <><div className={cardGridClass(Math.min(list.length,20))}>{list.slice((page-1)*20,page*20).map(o => <Card c={c} o={o} key={o.id} from={listUrl} />)}</div>{list.length > 20 && <nav className="pagination" aria-label="投资机会分页"><button disabled={page === 1} onClick={() => setPage(page-1)}>上一页</button><span>{page} / {Math.ceil(list.length/20)}</span><button disabled={page >= Math.ceil(list.length/20)} onClick={() => setPage(page+1)}>下一页</button></nav>}</> : <Empty c={c} title="没有符合条件的投资机会" detail="请调整筛选条件，或清空筛选查看当前可公开项目。" clear={clear} />}
    {previews.length > 0 && <section className="preview-section" id="asset-preview"><div className="section-head"><div><p className="eyebrow">ASSET PREVIEW</p><h2>待开放资产类型</h2><p>仅作方向介绍，没有有效报价或认购入口。</p></div></div><div className={cardGridClass(previews.length)}>{previews.map(o => <Card c={c} o={o} key={o.id} />)}</div></section>}
  </main>;
}
function ProjectFields({ rows }: { rows: Fields }) {
  return <div className="info-grid">{rows.map(([name, value], index) =>
    <div key={name + index}><small>{publicTerm(name)}</small><strong>{publicTerm(value)}</strong></div>)}
  </div>;
}

function Detail({ c, o }: { c: Channel; o: Offering }) {
  const [file, setFile] = useState<number | null>(null);
  const facts = investmentFacts(o);
  const currentRemaining = remainingUnits(o,readAllOrders(),Date.now());
  const action = actionState(o.status, identityFor(c));
  const actionUrl = url(c,'/subscribe/' + o.id + '/quote');
  const previewOnly = o.listing === 'pending' && !o.sourcePublicationId;
  const capacityReady = currentRemaining != null && currentRemaining >= minimumUnits(o);
  const rightsFileIndex = o.documents.findIndex(document => document.source === 'Instrument' && document.category === '核心协议');
  const debt = o.right === '债权';
  const equity = o.right === '股权';
  const residential = o.right === '收益参与权' && o.category === '住宅物业';
  const rent = residential && !previewOnly ? rentalReference(o) : undefined;
  const nextDate = residential ? nextRentalDate(o) : undefined;
  const schedule = o.investmentSchedule;
  const term = (...names: string[]) => field(o.terms, ...names);
  const asset = (...names: string[]) => field(o.features, ...names);
  const exit = debt ? facts[2][1] : schedule?.exitArrangement || term('退出安排', '退出与锁定', '退出与锁仓') || '详见权益文件';
  const headline = debt ? '合同固定年利率' : equity ? '每股认购价格' : rent ? '参考年化租金分配率' : '收益来源';
  const metric = debt ? facts[0][1].split('（')[0] : equity
    ? (o.equity ? priceU(o.priceCents / o.equity.sharesPerUnit) : '待披露')
    : rent?.rate || facts[0][1];
  const progress = o.status === '认购中' && o.supplyUnits && o.supplyUnits > 0 &&
    currentRemaining != null && currentRemaining <= o.supplyUnits
    ? (o.supplyUnits - currentRemaining) / o.supplyUnits * 100 : null;
  const summaryFields = debt
    ? ['底层债务人', '底层核实未偿本金（USDT）', '履约状态', '担保披露状态', '借款用途', '底层合同到期日']
    : equity ? ['主营业务', '行业', '披露基准日已发行总股数', '股本核对日', '估值日期', '股份转让限制']
    : ['物业位置', '户型', '建筑面积（㎡）', '使用状态', '租约开始', '租约结束', '第三方评估金额', '估值日期'];
  const highlights = o.features.filter(([label]) => summaryFields.includes(label));
  const income: Fields = debt ? [
    ...facts, ['计息规则', term('计息规则') || '详见债权协议'],
    ['偿付主体', o.legalParties?.responsibleParty || '待披露'],
    ['到期日', schedule?.maturityDate || term('权益到期日') || '待披露'],
  ] : equity ? [
    ['企业估值', [asset('企业股权估值'), asset('估值币种')].filter(Boolean).join(' ') || '待披露'],
    ['交易方式', term('交易方式') || '详见权益文件'],
    ['每份对应股份', term('每份对应股份') || '待披露'],
    ['股息安排', facts[1][1]], ['转让条件', asset('转让限制说明') || exit],
  ] : residential ? [
    ['合同月租金', asset('合同月租金') || '未提供'],
    ['月净租金', asset('参考月净租金', '核实净租金') || '未提供'],
    ['净租金参考期间', asset('净租金参考期间', '净租金核算期间') || '未提供'],
    ['运营费用', asset('运营费用', '月度运营费用') || '未单独披露'],
    ['首次发放日期', term('首次租金收益发放日期') || '待披露'],
    [nextDate ? '下次计划发放' : '后续发放规则', nextDate || term('后续发放规则') || '以分配通知为准'],
    ['合同总参与比例', facts[2][1]], ['每份权益', rightMapping(o)],
  ] : facts;

  return <main className="container inner-page project-detail">
    <Breadcrumb c={c} tail={o.title} />
    <div className="detail-heading"><div><p className="eyebrow">{previewOnly ? 'ASSET PREVIEW' : 'PROJECT DETAILS'}</p><h1>{o.title}</h1><p>发行企业 · <a href={companyUrl(c,o)}>{o.issuerName} ↗</a></p></div><Status value={o.status} /></div>
    <div className="detail-grid"><div className="detail-main">
      <AssetVisual o={o} large />
      {o.siteImages&&o.siteImages.length>1&&<div className="site-property-gallery">{o.siteImages.slice(1).map((src,i)=><img key={src} src={src} alt={o.title+' 房产图片 '+(i+2)}/>)}</div>}
      <div className="detail-facts">
        <div><small>底层资产</small><strong>{o.category}</strong></div>
        <div><small>所在地区</small><strong>{o.place}</strong></div>
        <div><small>投资者权益</small><strong>{o.right}</strong></div>
      </div>
      <nav className="detail-tabs" aria-label="详情章节">
        <a href="#overview">资产介绍</a>
        {!previewOnly && <><a href="#income">{debt ? '还本付息' : equity ? '股份与分红' : '收益来源'}</a><a href="#rights">投资者权益</a></>}
        <a href="#issuer">发行企业</a><a href="#documents">文件与风险</a><a href="#disclosure" onClick={() => document.querySelector('details.project-disclosure')?.setAttribute('open', '')}>详细披露</a>
      </nav>
      <section className="content-panel" id="overview">
        <h2>{equity ? '企业概况' : debt ? '借款概况' : '资产介绍'}</h2>
        <p>{publicTerm(o.summary)}</p>
        <ProjectFields rows={highlights.length ? highlights : o.features} />
      </section>
      {!previewOnly && <>
        <section className="content-panel" id="income">
          <h2>{debt ? '还本付息' : equity ? '股份与分红' : '收益来源与分配'}</h2>
          <p>{debt ? o.yieldLine : equity ? '股息分配取决于企业可分配利润和股东决议。' : facts[0][1] + ' · ' + facts[1][1] + '分配'}</p>
          <ProjectFields rows={income} />
          {rent && <div className="rent-basis">
            <strong>参考年化租金分配率 {rent.rate}</strong>
            <p>按 {rent.period} 的月净租金 {rent.monthly.toLocaleString('zh-CN')} USDT × 每份参与比例 {rent.percent}% × 12 ÷ 每份价格 {priceU(o.priceCents)} 计算。</p>
            <p>按单月净租金折算，仅反映租金分配。空置、欠租和费用变化会影响实际分配金额。</p>
          </div>}
          {residential && !rent && <p>参考年化租金分配率暂不可用。计算需要同币种的月净租金、参考月份、每份参与比例和发行价格。</p>}
        </section>
        <section className="content-panel" id="rights">
          <h2>投资者权益</h2>
          <ProjectFields rows={[
            ['所获权益', o.right], ['权益期限', investmentPeriod(o)],
            [residential ? '权益登记日' : '每份权益', residential ? term('权益登记日规则') || '详见核心协议' : rightMapping(o)],
            [debt ? '本金偿还' : '退出安排', exit],
            ...o.terms.filter(([label]) => ['表决权', '锁定期', '可分配收益口径', '本期计划股份'].includes(label)),
          ]} />
          {rightsFileIndex >= 0 && <button type="button" className="text-link file-link" onClick={() => setFile(rightsFileIndex)}>查看权益文件 ↗</button>}
        </section>
      </>}
      <section className="content-panel company-panel" id="issuer"><div className="company-avatar">{o.issuerName.slice(0,1)}</div><div><small>发行企业</small><h2>{o.issuerName}</h2><p>企业认证不代表资产安全或收益担保。</p><a className="text-link" href={companyUrl(c,o)}>查看企业信息 →</a></div></section>
      <section className="content-panel" id="documents">
        <h2>法律文件与风险</h2>
        <DocumentList offering={o} open={setFile} />
        <Notice>{publicTerm(o.risk || '请核对项目文件，投资可能损失本金。')}</Notice>
      </section>
      <details className="project-disclosure" id="disclosure">
        <summary>详细披露</summary>
        <section className="content-panel"><h2>完整资产资料</h2>
          <ProjectFields rows={o.features} />
          <div className="version-note">底层资产版本：{previewOnly ? '待披露' : publicVersion(o.assetVersion)}</div>
        </section>
        {!previewOnly && <section className="content-panel">
          <h2>完整权益条款</h2><ProjectFields rows={o.terms} />
          <div className="version-note">权益条款版本：{publicVersion(o.instrumentVersion)}</div>
        </section>}
      {o.returnMethodology && <section className="content-panel" id="return-basis"><h2>回报测算依据</h2><div className="info-grid"><div><small>测算价格与日期</small><strong>{o.returnMethodology.priceAtCalculation} USDT · {o.returnMethodology.calculatedAt}</strong></div><div><small>期间与口径</small><strong>{o.returnMethodology.period} · {o.returnMethodology.incomeBasis}</strong></div><div><small>资本增值</small><strong>{o.returnMethodology.includesAppreciation ? '包含' : '不包含'}</strong></div><div><small>费用与税费</small><strong>{o.returnMethodology.feesAndTaxes}</strong></div><div><small>主要假设</small><strong>{o.returnMethodology.assumptions}</strong></div><div><small>测算依据</small><strong>{o.returnMethodology.evidence}</strong></div></div><Notice>{o.returnMethodology.risks}</Notice></section>}
       {o.sourcePublicationId && <section className="content-panel" id="legal-entities">
         <h2>{o.spv ? 'SPV 与法律主体' : '法律主体与权利归属'}</h2>
         <div className="info-grid">
           <div><small>发行企业</small><strong>{o.issuerName}</strong></div>
           {o.legalParties?.assetHolder && <div><small>底层资产权利人</small><strong>{o.legalParties.assetHolder}</strong></div>}
           {o.legalParties?.rightIssuer && <div><small>{o.right === '股权' ? '股份发行主体' : '投资者权益发行主体'}</small><strong>{o.legalParties.rightIssuer}</strong></div>}
           {o.legalParties?.underlyingDebtor && <div><small>底层借款债务人</small><strong>{o.legalParties.underlyingDebtor}</strong></div>}
           {o.legalParties?.responsibleParty && <div><small>{o.right === '债权' ? '投资者债权偿付主体' : o.right === '收益参与权' ? '收益责任主体' : '法律责任主体'}</small><strong>{o.legalParties.responsibleParty}</strong></div>}
           {o.spv && <><div><small>SPV 法定名称</small><strong>{o.spv.legalName}</strong></div><div><small>注册地区</small><strong>{o.spv.jurisdiction}</strong></div>{o.spv.registrationNumber && <div><small>注册编号</small><strong>{o.spv.registrationNumber.startsWith('DEMO-') ? '注册编号待核实' : o.spv.registrationNumber}</strong></div>}<div><small>发行中角色</small><strong>{o.spv.roles?.join('、') || o.spv.role}</strong></div><div><small>与底层资产关系</small><strong>{o.spv.assetRelationship}</strong></div><div><small>与发行企业关系</small><strong>{o.spv.issuerRelationship}</strong></div></>}
         </div>
         <a className="text-link" href="#documents">查看主体与权益文件 →</a>
       </section>}
      <section className="content-panel" id="offering"><h2>发行与认购</h2>{previewOnly ? <p>当前仅展示资产类型，认购价格、容量和时间尚未正式披露。</p> : <div className="info-grid">
        <div><small>项目状态</small><strong>{o.status}</strong></div><div><small>公开上架</small><strong>当前渠道可见</strong></div>
        <div><small>认购开始 · UTC+8</small><strong>{o.opensAt || '待披露'}</strong></div><div><small>认购截止 · UTC+8</small><strong>{o.closesAt || '待披露'}</strong></div>
        <div><small>发行容量</small><strong>{o.supplyUnits == null ? '待核实' : o.supplyUnits + ' 份'}</strong></div><div><small>可售容量</small><strong>{currentRemaining == null ? '待核实' : currentRemaining + ' 份'}</strong></div>
        <div><small>每份价格</small><strong>{priceU(o.priceCents)}</strong></div><div><small>最低认购额</small><strong>{priceU(o.minimumCents)}</strong></div>
      </div>}<div className="version-note">项目披露版本：{previewOnly ? '待披露' : publicVersion(o.offeringVersion)} · 资产估值不等于募集额</div></section>
      </details>
    </div>
    <aside className="summary-card action-panel purchase-panel">
      {previewOnly ? <><h2>项目尚未开放</h2><Button href={url(c,'/opportunities')} secondary>返回公开项目</Button></> : <>
        <div className="project-metric">
          <small>{headline}</small><strong>{metric}</strong>
          <p>{debt ? '利息按合同计算，实际支付取决于偿付能力。' : equity ? '股息取决于可分配利润与有效决议。' :
            rent ? '按 ' + rent.period + ' 的月净租金折算，实际分配随租赁情况变化。' : o.yieldLine}</p>
        </div>
        <div className="summary-row"><span>最低认购额</span><strong>{priceU(o.minimumCents)}</strong></div>
        <div className="summary-row"><span>每份价格</span><strong>{priceU(o.priceCents)}</strong></div>
        <div className="summary-row"><span>期限{!equity && ' / 分配'}</span><strong>{investmentPeriod(o)}</strong></div>
        <div className="summary-row"><span>{debt ? '还本方式' : '退出安排'}</span><strong>{exit}</strong></div>
        <div className="sale-progress">
          <div><span>认购进度</span><strong>{progress == null ? '待核实' : Number(progress.toFixed(2)) + '%'}</strong></div>
          {progress != null && <progress max="100" value={progress} aria-label="认购进度" />}
          <small>{progress != null && `剩余 ${currentRemaining} 份 / `}发行总量 {o.supplyUnits == null ? '待核实' : o.supplyUnits + ' 份'}</small>
        </div>
        <Button href={action.enabled && capacityReady ? actionUrl : undefined} disabled={!action.enabled || !capacityReady}>
          {action.enabled ? capacityReady ? '立即认购' : '暂不可认购' : action.label} <span aria-hidden="true">→</span>
        </Button>
        <p className="summary-foot">{action.enabled && !capacityReady ? '可售份额不足或待核实' : '认购截止 ' + (o.closesAt || '待披露') + '（UTC+8）'}</p>
      </>}
    </aside></div>
    {file !== null && <DocumentReader offering={o} channel={c} initialIndex={file} close={() => setFile(null)} />}
  </main>;
}

function Company({ c, issuerId }: { c: Channel; issuerId: string }) {
  const publishedIssuer = publicOfferings(c).find(o => o.issuerId === issuerId && o.sourcePublicationId);
  const company = publishedIssuer ? { name: publishedIssuer.issuerName, legal: publishedIssuer.issuerName, region: publishedIssuer.issuerJurisdiction || '待披露', business: '以获准公开的发行资料为准', disclosure: '仅展示已授权公开的项目资料', intro: '发行企业信息以已发布的披露版本为准。' } : issuers[issuerId as keyof typeof issuers];
  if (!company || !canShowCompany(offerings,c,issuerId,noListings)) return <NotFound c={c} />;
  const list = publicOfferings(c).filter(o => o.issuerId === issuerId && (o.listing === 'active' || o.sourcePublicationId));
  const previews = c.kind === 'v' ? publicOfferings(c).filter(o => o.issuerId === issuerId && o.listing === 'pending' && !o.sourcePublicationId) : [];
  return <main className="container inner-page"><div className="breadcrumb"><a href={safeReturn(c)}>返回来源页面</a><span>/</span>企业信息</div>
    <div className="company-hero"><div className="company-avatar large">{company.name.slice(0,1)}</div><div><p className="eyebrow">ISSUER PROFILE</p><h1>{company.name}</h1><p>{publicTerm(company.legal)}</p></div></div>
    <section className="content-panel"><h2>企业介绍</h2><p>{publicTerm(company.intro)}</p><div className="info-grid"><div><small>注册国家 / 地区</small><strong>{publicTerm(company.region)}</strong></div><div><small>业务方向</small><strong>{publicTerm(company.business)}</strong></div><div><small>经授权公开资料</small><strong>{publicTerm(company.disclosure)}</strong></div><div><small>企业与底层资产权利人</small><strong>可能不同；以各项目资产文件为准</strong></div></div><Notice>企业认证不代表资产安全或收益担保。</Notice></section>
    <div className="section-head"><h2>当前公开项目</h2></div>{list.length ? <div className={cardGridClass(list.length)}>{list.map(o => <Card key={o.id} c={c} o={o} />)}</div> : <Empty c={c} title="暂无当前渠道公开项目" detail="该企业目前没有公开上架项目。" />}{previews.length > 0 && <section className="preview-section"><div className="section-head"><h2>待开放资产类型</h2></div><div className={cardGridClass(previews.length)}>{previews.map(o => <Card key={o.id} c={c} o={o} />)}</div></section>}
  </main>;
}
function Placeholder({ c, name }: { c: Channel; name: string }) {
  const from = new URLSearchParams(location.search).get('from');
  const back = from?.startsWith(root(c) + '/') && !from.includes('//') ? from : url(c,'/opportunities');
  return <main className="container inner-page"><Breadcrumb c={c} tail={name} /><div className="empty"><h1>{name}</h1><p>此项服务暂未开放。您可以返回项目浏览，了解当前公开资料。</p><Button href={back} secondary>返回原项目或投资机会</Button></div></main>;
}
function NotFound({ c }: { c: Channel }) { return <main className="container inner-page"><Empty c={c} title="页面或资产不可访问" detail="链接无效，或当前渠道未获准公开此内容。" /></main>; }
function Demo() {
  const set = (value: string, dest = '/m') => { sessionStorage.setItem(scenarioKey,value); location.href = dest; };
  const [scope,setScope] = useState(sessionStorage.getItem('rwa-v11-joint-control-scope') || '/m');
  const [kyc,setKyc] = useState<KycStatus>('approved');
  const [mpc,setMpc] = useState<MpcStatus>('ready');
  const selected: Channel = scope === '/m' ? { kind:'m' } : { kind:'v', issuerSlug:scope.slice(3) };
  const availableScopes = [...new Set(['/m','/v/harbor','/v/cedar',...offerings.map(o=>'/v/'+o.issuerSlug)])];
  const demoAccount = activeAccount(selected);
  const applyAccount = () => {
    if (!demoAccount) return;
    const next = mpc === 'ready' ? withMpcResult(demoAccount,'ready') : { ...demoAccount, mpc, defaultWallet:demoAccount.defaultWallet === 'mpc' ? (demoAccount.ownVerified ? 'own' as const : undefined) : demoAccount.defaultWallet, walletVersion:demoAccount.walletVersion + (demoAccount.defaultWallet === 'mpc' ? 1 : 0) };
    saveAccount(selected,{ ...next, kyc, kycUpdatedAt:new Date().toISOString() });
    location.reload();
  };
  const items: [string,string,string][] = [['normal','未登录 · 正常项目','/m/opportunities/residence-01'],['ready','已登录且 KYC 已通过 · Mock','/m/opportunities/residence-01'],['kyc-required','已登录但需 KYC · Mock','/m/subscribe/residence-01/documents'],['upcoming','即将开放','/m/opportunities/residence-01'],['paused','暂停认购','/m/opportunities/residence-01'],['ended','认购已结束','/m/opportunities/residence-01'],['unknown','状态待核实','/m/opportunities/residence-01'],['no-listings','M 无有效 Listing','/m'],['mock-loading','加载状态预览','/m/opportunities'],['mock-error','异常状态预览','/m/opportunities'],['v-asset-harbor','V 海岚 · 四类房地产模板','/v/harbor/opportunities'],['v-asset-cedar','V 杉衡 · 债权及股权模板','/v/cedar/opportunities'],['payment-pending','付款待核实','/m/subscribe/residence-01/progress'],['payment-failed','付款失败','/m/subscribe/residence-01/progress'],['payment-unknown','付款状态未知','/m/subscribe/residence-01/progress'],['registration-pending','法定登记待核实','/m/subscribe/residence-01/progress'],['delivery-pending','Token 交付待核实','/m/subscribe/residence-01/progress']];
  return <main className="container inner-page"><p className="eyebrow">UNIFIED TEST CENTER</p><h1>投资者测试模块</h1><p>只改变本机前端 Mock 场景；不会产生真实登录、KYC、付款或登记事实。</p><div className="demo-controls">{items.map(([value,label,dest]) => <button key={value} onClick={() => set(value,dest)}>{label}</button>)}</div><p>当前页面场景：{scenario}</p><section className="content-panel demo-account"><h2>账户 / KYC / MPC 状态模拟</h2><p>先在对应渠道建立本地示例账户，再在此切换服务结果。状态变化仅影响该渠道账户。</p><div className="demo-account-controls"><label>账户渠道<select value={scope} onChange={event => {sessionStorage.setItem('rwa-v11-joint-control-scope',event.target.value);setScope(event.target.value)}}>{availableScopes.map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>KYC 结果<select value={kyc} onChange={event => setKyc(event.target.value as KycStatus)}>{(['not-started','processing','supplement','approved','failed','expired','unknown'] as KycStatus[]).map(value => <option key={value} value={value}>{value}</option>)}</select></label><label>MPC 结果<select value={mpc} onChange={event => setMpc(event.target.value as MpcStatus)}>{(['creating','ready','failed','unknown','service-gated'] as MpcStatus[]).map(value => <option key={value} value={value}>{value}</option>)}</select></label><button className="button" type="button" disabled={!demoAccount} onClick={applyAccount}>应用 Mock 结果</button></div><p>{demoAccount ? '当前账户：'+demoAccount.email : '该渠道当前标签未登录。'} <a className="text-link" href={scope + '/account'}>打开本地账户模拟 →</a></p><p><a className="text-link" href={scope + '/subscribe/' + (selected.kind === 'v' && selected.issuerSlug === 'cedar' ? 'debt-01' : 'residence-01') + '/quote'}>打开三步认购模拟 →</a></p></section><TestWalletControls key={scope} channel={selected} /><DemoBusinessControls key={scope} channel={selected} /><DemoDistributionControls key={scope} channel={selected} /><a className="text-link" href="/m">进入 M 首页 →</a></main>;
}
function App() {
  if(savedSiteMode&&(!savedIssuerSite||savedIssuerSiteError))return <main className="container inner-page"><h1>企业网站暂不可访问</h1><p>{savedIssuerSiteError||'企业网站映射待核实。'}</p><p>请向企业核对已保存的网址；未切换到其他企业。</p></main>;
  if (path === '/demo' || path === '/test-controls/investor') return path === '/test-controls/investor' && internalControlAllowed() ? <Demo /> : <main className="container inner-page"><h1>页面不可用</h1><p>当前无法访问此页面。</p><a className="text-link" href="/m">返回投资机会 →</a></main>;
  if (!channel) return <main className="container inner-page"><h1>选择投资者平台</h1><div className="entry-links"><Button href="/v/harbor">海岚资产</Button><Button href="/v/cedar" secondary>杉衡资本</Button><Button href="/m" secondary>Valnori Invest</Button></div></main>;
  const c = channel;
  const tail = path.slice(root(c).length) || '/';
  const detailMatch = /^\/opportunities\/([^/]+)$/.exec(tail);
  const companyMatch = /^\/issuers\/([^/]+)$/.exec(tail);
  const stepMatch = /^\/subscribe\/([^/]+)\/(quote|documents|payment|progress)$/.exec(tail);
  const orderMatch = /^\/investments\/orders\/([^/]+)$/.exec(tail);
  const holdingMatch = /^\/investments\/holdings\/([^/]+)$/.exec(tail);
  const distributionMatch = /^\/investments\/returns\/([^/]+)$/.exec(tail);
  const ticketMatch = /^\/account\/tickets\/([^/]+)$/.exec(tail);
  const messageMatch = /^\/messages\/([^/]+)$/.exec(tail);
  const documentMatch = /^\/disclosures\/([^/]+)\/(\d+)$/.exec(tail);
  const announcementMatch = /^\/disclosures\/announcements?\/([^/]+)$/.exec(tail);
  const accountMatch = /^\/account(\/profile|\/kyc|\/wallets|\/tickets)?$/.exec(tail === '/account/security' ? '/account' : tail);
  const visible = publicOfferings(c);
  let content: React.ReactNode;
  if (scenario === 'mock-loading' && (tail === '/opportunities' || detailMatch)) content = <main className="container inner-page"><div className="empty" role="status"><h1>正在加载项目</h1><p>正在获取当前渠道的公开项目信息。</p><Button href={url(c)} secondary>返回首页</Button></div></main>;
  else if (scenario === 'mock-error' && (tail === '/opportunities' || detailMatch)) content = <main className="container inner-page"><div className="empty" role="alert"><h1>项目暂时无法显示</h1><p>当前无法核实项目信息，请稍后重试。</p><Button href={url(c)} secondary>返回首页</Button></div></main>;
  else if (tail === '/') content = <InvestorHome channel={c} projects={visible} portalName={brand(c)} disclosureError={!!publishedDisclosureError} />;
  else if (tail === '/opportunities') content = <List c={c} />;
  else if (detailMatch) { const o = visible.find(item => item.id === detailMatch[1]); content = o ? <Detail c={c} o={o} /> : <NotFound c={c} />; }
  else if (companyMatch) content = <Company c={c} issuerId={companyMatch[1]} />;
  else if (stepMatch) { const o = visible.find(item => item.id === stepMatch[1]); content = o && o.status === '认购中' ? <SubscriptionPage channel={c} offering={o} step={stepMatch[2] === 'payment' ? 1 : stepMatch[2] === 'progress' ? 2 : 0} /> : <NotFound c={c} />; }
  else if (orderMatch) content = <OrderDetailPage visible={visible} channel={c} id={safeDecode(orderMatch[1])} />;
  else if (holdingMatch) content = <HoldingDetailPage channel={c} id={safeDecode(holdingMatch[1])} />;
  else if (distributionMatch) content = <DistributionDetailPage channel={c} id={safeDecode(distributionMatch[1])} />;
  else if (ticketMatch) content = <TicketDetailPage channel={c} id={safeDecode(ticketMatch[1])} />;
  else if (messageMatch) content = <MessageDetailPage channel={c} id={safeDecode(messageMatch[1])} noListings={noListings} />;
  else if (announcementMatch) content = <AnnouncementDetailPage channel={c} id={safeDecode(announcementMatch[1])} noListings={noListings} />;
  else if (documentMatch) content = <DisclosureDocumentPage channel={c} offeringId={safeDecode(documentMatch[1])} index={Number(documentMatch[2])} noListings={noListings} />;
  else if (accountMatch) content = <AccountPage channel={c} channelName={brand(c)} section={accountMatch[1] || ''} />;
  else if (tail === '/investments') content = <InvestmentsPage visible={visible} channel={c} />;
  else if (tail === '/support') content = <SupportPage channel={c} />;
  else if (tail === '/messages') content = <MessagesPage channel={c} noListings={noListings} />;
  else if (tail === '/disclosures') content = <DisclosuresPage channel={c} noListings={noListings} />;
  else if (['/terms','/privacy'].includes(tail)) content = <Placeholder c={c} name={{ '/terms':'使用条款','/privacy':'隐私政策' }[tail]!} />;
  else content = <NotFound c={c} />;
  return <><Header c={c} />{content}<Footer c={c} /></>;
}
function applyPaidClaimCredits() {
  for (const item of loadJointClaimEvents(investorStorage(), location.hostname, readAllOrders()))
    if (item.state === 'paid' && item.accountId) {
      const destination=walletKey(item.accountId,claimAddress(item));
      if (Number.isSafeInteger(item.sourceAmountMicroU) && item.sourceAmountMicroU! > 0)
        creditDemoWalletMicroU(item.accountId, item.id, item.sourceAmountMicroU!,destination);
      else if (item.kind !== 'dividend' && typeof item.grossCents === 'number' && Number.isSafeInteger(item.grossCents))
        creditDemoWalletMicroU(item.accountId, item.id, item.grossCents*10_000,destination);
    }
}
if (jointTestEnabled(investorStorage(), location.hostname)) {
  applyPaidClaimCredits();
  window.addEventListener('storage', event => {
    const prefix = lifecyclePrefix();
    if (!event.key?.startsWith(prefix)) return;
    const key = event.key.slice(prefix.length);
    if (key === JOINT_TEST_CLAIM_EVENTS) applyPaidClaimCredits();
    if ([JOINT_TEST_PUBLICATIONS, JOINT_TEST_LISTINGS, JOINT_TEST_APPLICATIONS, JOINT_TEST_CLAIM_EVENTS, 'rwa-v11-joint-income', 'rwa-v11-demo-business-date'].includes(key) || (prefix && key === 'rwa-v11-joint-equity-orders')) location.reload();
  });
}
// Re-check the current session when history restores a page after sign-out.
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
if(savedSiteMode)window.addEventListener('storage',event=>{if(event.key===(issuerPublicScope(window.location.search)?.prefix||'')+ISSUER_SITES_KEY)location.reload();});
