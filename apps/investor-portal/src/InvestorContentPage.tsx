import React, { useEffect, useState } from 'react';
import { activeAccount } from './account.ts';
import { offerings } from './data.ts';
import { basePath, type Channel } from './domain.ts';
import { allowedContentOfferings, messageReadKey, messagesFor } from './investorContent.ts';
import { readEquityAnnouncements, visibleEquityAnnouncements } from './equityAnnouncements.ts';
import { FILE_UNAVAILABLE, loadAuthorizedFile } from './authorizedFile.ts';
import { readAllDistributions } from './postInvestment.ts';
import { readAllOrders } from './subscription.ts';
import { readAllTickets } from './tickets.ts';
import { demoHostEnabled } from './testHost';
import { DemoDocumentPreview } from './DemoDocumentPreview';

const date = (value:string) => value.slice(0,10);
const publicText = (value:string) => value.replace(/前端 Mock 演示内容|Mock 文本|Mock|Sandbox/gi, '').replaceAll('Offering', '项目').trim();
const publicDocumentName = (document:{ name?:string; category?:string; id?:string; status?:string; visibility?:string }) =>
  demoHostEnabled() ? `${document.category || document.name || '披露文件'}（演示摘要）` :
  document.id && document.status === '可引用' && document.visibility === '公开' ? '已发布文件（原件待核验）' : '文件资料（原件待核验）';
const publicFileSource = (value?:string) => ({ Asset: '资产资料', Instrument: '权益文件', Offering: '发行文件' })[value as 'Asset'|'Instrument'|'Offering'] || '来源待核实';
const offeringTitle = (id?:string) => id ? offerings.find(item => item.id === id)?.title || '项目信息待核实' : '账户通知';
const docUrl = (channel:Channel,offeringId:string,index:number) => basePath(channel)+'/disclosures/'+offeringId+'/'+index;
const messageUrl = (channel:Channel,id:string) => basePath(channel)+'/messages/'+encodeURIComponent(id);

export function MessagesPage({channel,noListings=false}:{channel:Channel;noListings?:boolean}) {
  const root=basePath(channel),account=activeAccount(channel),orders=readAllOrders();
  const visible=allowedContentOfferings(offerings,channel,account,orders,noListings);
  const notices=visibleEquityAnnouncements(readEquityAnnouncements(localStorage,window.location.hostname),offerings,channel,account,orders,noListings);
  const messages=messagesFor(channel,account,orders,readAllTickets(),readAllDistributions(),visible,Date.now(),notices);
  return <main className="container inner-page"><div className="page-head"><div><p className="eyebrow">MESSAGES</p><h1>消息与通知</h1><p>订单、工单、收益及项目资料更新按当前账户和渠道显示。</p></div></div>{!account?<div className="empty"><h2>请登录查看消息</h2><a className="button" href={root+'/account?from='+encodeURIComponent(root+'/messages')}>前往登录</a></div>:messages.length?<div className="record-list message-list">{messages.map(item=>{const read=localStorage.getItem(messageReadKey(channel,account,item.id))==='yes';return <article className="content-panel" key={item.id}><div><p className="eyebrow">{item.category} · {read?'已读':'未读'}</p><h2>{publicText(item.title)}</h2><p>{publicText(item.summary)}</p><small>{offeringTitle(item.offeringId)} · 更新于 {date(item.updatedAt)}</small></div><a className="text-link" href={messageUrl(channel,item.id)}>查看消息 →</a></article>})}</div>:<div className="empty"><h2>暂无消息</h2><p>当前账户尚无订单、工单或可见项目资料更新。</p></div>}<div className="notice"><span>!</span>已读标记只影响消息展示，不构成电子签署、法定送达或原业务状态变更。</div></main>;
}

export function MessageDetailPage({channel,id,noListings=false}:{channel:Channel;id:string;noListings?:boolean}) {
  const root=basePath(channel),account=activeAccount(channel),orders=readAllOrders();
  const visible=allowedContentOfferings(offerings,channel,account,orders,noListings);
  const notices=visibleEquityAnnouncements(readEquityAnnouncements(localStorage,window.location.hostname),offerings,channel,account,orders,noListings);
  const item=messagesFor(channel,account,orders,readAllTickets(),readAllDistributions(),visible,Date.now(),notices).find(message=>message.id===id);
  const [read,setRead]=useState(account?localStorage.getItem(messageReadKey(channel,account,id))==='yes':false);
  if(!account) return <main className="container inner-page"><div className="empty"><h1>请登录查看消息</h1><a className="button" href={root+'/account?from='+encodeURIComponent(messageUrl(channel,id))}>前往登录</a></div></main>;
  if(!item) return <main className="container inner-page"><div className="empty"><h1>消息不可访问</h1><p>该消息不存在，或当前账户无权查看。</p><a className="button button-secondary" href={root+'/messages'}>返回消息列表</a></div></main>;
  const mark=()=>{localStorage.setItem(messageReadKey(channel,account,id),'yes');setRead(true);};
  return <main className="container inner-page"><div className="breadcrumb"><a href={root+'/messages'}>消息</a><span>/</span><span>消息详情</span></div><section className="content-panel message-detail"><p className="eyebrow">{item.category} · {read?'已读':'未读'}</p><h1>{publicText(item.title)}</h1><p>{publicText(item.summary)}</p><div className="info-grid"><div><small>关联项目</small><strong>{offeringTitle(item.offeringId)}</strong></div><div><small>创建 / 更新</small><strong>{date(item.createdAt)} / {date(item.updatedAt)}</strong></div></div><div className="notice"><span>!</span>请进入关联业务页面核对当前状态；已读标记不改变订单、付款或登记结果。</div><div className="message-actions">{!read&&<button className="button button-secondary" onClick={mark}>标为已读</button>}<a className="button" href={item.link}>查看关联业务 →</a></div></section></main>;
}

export function DisclosuresPage({channel,noListings=false}:{channel:Channel;noListings?:boolean}) {
  const root=basePath(channel),account=activeAccount(channel);
  const visible=allowedContentOfferings(offerings,channel,account,readAllOrders(),noListings);
  const published=visible.filter(item=>!!item.sourcePublicationId);
  const notices=visibleEquityAnnouncements(readEquityAnnouncements(localStorage,window.location.hostname),offerings,channel,account,readAllOrders(),noListings);
  const files=published.flatMap(offering=>offering.documents.map((document,index)=>({offering,document,index})));
  return <main className="container inner-page"><div className="page-head"><div><p className="eyebrow">DISCLOSURES</p><h1>公告与披露文件</h1><p>仅展示有发布来源的授权资料；文件名称与版本不等于文件原件。</p></div></div><section className="content-panel"><h2>项目公告</h2>{notices.length?<div className="disclosure-list">{notices.map(notice=><div key={notice.id}><div><strong>{publicText(notice.title)}</strong><small>{notice.type} · {notice.audience==='registered'?'已登记股东':'公开'} · {date(notice.publishedAt)}</small></div><a className="text-link" href={root+'/disclosures/announcement/'+encodeURIComponent(notice.id)}>查看公告 →</a></div>)}</div>:<p>当前暂无可访问的已发布公告。</p>}</section><section className="content-panel"><h2>法律与风险文件</h2>{files.length?<div className="disclosure-list">{files.map(({offering,document,index})=><div key={offering.id+':'+index}><div><strong>{offering.title} · {publicDocumentName(document)}</strong><small>{publicText(document.version)} · {demoHostEnabled() ? '可查看演示摘要；正式原件未提供' : FILE_UNAVAILABLE}</small></div><a className="text-link" href={docUrl(channel,offering.id,index)}>{demoHostEnabled() ? '查看演示摘要 →' : '查看文件信息 →'}</a></div>)}</div>:<p>当前暂无可访问的已发布文件信息。正式文件原件尚未提供。</p>}</section><div className="notice"><span>!</span>文件须经原发布版本与访问权限核验后方可查看或下载；阅读不构成有效签署。</div><a className="text-link" href={root+'/opportunities'}>返回投资机会 →</a></main>;
}

export function DisclosureDocumentPage({channel,offeringId,index,noListings=false}:{channel:Channel;offeringId:string;index:number;noListings?:boolean}) {
  const root=basePath(channel),account=activeAccount(channel);
  const offering=allowedContentOfferings(offerings,channel,account,readAllOrders(),noListings).find(item=>item.id===offeringId);
  const document=offering?.documents[index];
  const [file,setFile]=useState<{url:string;name:string}|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>()=>{if(file) URL.revokeObjectURL(file.url);},[file]);
  if(!offering||!document) return <main className="container inner-page"><div className="empty"><h1>文件不可访问</h1><p>文件不存在，或当前渠道及账户无权查看。</p><a className="button button-secondary" href={root+'/disclosures'}>返回公告与披露</a></div></main>;
  const check=async()=>{setLoading(true);setError('');const result=await loadAuthorizedFile(offering,document,channel);setLoading(false);if('error' in result){setFile(null);setError(result.error);return;}setFile({url:URL.createObjectURL(result.blob),name:result.name});};
  return <main className="container inner-page"><div className="breadcrumb"><a href={root+'/disclosures'}>公告与披露</a><span>/</span><span>文件详情</span></div><section className="content-panel disclosure-detail"><p className="eyebrow">DISCLOSURE RECORD</p><h1>{file?.name || (demoHostEnabled() ? publicDocumentName(document) : '正式文件原件尚未提供')}</h1><p>{offering.title} · {publicText(document.version)}</p>{demoHostEnabled() && <DemoDocumentPreview document={document} offering={offering} />}<div className="info-grid"><div><small>文件来源</small><strong>{publicFileSource(document.source)}</strong></div><div><small>原件状态</small><strong>{file?'本次已核验可访问':FILE_UNAVAILABLE}</strong></div></div>{offering.sourcePublicationId&&document.id&&document.status==='可引用'&&document.visibility==='公开'&&<button className="button button-secondary" type="button" disabled={loading} onClick={check}>{loading?'正在核验文件':'核验文件访问'}</button>}{error&&<p className="form-error" role="alert">{error}，请稍后重试或联系项目方核对授权文件。</p>}{file&&<div className="message-actions"><a className="button button-secondary" href={file.url} target="_blank" rel="noopener noreferrer">查看文件</a><a className="button" href={file.url} download={file.name}>下载文件</a></div>}<div className="notice"><span>!</span>只有原发布版本的授权文件可供查看或下载；阅读和下载不构成有效签署。</div></section></main>;
}

export function AnnouncementDetailPage({channel,id,noListings=false}:{channel:Channel;id:string;noListings?:boolean}) {
  const root=basePath(channel),account=activeAccount(channel),visible=allowedContentOfferings(offerings,channel,account,readAllOrders(),noListings);
  const notice=visibleEquityAnnouncements(readEquityAnnouncements(localStorage,window.location.hostname),offerings,channel,account,readAllOrders(),noListings).find(item=>item.id===id);
  if(!notice) return <main className="container inner-page"><div className="empty"><h1>公告不可访问</h1><p>公告不存在，或当前渠道无权查看。</p><a className="button button-secondary" href={root+'/disclosures'}>返回公告与披露</a></div></main>;
  return <main className="container inner-page"><div className="breadcrumb"><a href={root+'/disclosures'}>公告与披露</a><span>/</span><span>公告详情</span></div><section className="content-panel disclosure-detail"><p className="eyebrow">{notice.type} · {notice.audience==='registered'?'已登记股东':'公开'}</p><h1>{publicText(notice.title)}</h1><p>版本 {notice.version} · 发布 {date(notice.publishedAt)}</p><p>{publicText(notice.body)}</p>{notice.meetingAt&&<div className="info-grid"><div><small>会议时间</small><strong>{notice.meetingAt} {notice.meetingTimezone}</strong></div><div><small>地点或外部方式</small><strong>{notice.meetingAccess}</strong></div><div><small>议案摘要</small><strong>{notice.agenda}</strong></div><div><small>外部投票及资格指引</small><strong>{notice.votingGuidance}</strong></div></div>}{notice.attachment&&<p>关联依据：{notice.attachment.name} · v{notice.attachment.version||1}（原件访问须另行核验）</p>}<div className="notice"><span>!</span>公告以已发布内容为准；已读不构成法定送达，投票在平台外按公告指引进行。</div></section></main>;
}
