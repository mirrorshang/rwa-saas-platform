import React from 'react';
import { priceU, type Offering } from './domain.ts';

export function DemoDocumentPreview({ document, offering }: { document: { name: string; version: string; category?: string }; offering: Offering }) {
  const risk = /风险|披露/.test(document.name);
  return <div className="demo-document-preview">
    <strong>{document.category || document.name} · {document.version.replace(/^Mock\s*/i, '')}</strong>
    <p>演示文件摘要，供本地原型核对；正式权利义务以发行方有效文件为准。</p>
    <dl><dt>发行企业</dt><dd>{offering.issuerName}</dd><dt>项目</dt><dd>{offering.title}</dd>
      <dt>{risk ? '主要风险' : '投资者权益'}</dt><dd>{risk ? '底层资产收入、偿付及流动性可能不及预期，投资可能发生损失。' : offering.right}</dd>
      <dt>每份价格</dt><dd>{priceU(offering.priceCents)}</dd></dl>
  </div>;
}
