import type { AppState, Asset } from './data';
import { buildPublishedOfferingDisclosure } from './v11PublishedDisclosure';
import { issuerBusinessText, issuerRecordName, issuerDate, issuerImageSource } from './issuerPresentation';
import {effectiveOfferingEnd,effectiveOfferingStatus} from './offeringLifecycle';

// Only the inert, original Sandbox illustration format is accepted in this preview.
export function issuerPreviewImages(asset: Asset): string[] {
  return (asset.images || []).flatMap(image => {
    if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image.dataUrl)) return [image.dataUrl];
    if (!image.name.startsWith('Sandbox-') || !image.dataUrl.startsWith('data:image/svg+xml;charset=utf-8,')) return [];
    try {
      const svg = decodeURIComponent(image.dataUrl.split(',').slice(1).join(','));
      if (!svg.includes('Sandbox · ') || /<!|<\?|\bon\w+\s*=|href\s*=|url\s*\(|style\s*=/i.test(svg)) return [];
      if ([...svg.matchAll(/<\/?([\w:-]+)/g)].some(m => !['svg','rect','circle','path','text'].includes(m[1]))) return [];
      return [image.dataUrl];
    } catch { return []; }
  });
}

export function IssuerPortalDetail({ state, id, back }: {state: AppState; id: string; back: () => void}) {
  const publication = state.publications.find(p => p.offeringId === id && p.confirmedOffering.issuer?.slug === state.portal.slug);
  if (!publication) return <section className="portal-offerings"><button onClick={back}>返回门户预览</button><p>本企业没有该项目的公开发行快照。</p></section>;
  let dto;
  try { dto = buildPublishedOfferingDisclosure(publication); }
  catch (error) { return <section className="portal-offerings"><button onClick={back}>返回门户预览</button><p>公开披露待核实：{error instanceof Error ? error.message : '快照缺失'}</p></section>; }
  const money = (value: number) => `${value.toLocaleString()} USDT`;
  const current = state.offerings.find(o=>o.id===id);
  return <section className="portal-offerings portal-project-detail">
    <button className="btn secondary" onClick={back}>返回门户预览</button>
    <h1>{issuerRecordName(dto.offering.name)}</h1><p>{dto.source.offeringId} · {dto.offering.round} · 只读公开快照预览</p>
    <p>当前发行状态：{current ? effectiveOfferingStatus(current) : '待核实'}；当前有效认购截止：{current ? effectiveOfferingEnd(current) : '待核实'}（UTC+8）。下方确认期间保留原始发行方案。</p>
    <div className="portal-photo-grid">{issuerPreviewImages(publication.confirmedOffering.asset).map((src,i) => <img key={i} src={issuerImageSource(src)} alt={`${issuerRecordName(dto.asset.name)} 图片 ${i+1}（示意图）`} />)}</div>
    <h2>发行企业与资产</h2><p>{issuerRecordName(dto.issuer.legalName)} · {issuerBusinessText(dto.issuer.jurisdiction)}</p><h3>{issuerRecordName(dto.asset.name)}</h3><p>{dto.asset.subtype} · {issuerBusinessText(dto.asset.location)}</p>
    <dl className="detail-grid">{dto.asset.facts.map(f => <div key={f.key}><dt>{f.label}</dt><dd>{issuerBusinessText(String(f.value))}</dd></div>)}</dl>
    <h2>认购条款与权益</h2><p>{issuerBusinessText(dto.offering.summary)}</p>
    <dl className="detail-grid">{[['权益类型',dto.right.type],['每 Token 价格',money(dto.offering.unitPriceU)],['最低认购',money(dto.offering.minimumU || 0)],['发行份数',`${dto.offering.totalUnits} Token`],['发行总额',money(dto.offering.totalIssueAmountU)],['确认的认购期间',`${dto.offering.subscriptionStart} 至 ${dto.offering.subscriptionEnd}（UTC+8）`],['权益映射',dto.right.tokenMapping || '未记录'],...dto.right.terms.map(t => [t.label,t.value])].map(([label,value],i) => <div key={i}><dt>{label}</dt><dd>{issuerBusinessText(String(value))}</dd></div>)}</dl>
    {dto.offering.equity && <p>{dto.offering.equity.transaction === 'new_issue' ? '新股增发' : '老股转让'} · {dto.offering.equity.sharesPerUnit} 股 / Token · 收款至 本期发行 固定企业钱包。企业自行处理老股线下对价。</p>}
    <p>{dto.return.warning}</p><h2>风险说明</h2>{dto.risks.map((r,i) => <p key={i}>{issuerBusinessText(r)}</p>)}
    <h2>授权公开披露</h2>{dto.documents.map(d => <p key={`${d.source}-${d.id}`}>{issuerRecordName(d.name)} · 版本 {d.version} · {d.category}</p>)}
    <p>固定版本：资产 v{dto.source.assetVersion} / 权益 {dto.source.instrumentVersion}；确认于 {issuerDate(dto.source.confirmedAt)}；发布于 {issuerDate(dto.source.publishedAt)}。</p>
    <p>预览不提供真实认购、KYC 或支付。投资可能损失本金。</p>
  </section>;
}
