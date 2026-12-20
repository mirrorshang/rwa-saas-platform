import { useLocation } from '@tanstack/react-router';
import { Button } from '../site';
import { paths } from '../config';
import { MarketLink, NextStep, PageIntro } from '../Product';

const features = [
  {
    id: 'assets', title: '资产管理',
    summary: '为住宅物业、企业借款和非上市企业股权建档，关联权属文件与收益分配规则。',
    detail: '同一资产分多期发行时，可逐期查阅当时采用的估值依据、权益条款和资料版本。',
  },
  {
    id: 'issuance', title: '项目与发行',
    summary: '在同一项目下分期发行，分别设置发行数量、单价、最低认购量和认购期限。',
    detail: '发布前核对可用权益额度、披露文件和收款钱包。发布后可按期查看认购进度。',
  },
  {
    id: 'token', title: 'Token 管理',
    summary: '查明每份 Token 对应的租金收益比例、债权本金或普通股股数。',
    detail: '按发行期次查看合约地址、交付状态和交易记录。法律权益以有效登记和适用文件为准。',
  },
  {
    id: 'portal', title: '投资者门户',
    summary: '用企业名称、标志和专属网址搭建投资者门户，集中展示本企业的公开项目。',
    detail: '投资者可从专属网址查阅披露文件并发起认购。如需在 Valnori Invest 展示，企业可按项目申请上架。',
  },
  {
    id: 'subscription', title: '投资者与认购',
    summary: '企业可逐笔跟踪付款、配售、法定登记和凭证交付，按登记日核对持有人名册。',
    detail: '投资者在「我的投资」中打开订单，即可查看当前进度和下一步，例如「付款成功，等待配售」。',
  },
  {
    id: 'funds', title: '资金与结算',
    summary: '认购款先进入本期托管合约。配售和登记生效后，系统在交付凭证的同时将对应款项转入指定企业钱包。',
    detail: '企业可在「收款记录」核对实际到账金额。遇到部分配售，可按原订单查询平台授权的差额退款进度。',
  },
  {
    id: 'lifecycle', title: '发行后管理',
    summary: '按项目跟进租金分配、债权还本付息和普通股分红，查看各期履约安排。',
    detail: '分配时按登记日名册核算每位持有人的应得金额，在「分配记录」中逐笔核对应付与实付金额。',
  },
];

export function Features() {
  const { hash } = useLocation();
  return <main>
    <PageIntro title="从发行准备到投后管理" description="Valnori Issuer 帮助企业管理资产、发行期次与投资者服务。" />
    <div className="container feature-list">
      {features.map(item =>
        <section className="feature-detail" id={item.id} key={item.id}>
          <h2 className={hash === item.id ? 'active' : undefined}>{item.title}</h2>
          <div>
            <p>{item.summary}</p>
            <p>{item.detail}</p>
            {item.id === 'portal' && <MarketLink />}
            {item.id === 'subscription' && <Button href={paths.help + '#question-20'} variant="text">查看付款后的流程</Button>}
          </div>
        </section>
      )}
    </div>
    <NextStep />
  </main>;
}
