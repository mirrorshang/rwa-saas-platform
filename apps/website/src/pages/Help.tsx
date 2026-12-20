import { useEffect, useState } from 'react';
import { Button, SectionHeading } from '../site';
import { PageIntro } from '../Product';
import { paths } from '../config';
import { helpQuestions, helpTutorials } from './helpData';

const categories = ['全部问题', ...new Set(helpQuestions.map(item => item.category))];

export function Help() {
  const [category, setCategory] = useState(categories[0]);
  const [open, setOpen] = useState(1);
  useEffect(() => {
    const followQuestion = () => {
      const question = helpQuestions.find(item => '#question-' + item.id === location.hash);
      if (question) {
        setCategory(categories[0]);
        setOpen(question.id);
      }
    };
    followQuestion();
    window.addEventListener('hashchange', followQuestion);
    return () => window.removeEventListener('hashchange', followQuestion);
  }, []);
  const questions = helpQuestions.filter(item => category === categories[0] || item.category === category);
  return <main>
    <PageIntro title="帮助中心" description="查询账户与订阅、发行准备、投资者认购和投后操作。">
      <div className="button-row"><a href="#questions">常见问题 ↓</a><a href="#tutorials">使用教程 ↓</a><a href="#support">联系支持 ↓</a></div>
    </PageIntro>
    <section className="section container narrow" id="questions">
      <SectionHeading title="常见问题" />
      <div className="filters">
        {categories.map(label => <button key={label} aria-pressed={category === label} onClick={() => {
          setCategory(label);
          setOpen(helpQuestions.find(item => label === categories[0] || item.category === label)?.id ?? -1);
        }}>{label}</button>)}
      </div>
      {questions.map(({ id, question, answer }) =>
        <div className="faq" key={id} id={'question-' + id}>
          <button aria-label={question} aria-expanded={open === id} onClick={() => setOpen(open === id ? -1 : id)}>{question}</button>
          {open === id && <p>{answer}</p>}
        </div>
      )}
    </section>
    <section className="section tint" id="tutorials">
      <div className="container narrow">
        <SectionHeading title="使用教程" description="操作权限取决于企业认证、角色和套餐。" />
        {helpTutorials.map(item => <details key={item.title}>
          <summary>{item.title}</summary>
          <ol>{item.steps.map(step => <li key={step}>{step}</li>)}</ol>
          <Button href={item.href} variant="text">{item.cta}</Button>
        </details>)}
      </div>
    </section>
    <section className="section container narrow" id="support">
      <h2>联系支持</h2>
      <p>在线咨询暂未开放。您可以按主题查看企业账户和订阅指引。</p>
      <div className="button-row">
        <Button variant="outline" href={paths.contact + '?topic=account'}>企业账户与使用</Button>
        <Button variant="outline" href={paths.contact + '?topic=standard'}>商业订阅</Button>
      </div>
    </section>
  </main>;
}
