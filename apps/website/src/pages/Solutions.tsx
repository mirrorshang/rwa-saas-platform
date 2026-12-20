import { Button, SectionHeading } from '../site';
import { paths } from '../config';
import { AssetCards, NextStep, PageIntro } from '../Product';

export function Solutions() {
  return <main>
    <PageIntro title="适合不同团队的发行方案" description="从首次发行到多项目运营，按业务需要安排发行与履约。" />
    <div className="container section pair">
      <section id="asset-manager">
        <h2>资产管理机构</h2>
        <p>集中管理多项资产的档案和权益版本，按合同日期跟进待办，核对各期分配和实际支付。</p>
        <Button variant="text" href={paths.features + '#lifecycle'}>了解投后管理</Button>
      </section>
      <section id="issuer">
        <h2>发行企业与项目方</h2>
        <p>从第一期发行开始，设置认购条款、发布项目，使用企业专属门户服务投资者，跟踪配售和资金到账。</p>
        <Button variant="text" href={paths.features + '#issuance'}>了解发行管理</Button>
      </section>
    </div>
    <section className="section tint">
      <div className="container">
        <SectionHeading title="三类资产的运营场景" description="具体安排以每期发行文件为准。" />
        <AssetCards examples />
        <p className="note">高级白标和 API 合作仍在规划中，具体范围与开放时间待公布。</p>
      </div>
    </section>
    <NextStep />
  </main>;
}
