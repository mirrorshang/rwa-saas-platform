import { Button, canUseLocalDemo, demoRoute } from '../site';
import { paths } from '../config';
import { PageIntro } from '../Product';

const steps = [
  ['确认企业和权限', '登录原企业工作台，在「企业管理」查看套餐，确认已获得订阅管理权限。'],
  ['准备企业认证', '按要求核对企业登记信息和授权代表资料。'],
  ['确认合同', '核对 Standard 的价格、计费周期、服务范围和外部费用。'],
  ['核对订阅账单', '确认订阅主体、金额、有效期和账单指定的 USDT 网络及收款信息。'],
  ['查看开通状态', '完成企业审核、合同确认和账单核验后，在原工作台查看权益状态。'],
];

const questions = [
  ['升级后原工作台的资料还在吗？', '沿用原工作台和符合条件的配置。体验期间的订单、余额和凭证仅供查看。'],
  ['如何支付订阅费？', '正式服务开放后，按原工作台的有效账单支付 USDT。企业订阅费与投资者认购款分别管理。'],
  ['企业资料需要补充怎么办？', '请管理员在原企业查看审核意见，按要求补充资料并跟进核验结果。'],
  ['付款已发出，套餐还未开通怎么办？', '先在原订单查看核验和开通进度，避免重复付款。遇到金额、网络或超时异常，请保留交易信息并在工作台跟进。'],
  ['如何续费？', '首期采用账单续费。到期提醒发出后，管理员可核对新账单并自行完成续费。'],
];

export function StandardUpgrade() {
  return <main>
    <PageIntro title="在原工作台升级 Standard" description="商业订阅价格和计费周期待公布。当前仅提供流程说明，正式申请与付款暂未开放。" />
    <section className="section container narrow" id="upgrade-process">
      <h2>升级流程</h2>
      <ol className="upgrade">{steps.map(([title, description]) =>
        <li key={title}><h3>{title}</h3><p>{description}</p></li>
      )}</ol>
      <p className="note">企业订阅、具体发行授权与统一投资者平台上架分别审核。</p>
      <Button href={demoRoute(paths.login + '?intent=standard')}>{canUseLocalDemo() ? '登录企业工作台' : '查看企业登录状态'}</Button>
    </section>
    <section className="section tint">
      <div className="container narrow">
        <h2>升级常见问题</h2>
        {questions.map(([question, answer]) => <details key={question}>
          <summary>{question}</summary><p>{answer}</p>
        </details>)}
        <Button variant="text" href={paths.help}>前往帮助中心</Button>
      </div>
    </section>
  </main>;
}
