import { documentLabel } from './formalCopy';
import React from 'react';
import { type Offering } from './domain.ts';
import { mockDocumentText } from './legalDocs.ts';

export function DemoDocumentPreview({ document, offering }: { document: { name: string; version: string; category?: string }; offering: Offering }) {
  const label = document.category || document.name;
  const kind = /风险/.test(label) ? '风险披露' : /条款|权益|核心协议|收益参与权协议|债权协议|股权协议/.test(label) ? '权益条款'
    : /认购|发行披露/.test(label) ? '认购协议' : null;
  return <div className="demo-document-preview">
    <strong>{documentLabel(label)} · {document.version.replace(/^Mock\s*/i, '')}</strong>
    <p>文件摘要 · 具体条款以完整文件为准。</p>
    {kind ? mockDocumentText(offering, kind).slice(1).map((line, index) =>
      <p key={index}>{line.replaceAll('每 Token 权益映射', '每份权益').replaceAll('每 Token 对应', '每份对应').replaceAll('Token', '份额凭证')}</p>) : <p>{offering.title} · 仅提供文件类别和版本，具体内容请核对获授权的原件。</p>}
    {kind === '认购协议' && <p>请核对份数和应付金额，按订单有效期完成付款。付款后仍需核对配售、登记和交付结果。</p>}
  </div>;
}
