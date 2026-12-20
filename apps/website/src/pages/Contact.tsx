import { Button } from '../site';
import { paths } from '../config';
import { PageIntro } from '../Product';

const topics = [
  ['account', '企业账户与登录', '查看企业工作台入口与验证码说明。', paths.help + '#question-1'],
  ['product', '产品功能', '了解发行、认购与投后管理功能。', paths.features],
  ['sandbox', '产品体验', '从新手教程了解如何创建第一期发行。', paths.help + '#tutorials'],
  ['standard', 'Standard 与账单', '核对升级条件、订阅流程和付款状态。', paths.upgrade],
  ['marketplace', '平台展示申请', '查看项目申请和独立审核要求。', paths.help + '#question-15'],
  ['business', '商业合作', '了解企业发行与多项目运营方案。', paths.solutions],
];

function savedMessage() {
  try {
    const draft = JSON.parse(sessionStorage.getItem('wdex-contact-draft') || '{}');
    return typeof draft?.message === 'string' ? draft.message : '';
  } catch {
    return '';
  }
}

export function Contact() {
  const topic = new URLSearchParams(location.search).get('topic');
  const message = savedMessage();
  return <main>
    <PageIntro title="联系我们" description="在线咨询暂未开放。请选择相关主题，直接查看操作指引。" />
    <section className="container section">
      <div className="pair topics">
        {topics.map(([id, title, body, href]) =>
          <a key={id} href={href} className={id === topic ? 'selected' : ''}>
            <h3>{title}</h3><p>{body}</p>
          </a>
        )}
      </div>
      {message && <details><summary>本次会话中的咨询草稿（未发送）</summary><p>{message}</p></details>}
      <Button variant="text" href={paths.help}>查看全部常见问题</Button>
    </section>
  </main>;
}
