import { useLocation } from '@tanstack/react-router';
import { Button } from '../site';
import { paths } from '../config';
import { MarketLink, NextStep, PageIntro } from '../Product';

const features = [
  {
    id: 'assets', nav: '资产管理',
    body: '为资产建立档案，关联权属文件、权益结构与分配规则。每期发行都能追溯使用的资料版本。',
  },
  {
    id: 'issuance', nav: '项目与发行',
    body: '按期设置发行数量、单价、最低认购量和认购期限。发布前核对权益额度、披露文件和收款钱包。',
  },
  {
    id: 'token', nav: 'Token 管理',
    body: '查看每份凭证对应的权益，核对合约记录与交付状态。法律权益以有效登记和适用文件为准。',
  },
  {
    id: 'portal', nav: '投资者门户',
    body: '设置企业标志、网站名称和专属网址，展示本企业的公开项目。若需在 Valnori Invest 展示，须按项目单独申请。',
  },
  {
    id: 'subscription', nav: '投资者与认购',
    body: '按订单跟踪付款、配售、登记与凭证交付，按登记日核对持有人名册。投资者可在「我的投资」中查看进度。',
  },
  {
    id: 'funds', nav: '资金与结算',
    body: '认购款先进入本期托管合约。配售及登记生效后，系统自动交付凭证并释放对应资金。企业可查询实际到账与平台授权退款进度。',
  },
  {
    id: 'lifecycle', nav: '发行后管理',
    body: '按项目跟进租金分配、债权还本付息和普通股分红，核对每期应付与实付金额，查看业务报表。',
  },
];

export function Features() {
  const { hash } = useLocation();
  return <main>
    <PageIntro title="从发行准备到投后管理" description="Valnori Issuer 帮助企业管理资产、发行期次与投资者服务。" />
    <nav className="feature-jump" aria-label="功能分类">
      <div className="container">
        {features.map(item =>
          <a key={item.id} href={'#' + item.id} aria-current={hash === item.id ? 'location' : undefined}>{item.nav}</a>
        )}
      </div>
    </nav>
    <div className="container feature-list">
      {features.map(item =>
        <section className="feature-detail" id={item.id} key={item.id}>
          <h2 className={hash === item.id ? 'active' : undefined}>{item.nav}</h2>
          <div>
            <p>{item.body}</p>
            {item.id === 'portal' && <MarketLink />}
            {item.id === 'subscription' && <Button href={paths.help + '#question-20'} variant="text">查看付款后的流程</Button>}
          </div>
        </section>
      )}
    </div>
    <NextStep />
  </main>;
}
