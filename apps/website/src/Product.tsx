import type { ReactNode } from 'react';
import { marketplaceIsOpen, marketplaceLink, paths } from './config';
import { Button, canUseLocalDemo, demoRoute } from './site';

export function ExperienceLink() {
  return canUseLocalDemo()
    ? <Button href={demoRoute(paths.login + '?intent=free')}>免费体验</Button>
    : <Button href={paths.help + '#tutorials'}>查看体验指南</Button>;
}

export function MarketLink() {
  return <Button variant="text" href={marketplaceLink}>
    {marketplaceIsOpen ? '进入投资者平台' : '查看平台开放状态'}
  </Button>;
}

export function NextStep() {
  return <section className="night next">
    <div className="container">
      <div>
        <h2>体验项目发行流程</h2>
        <p>从创建项目开始，了解认购、配售和投后管理。</p>
      </div>
      <div className="button-row">
        <ExperienceLink />
        <Button variant="outline" href={paths.pricing}>查看订阅方案</Button>
      </div>
    </div>
  </section>;
}

export function PageIntro({ title, description, children }: {
  title: string; description: string; children?: ReactNode;
}) {
  return <section className="night intro">
    <div className="container">
      <h1>{title}</h1><p>{description}</p>{children}
    </div>
  </section>;
}

const assets = [
  {
    id: 'residence', name: '住宅物业', right: '租金收益参与权',
    summary: '按合同约定的周期和持有份额分配净租金。',
    example: '物业管理团队按月归集实收租金和费用，按登记日持有份额核算每位投资者的应分金额，再逐笔核对支付结果。',
  },
  {
    id: 'debt', name: '企业借款', right: '债权',
    summary: '按合同利率计息，分别跟踪付息与本金偿还。',
    example: '物流企业为周转借款设定付息日和到期日。每期按已登记的未偿本金核算利息，到期单独跟踪本金清偿。',
  },
  {
    id: 'equity', name: '非上市企业', right: '普通股股权',
    summary: '支持新股增发和单一股东老股转让，按有效决议分红。',
    example: '企业增发普通股，明确每份对应的股数，登记后更新股东名册。通过分红决议后，按登记日持股核算股息。',
  },
];

export function AssetCards({ examples = false }: { examples?: boolean }) {
  return <div className="asset-cards">
    {assets.map(asset =>
      <article key={asset.id}>
        <img src={'/previews/' + asset.id + '.jpg'} alt="" width="900" height="506" loading="lazy" />
        <div>
          <h3>{asset.name}<span>{asset.right}</span></h3>
          <p>{examples ? asset.example : asset.summary}</p>
        </div>
      </article>
    )}
  </div>;
}
