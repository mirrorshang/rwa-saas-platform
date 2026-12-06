import React, { useState } from 'react';
import { activeAccount } from './account.ts';
import { offerings } from './data.ts';
import { basePath, type Channel } from './domain.ts';
import { allowedContentOfferings, messageReadKey, messagesFor } from './investorContent.ts';
import { readAllDistributions } from './postInvestment.ts';
import { readAllOrders } from './subscription.ts';
import { readAllTickets } from './tickets.ts';

const date = (value: string) => value.slice(0, 10);
const publicText = (value: string) => value.replace(/前端 Mock 演示内容|Mock 文本|Mock/gi, '').replaceAll('Offering', '项目').trim();
const publicFileSource = (value?: string) => ({ Asset: '资产资料', Instrument: '权益文件', Offering: '发行文件' })[value as 'Asset' | 'Instrument' | 'Offering'] || '来源待核实';
const offeringTitle = (id?: string) => id ? offerings.find(item => item.id === id)?.title || '项目信息待核实' : '账户通知';
const docUrl = (channel: Channel, offeringId: string, index: number) => basePath(channel) + '/disclosures/' + offeringId + '/' + index;
const messageUrl = (channel: Channel, id: string) => basePath(channel) + '/messages/' + encodeURIComponent(id);

export function MessagesPage({ channel, noListings = false }: { channel: Channel; noListings?: boolean }) {
  const root = basePath(channel), account = activeAccount(channel), orders = readAllOrders();
  const visible = allowedContentOfferings(offerings, channel, account, orders, noListings);
  const messages = messagesFor(channel, account, orders, readAllTickets(), readAllDistributions(), visible, Date.now());
  return <main className="container inner-page">
    <div className="page-head"><div><p className="eyebrow">MESSAGES</p><h1>消息与通知</h1><p>订单、工单、收益及项目资料更新按当前账户和渠道显示。</p></div></div>
    {!account ? <div className="empty"><h2>请登录查看消息</h2><a className="button" href={root + '/account?from=' + encodeURIComponent(root + '/messages')}>前往登录</a></div>
      : messages.length ? <div className="record-list message-list">{messages.map(item => {
        const read = localStorage.getItem(messageReadKey(channel, account, item.id)) === 'yes';
        return <article className="content-panel" key={item.id}><div><p className="eyebrow">{item.category} · {read ? '已读' : '未读'}</p><h2>{publicText(item.title)}</h2><p>{publicText(item.summary)}</p><small>{offeringTitle(item.offeringId)} · 更新于 {date(item.updatedAt)}</small></div><a className="text-link" href={messageUrl(channel, item.id)}>查看消息 →</a></article>;
      })}</div>
      : <div className="empty"><h2>暂无消息</h2><p>当前账户尚无订单、工单或可见项目资料更新。</p></div>}
    <div className="notice"><span>!</span>已读标记只影响消息展示，不构成电子签署、法定送达或原业务状态变更。</div>
  </main>;
}

export function MessageDetailPage({ channel, id, noListings = false }: { channel: Channel; id: string; noListings?: boolean }) {
  const root = basePath(channel), account = activeAccount(channel), orders = readAllOrders();
  const visible = allowedContentOfferings(offerings, channel, account, orders, noListings);
  const item = messagesFor(channel, account, orders, readAllTickets(), readAllDistributions(), visible, Date.now()).find(message => message.id === id);
  const [read, setRead] = useState(account ? localStorage.getItem(messageReadKey(channel, account, id)) === 'yes' : false);
  if (!account) return <main className="container inner-page"><div className="empty"><h1>请登录查看消息</h1><a className="button" href={root + '/account?from=' + encodeURIComponent(messageUrl(channel, id))}>前往登录</a></div></main>;
  if (!item) return <main className="container inner-page"><div className="empty"><h1>消息不可访问</h1><p>该消息不存在，或当前账户无权查看。</p><a className="button button-secondary" href={root + '/messages'}>返回消息列表</a></div></main>;
  const mark = () => { localStorage.setItem(messageReadKey(channel, account, id), 'yes'); setRead(true); };
  return <main className="container inner-page"><div className="breadcrumb"><a href={root + '/messages'}>消息</a><span>/</span><span>消息详情</span></div>
    <section className="content-panel message-detail"><p className="eyebrow">{item.category} · {read ? '已读' : '未读'}</p><h1>{publicText(item.title)}</h1><p>{publicText(item.summary)}</p>
      <div className="info-grid"><div><small>关联项目</small><strong>{offeringTitle(item.offeringId)}</strong></div><div><small>创建 / 更新</small><strong>{date(item.createdAt)} / {date(item.updatedAt)}</strong></div></div>
      <div className="notice"><span>!</span>请进入关联业务页面核对当前状态；已读标记不改变订单、付款或登记结果。</div>
      <div className="message-actions">{!read && <button className="button button-secondary" onClick={mark}>标为已读</button>}<a className="button" href={item.link}>查看关联业务 →</a></div>
    </section>
  </main>;
}

export function DisclosuresPage({ channel, noListings = false }: { channel: Channel; noListings?: boolean }) {
  const root = basePath(channel), account = activeAccount(channel);
  const published = allowedContentOfferings(offerings, channel, account, readAllOrders(), noListings).filter(item => !!item.sourcePublicationId);
  const files = published.flatMap(offering => offering.documents.map((document, index) => ({ offering, document, index })));
  return <main className="container inner-page">
    <div className="page-head"><div><p className="eyebrow">DISCLOSURES</p><h1>公告与披露文件</h1><p>仅展示有发布来源的公开资料；文件名称与版本不等于文件原件。</p></div></div>
    <section className="content-panel"><h2>项目公告</h2><p>当前暂无已发布公告。</p></section>
    <section className="content-panel"><h2>法律与风险文件</h2>
      {files.length ? <div className="disclosure-list">{files.map(({ offering, document, index }) => <div key={offering.id + ':' + index}><div><strong>{offering.title} · {document.name}</strong><small>{publicText(document.version)} · 正式文件原件尚未提供</small></div><a className="text-link" href={docUrl(channel, offering.id, index)}>查看文件信息 →</a></div>)}</div>
        : <p>当前暂无可访问的已发布文件信息。正式文件原件尚未提供。</p>}
    </section>
    <div className="notice"><span>!</span>正式文件原件尚未提供，暂不可查看或下载。文件信息不构成法律签署或投资依据。</div>
    <a className="text-link" href={root + '/opportunities'}>返回投资机会 →</a>
  </main>;
}

export function DisclosureDocumentPage({ channel, offeringId, index, noListings = false }: { channel: Channel; offeringId: string; index: number; noListings?: boolean }) {
  const root = basePath(channel), account = activeAccount(channel);
  const offering = allowedContentOfferings(offerings, channel, account, readAllOrders(), noListings).find(item => item.id === offeringId && !!item.sourcePublicationId);
  const document = offering?.documents[index];
  if (!offering || !document) return <main className="container inner-page"><div className="empty"><h1>文件不可访问</h1><p>文件不存在，或当前渠道及账户无权查看已发布的文件信息。</p><a className="button button-secondary" href={root + '/disclosures'}>返回公告与披露</a></div></main>;
  return <main className="container inner-page"><div className="breadcrumb"><a href={root + '/disclosures'}>公告与披露</a><span>/</span><span>文件详情</span></div>
    <section className="content-panel disclosure-detail"><p className="eyebrow">DISCLOSURE RECORD</p><h1>{document.name}</h1><p>{offering.title} · {publicText(document.version)}</p>
      <div className="info-grid"><div><small>文件来源</small><strong>{publicFileSource(document.source)}</strong></div><div><small>原件状态</small><strong>正式文件原件尚未提供</strong></div></div>
      <div className="notice"><span>!</span>暂不可查看或下载。文件名称与版本仅供核对，不代表文件正文已提供或法律签署已完成。</div>
      <a className="button button-secondary" href={root + '/disclosures'}>返回公告与披露</a>
    </section>
  </main>;
}

export function AnnouncementDetailPage({ channel }: { channel: Channel; id: string; noListings?: boolean }) {
  const root = basePath(channel);
  return <main className="container inner-page"><div className="empty"><h1>公告不可访问</h1><p>当前没有可访问的已发布公告。</p><a className="button button-secondary" href={root + '/disclosures'}>返回公告与披露</a></div></main>;
}
