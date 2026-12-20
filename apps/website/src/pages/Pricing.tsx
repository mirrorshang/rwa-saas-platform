import { Button } from '../site';
import { paths } from '../config';
import { ExperienceLink, PageIntro } from '../Product';
import { helpQuestions } from './helpData';

const comparison = [
  ['工作台与团队', '免费准备资料和预览', '按企业角色与权限管理'],
  ['资产、权益与文件', '准备资料与草稿', '管理资产档案、权益版本与法律文件'],
  ['多期发行', '准备发行草稿', '经核验后确认和发布'],
  ['专属投资者门户', '预览门户配置', '经企业认证及授权后公开访问'],
  ['投资者与认购', '了解认购流程', '资格核对、订单和配售管理'],
  ['登记与 Token', '预览凭证', '关联有效登记与凭证交付记录'],
  ['资金管理', '预览资金记录', '跟踪托管、到账和异常退款'],
  ['投后与报表', '预览业务报表', '跟踪履约、分配和实际支付'],
];

export function Pricing() {
  return <main>
    <PageIntro title="选择适合企业的订阅方案" description="从资料准备开始，按业务需要在原工作台升级。" />
    <section className="container section plans">
      <div className="pair">
        <article>
          <h2>Free</h2><strong>永久免费</strong>
          <p>适合了解产品、准备资产资料和预览发行草稿的团队。</p>
          <ExperienceLink />
        </article>
        <article>
          <h2>Standard</h2><strong>价格待公布</strong>
          <p>适合需要管理多期发行、运营企业门户和持续服务投资者的机构。</p>
          <Button href={paths.upgrade} variant="outline">了解升级条件</Button>
        </article>
      </div>
      <p className="note">Free 提供功能预览，具体范围以企业权限为准。体验期间不涉及资金划转和权益登记。</p>
    </section>
    <section className="tint section">
      <div className="container narrow">
        <h2>方案对比</h2>
        <table>
          <thead><tr><th scope="col">功能</th><th scope="col">Free</th><th scope="col">Standard</th></tr></thead>
          <tbody>{comparison.map(([name, free, standard]) =>
            <tr key={name}><th scope="row">{name}</th><td>{free}</td><td>{standard}</td></tr>
          )}</tbody>
        </table>
        <p className="note">正式业务还需满足企业认证、适用法律和操作授权条件。Valnori Invest 按项目独立审核上架。</p>
        <Button variant="text" href={paths.upgrade}>查看 Standard 升级流程</Button>
      </div>
    </section>
    <section className="section container narrow">
      <h2>订阅常见问题</h2>
      {helpQuestions.filter(item => item.category === '订阅与账单').map(item =>
        <details key={item.id}><summary>{item.question}</summary><p>{item.answer}</p></details>
      )}
      <Button variant="text" href={paths.help}>查看帮助中心</Button>
    </section>
  </main>;
}
