import React, { useState } from 'react';
import { basePath, filterOfferings, investmentPeriod, priceU, type Channel, type Offering } from './domain';
import { investorRoute } from './issuerPublicScope';
import { investorStorage } from './lifecycleStorage';
import { readEquityAnnouncements, visibleEquityAnnouncements } from './equityAnnouncements';
import { investorText } from './formalCopy';
import { cardReturn } from './investmentSummary';
import { DocumentList, DocumentReader } from './ProjectDocuments';
import office from './assets/dev01r-hero.png';
import residence from './assets/dev01r-residence.png';
import debt from './assets/dev01r-debt.png';
import './investorHome.css';

type HomeProps = { channel: Channel; projects: Offering[]; portalName: string; disclosureError: boolean };

const assetLabel = (category: string) => {
  if (category === '非上市普通股权') return '非上市企业';
  if (category === '企业借款债权') return '企业借款';
  return category;
};

const assetNames = (projects: Offering[]) =>
  [...new Set(projects.map(({ category }) => category === '非上市普通股权' ? '非上市普通股' : assetLabel(category)))];

function rightLabel(project: Offering) {
  if (project.category === '非上市普通股权' && project.right === '股权') return '普通股股权';
  if (project.category === '住宅物业' && project.right === '收益参与权') return '租金收益参与权';
  return project.right;
}

const minimum = (project: Offering) => project.minimumCents === null
  ? '最低认购额待披露'
  : priceU(project.minimumCents).replace('.00 USDT', ' USDT') + ' 起';

function describeRights(project: Offering) {
  if (project.right === '债权') return {
    image: debt, question: '借款企业怎样还本付息？',
    answer: '核对合同利率、付息周期和本金偿还日期。借款企业的偿付能力会影响实际到账金额与时间。'
  };
  if (project.right === '股权') return {
    image: office, question: '持有普通股可以获得什么？',
    answer: '查看每份对应的股数、股东登记方式与表决权。股息取决于可分配利润和有效决议，退出还受转让条件限制。'
  };
  if (project.category === '住宅物业' && project.right === '收益参与权') return {
    image: residence, question: '租金收益如何计算？',
    answer: '实收租金扣除合同约定的费用后，按持有份额分配。空置、欠租和维修支出会影响分配金额。'
  };
  return {
    image: office, question: '如何了解这类项目的权益？',
    answer: '请核对项目披露中的收益来源、分配规则和参与期限。资产经营情况会影响实际分配金额。'
  };
}

function ProjectSummary({project, channel}: {project: Offering; channel: Channel}) {
  const metric = cardReturn(project);
  const market = channel.kind === 'm';
  const base = basePath(channel);
  const description = describeRights(project);
  const detail = investorRoute(base + '/opportunities/' + project.id);
  const deadline = project.status === '认购中' && project.closesAt;
  return <article className="home-project">
    <div className="home-project-info">
      {!market && <img src={project.siteImages?.[0] || description.image} alt="" />}
      <div>
        {market ? <small>{project.issuerName}</small> :
          <strong className="home-phase">{project.status}{deadline && ' · ' + deadline + ' 截止'}</strong>}
        <h3><a href={detail}>{project.title}</a></h3>
        <small>{assetLabel(project.category)} · {rightLabel(project)} · {project.place}</small>
      </div>
    </div>
    <div className="home-metric">
      <strong>{metric.label} {metric.value}</strong>
      <small>{metric.note}</small>
    </div>
    <div className="home-minimum">
      <strong>{minimum(project)}</strong>
      {market && <span className="home-phase">{project.status}　→</span>}
    </div>
    {!market && <>
      <div className="home-explainer">
        <h3>{description.question}</h3><p>{description.answer}</p>
      </div>
      <div className="home-heading">
        <small>投资期限　{investmentPeriod(project, 'term')}</small>
        <a className="text-link" href={detail}>项目详情　→</a>
      </div>
    </>}
  </article>;
}

function IssuerHome({channel, projects, portalName, previews}: Omit<HomeProps, 'disclosureError'> & { previews: Offering[] }) {
  const [file, setFile] = useState<number | null>(null);
  const base = basePath(channel);
  const listing = investorRoute(base + '/opportunities');
  const open = projects.filter(project => project.status === '认购中');
  const current = open[0] || projects[0];
  const categories = assetNames(projects);
  const notices = visibleEquityAnnouncements(
    readEquityAnnouncements(investorStorage(), location.hostname), projects, channel, null, []
  ).sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 3);
  return <>
    <section className="issuer-intro">
      <div className="issuer-copy">
        {portalName !== current?.issuerName && current && <span>{portalName}</span>}
        <h1>{current?.issuerName || portalName}</h1>
        <p>了解{categories.length ? categories.join('、') : '本企业'}的发行安排，查阅各期项目的认购文件与风险披露。</p>
        <div className="issuer-actions">
          {current && <a className="button" href={investorRoute(base + '/issuers/' + current.issuerId + '?from=' + encodeURIComponent(base))}>查看企业资料　↗</a>}
          <a href={listing}>浏览全部项目　→</a>
        </div>
        <div className="issuer-stats">
          <span><b>{projects.length}</b> 公开项目</span>
          <span><b>{open.length}</b> 认购中</span>
          <span><b>{categories.length}</b> 资产类别</span>
        </div>
      </div>
      <div className="home-photo"><img src={office} alt="" /><small>建筑配图仅作示意</small></div>
    </section>
    {current ? <section className="issue-pair">
      <div className="home-panel">
        <div className="home-heading"><h2>{open.length ? '本期发行安排' : '最近发行项目'}</h2><a className="text-link" href={listing}>完整发行列表　→</a></div>
        <ProjectSummary project={current} channel={channel} />
      </div>
      <div className="home-panel">
        <div className="home-heading"><h2>本期披露文件</h2><a className="text-link" href={investorRoute(base + '/disclosures')}>全部披露　→</a></div>
        <p>{current.title}</p>
        <DocumentList offering={current} open={setFile} />
        {file !== null && <DocumentReader channel={channel} offering={current} initialIndex={file} close={() => setFile(null)} />}
      </div>
    </section> : <div className="home-panel"><h2>暂无公开项目</h2><p>项目发布后可在这里查阅发行安排和文件。</p></div>}
    {previews.length > 0 && <section className="home-panel">
      <div className="home-heading"><h2>待开放资产类型</h2><a className="text-link" href={listing + '#asset-preview'}>查看预告　→</a></div>
      <p>{assetNames(previews).join('、')}暂未开放认购。</p>
    </section>}
    {notices.length > 0 && <section className="home-panel">
      <h2>企业公告</h2>
      {notices.map(notice => <a key={notice.id} className="home-heading home-announcement"
        href={investorRoute(base + '/disclosures/announcement/' + encodeURIComponent(notice.id))}>
        <strong>{investorText(notice.title)}</strong><small>{notice.publishedAt.slice(0, 10)}　↗</small>
      </a>)}
    </section>}
    <section className="home-panel">
      <div className="home-heading"><h2>投资者常见问题</h2><a className="text-link" href={investorRoute(base + '/support')}>帮助与客服　→</a></div>
      <details><summary>认购后在哪里查看登记和交付进度？</summary>
        <p>在<a href={investorRoute(base + '/investments')}>我的投资</a>中打开订单详情，可以分别查看付款、配售、法定登记和权益凭证交付状态。</p>
      </details>
      <details><summary>如何确认每份权益凭证对应的权利？</summary>
        <p>打开项目详情，核对每份对应的权益、登记主体和期限，再查阅本期核心协议与风险披露。凭证的具体权利以有效法律文件为准。</p>
      </details>
    </section>
  </>;
}

function MarketHome({projects, channel}: Pick<HomeProps, 'projects' | 'channel'>) {
  const [selection, setSelection] = useState(0);
  const base = basePath(channel);
  const listing = base + '/opportunities';
  const companies = new Map<string, Offering[]>();
  const groups = new Map<string, Offering[]>();
  for (const project of projects) {
    const key = project.category + ':' + project.right;
    if (!companies.has(project.issuerId)) companies.set(project.issuerId, []);
    if (!groups.has(key)) groups.set(key, []);
    companies.get(project.issuerId)!.push(project);
    groups.get(key)!.push(project);
  }
  const categories = [...groups.values()].sort((a, b) => b.length - a.length);
  const selected = (categories[selection] || categories[0])?.[0];
  const description = selected && describeRights(selected);
  const filters = selected && new URLSearchParams({subcategory: selected.category, right: selected.right});
  return <>
    {selected ? <>
      <section className="market-discovery">
        <div>
          <strong className="home-phase">{companies.size} 家发行企业　 /　{projects.length} 个公开项目</strong>
          <h1>你将获得哪种权益？</h1>
          <p>选择一类资产，看看回报从哪里来、什么时候分配，以及需要留意哪些风险。</p>
          <div className="home-choices" role="group" aria-label="按资产和权益浏览">
            {categories.map((rows, index) =>
              <button key={rows[0].id} type="button" aria-pressed={rows[0] === selected} aria-controls="rights-description"
                onClick={() => setSelection(index)}>
                <span><strong>{assetLabel(rows[0].category)}</strong>{rightLabel(rows[0])}</span>
                <span>{rows.length} 项　→</span>
              </button>)}
          </div>
          <a className="button" href={listing}>浏览全部投资机会　→</a>
        </div>
        <div id="rights-description" aria-live="polite">
          <div className="home-photo"><img src={description.image} alt="" /><small>配图仅作示意</small></div>
          <div className="home-caption">
            <div className="home-heading">
              <h2>{description.question}</h2>
              <a className="text-link" href={listing + '?' + filters}>查看{assetLabel(selected.category)}项目　→</a>
            </div>
            <p>{description.answer}</p>
          </div>
        </div>
      </section>
      <section>
        <div className="home-heading"><h2>了解发行企业</h2><small>仅统计当前平台已公开的项目</small></div>
        <div className="home-companies">
          {[...companies.entries()].sort((a, b) => b[1].length - a[1].length).map(([id, rows]) =>
            <a key={id} href={base + '/issuers/' + id + '?from=' + encodeURIComponent(base)}>
              <span className="home-monogram">{rows[0].issuerName.slice(0, 1)}</span>
              <div><h3>{rows[0].issuerName}</h3><small>{assetNames(rows).join(' · ')}</small></div>
              <strong>{rows.length} 项　↗</strong>
            </a>)}
        </div>
      </section>
      <section className="home-panel home-latest">
        <div className="home-heading"><h2>最新上架</h2><a href={listing} className="text-link">查看全部　→</a></div>
        {projects.slice(0, 2).map(project => <ProjectSummary key={project.id} project={project} channel={channel} />)}
      </section>
    </> : <section className="home-panel"><h1>暂无公开项目</h1><p>项目上架后可在这里了解资产与发行企业。</p>
      <a className="text-link" href={listing}>浏览投资机会　→</a>
    </section>}
    <section className="home-panel">
      <div className="home-heading"><h2>第一次认购</h2><a className="text-link" href={base + '/support'}>帮助中心　→</a></div>
      <ol className="home-process">
        <li>了解资产和权益</li><li>注册并开通钱包</li><li>完成身份认证</li><li>确认文件并支付 USDT</li><li>查看登记与持仓</li>
      </ol>
      <details><summary>真实世界资产（RWA）与权益凭证有什么关系？</summary>
        <p>房产、借款债权和企业股份都可以作为底层资产。投资者取得的具体权利取决于合同与登记安排。认购前请核对每份凭证对应的权益和退出条件。</p>
      </details>
      <details><summary>为什么参考回报和实际到账金额会有差异？</summary>
        <p>租金分配取决于实际收入和扣除费用，借款还款受偿付能力影响，股息分配需要有效决议。投资可能损失本金，请查阅各项目的<a href={base + '/disclosures'}>风险披露</a>。</p>
      </details>
    </section>
  </>;
}

export function InvestorHome({channel, projects, portalName, disclosureError}: HomeProps) {
  const listed = filterOfferings(projects.filter(project => project.listing === 'active' || project.sourcePublicationId), { sort: 'latest' });
  return <main className="container investor-home">
    {disclosureError && <div className="notice" role="note">部分项目资料有待核对，暂不可展示。请稍后查看或联系项目方。</div>}
    {channel.kind === 'v' ? <IssuerHome channel={channel} projects={listed} portalName={portalName}
        previews={projects.filter(project => project.listing === 'pending' && !project.sourcePublicationId)} />
      : <MarketHome channel={channel} projects={listed} />}
  </main>;
}
