import { Button } from '../site';
import { paths } from '../config';
import { PageIntro } from '../Product';

export function InvestorPlatform() {
  return <main>
    <PageIntro title="Valnori Invest" description="统一投资者平台暂未对外开放。开放地区、投资资格和参与方式以平台公告为准。" />
    <section className="section container narrow">
      <h2>跨企业浏览公开项目</h2>
      <p>投资者可按资产类型、发行企业和认购状态筛选项目，查看权益安排、披露文件和风险。</p>
      <p>发行企业可逐项申请展示，由平台独立审核。企业专属门户与统一投资者平台分别管理账户和投资记录。</p>
      <Button href={paths.features + '#portal'} variant="text">了解企业专属门户</Button>
    </section>
  </main>;
}
