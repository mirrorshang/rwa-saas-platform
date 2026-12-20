import { Button, SectionHeading } from '../site';
import { paths } from '../config';
import { AssetCards, ExperienceLink, MarketLink, NextStep } from '../Product';

export function Home() {
  return <main>
    <section className="hero night">
      <div className="container hero-copy">
        <h1>RWA 发行与<em>投后管理</em>平台</h1>
        <p>为发行机构提供专属投资者门户，集中管理项目发行、认购和收益分配。</p>
        <div className="button-row">
          <ExperienceLink />
          <Button href={paths.features} variant="outline">探索产品功能</Button>
        </div>
      </div>
    </section>
    <section className="section container">
      <div className="asset-heading">
        <SectionHeading title="支持的资产与权益" />
        <Button variant="text" href={paths.solutions}>查看解决方案</Button>
      </div>
      <AssetCards />
    </section>
    <section className="section tint">
      <div className="container">
        <SectionHeading title="两种投资者入口" />
        <div className="pair channels">
          <article>
            <h3>企业专属投资者门户</h3>
            <p>企业通过专属网址发布项目，投资者可查看文件、参与认购和管理持仓。</p>
            <Button variant="text" href={paths.features + '#portal'}>了解专属门户</Button>
          </article>
          <article>
            <h3>Valnori Invest</h3>
            <p>投资者可浏览多家企业的公开项目。企业按项目申请上架，由平台独立审核。</p>
            <MarketLink />
          </article>
        </div>
        <p className="note">两个入口的账户、订单和持仓分别管理。</p>
      </div>
    </section>
    <NextStep />
  </main>;
}
