import type { Offering } from './domain.ts';
import { locallyListedOnM, type LocalListingDecision } from './localListing.ts';

const object = (value: unknown): Record<string, unknown> | null => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
const requiredText = (row: Record<string, unknown>, key: string) => {
  const value = row[key];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`披露数据缺少 ${key}`);
  return value;
};
const optionalText = (value: unknown) => typeof value === 'string' && value.trim() ? value : null;
const cents = (value: unknown, label: string) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || !Number.isSafeInteger(Math.round(value * 100))) throw new Error(`${label}无效`);
  return Math.round(value * 100);
};
const category = (subtype: string) => subtype === '商业商铺' ? '商铺' : subtype === '工业园/仓储物流物业' ? '工业园/仓储物流' : subtype === '非上市企业普通股权' ? '非上市普通股权' : subtype === '单笔企业借款债权' ? '企业借款债权' : subtype;
const pair = (label: string, value: unknown): [string,string] | null => optionalText(value) ? [label, String(value)] : null;

/** The JSON is produced by Issuer's published snapshot exporter; no financial term is recreated here. */
export function loadPublishedDisclosures(raw: unknown, images: { residence: string; debt: string }, approvedMListingIds: readonly string[] = [], localListingDecisions?: readonly LocalListingDecision[]): Offering[] {
  if (!Array.isArray(raw)) throw new Error('披露数据根结构无效');
  const seen = new Set<string>();
  return raw.map((value, index) => {
    const dto = object(value), source = object(dto?.source), asset = object(dto?.asset), issuer = object(dto?.issuer), right = object(dto?.right), returned = object(dto?.return), offering = object(dto?.offering), channels = object(dto?.channels);
    if (!dto || dto.schemaVersion !== '1.1.0' || !source || !asset || !issuer || !right || !returned || !offering || !channels || dto.status !== 'Sandbox 已发布') throw new Error(`第 ${index + 1} 条披露 schema 或状态无效`);
    const slug = requiredText(issuer, 'slug');
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('发行企业渠道标识无效');
    const id = `${slug}--${requiredText(source, 'offeringId')}`;
    if (seen.has(id)) throw new Error(`披露数据重复 Offering ${id}`);
    seen.add(id);
    if (channels.v !== true || typeof channels.mListingApproved !== 'boolean') throw new Error('渠道披露权限无效');
    const type = requiredText(right, 'type');
    if (!['股权', '债权', '收益参与权'].includes(type)) throw new Error('权益类型无效');
    if (right.contractFixedAnnualRatePercent !== undefined && (type !== '债权' || typeof right.contractFixedAnnualRatePercent !== 'number' || !Number.isFinite(right.contractFixedAnnualRatePercent) || right.contractFixedAnnualRatePercent <= 0)) throw new Error('债权合同固定利率无效');
    const kind = requiredText(returned, 'kind');
    if (!['未提供', '合同固定年利率', '发行方预期年化收益率', '发行方预期年化回报率'].includes(kind)) throw new Error('回报类型无效');
    if (kind !== '未提供' && (typeof returned.minPercent !== 'number' || !Number.isFinite(returned.minPercent) || (returned.maxPercent !== undefined && (typeof returned.maxPercent !== 'number' || !Number.isFinite(returned.maxPercent) || returned.maxPercent < returned.minPercent)))) throw new Error('回报数值无效');
    if (kind === '合同固定年利率' && (returned.minPercent as number) <= 0) throw new Error('合同固定利率须大于 0');
    const methodology = object(returned.methodology);
    if (kind.startsWith('发行方预期') && (!methodology || typeof methodology.priceAtCalculation !== 'number' || methodology.priceAtCalculation !== offering.unitPriceU || !optionalText(methodology.calculatedAt) || !optionalText(methodology.period) || !optionalText(methodology.evidence) || !optionalText(methodology.risks))) throw new Error('回报测算依据或价格无效');
    const unitPrice = cents(offering.unitPriceU, '发行单价');
    const minimum = offering.minimumU === null ? null : cents(offering.minimumU, '最低认购金额');
    if (!Number.isSafeInteger(offering.totalUnits) || (offering.totalUnits as number) <= 0) throw new Error('发行份数无效');
    const equity = object(offering.equity);
    const directEquity = asset.subtype === '非上市企业普通股权';
    if (directEquity) {
      if (type !== '股权' || !equity || !['new_issue', 'existing_share_transfer'].includes(String(equity.transaction)) ||
        !Number.isSafeInteger(equity.sharesPerUnit) || Number(equity.sharesPerUnit) <= 0 ||
        !Number.isSafeInteger(equity.plannedShares) || Number(equity.plannedShares) !== Number(equity.sharesPerUnit) * Number(offering.totalUnits) ||
        !Number.isSafeInteger(equity.capitalBeforeShares) || Number(equity.capitalBeforeShares) <= 0 ||
        equity.capitalAfterFullShares !== Number(equity.capitalBeforeShares) + (equity.transaction === 'new_issue' ? Number(equity.plannedShares) : 0) ||
        equity.proceedsTo !== (equity.transaction === 'new_issue' ? '发行企业' : '出售股东') || !/^0x[a-fA-F0-9]{40}$/.test(String(equity.collectionWalletAddress || '')) || dto.spv !== null)
        throw new Error('直接普通股披露的股份、股本或资金归属无效');
    }
    if (!Array.isArray(asset.facts) || !Array.isArray(right.terms) || !Array.isArray(dto.documents) || !Array.isArray(dto.risks)) throw new Error('披露字段列表无效');
    if (asset.images !== undefined && (!Array.isArray(asset.images) || asset.subtype !== '住宅物业' && asset.images.length > 0)) throw new Error('房产图片列表无效');
    const assetImages = (asset.images || []).map((item: unknown) => {
      const row = object(item);
      if (!row || typeof row.src !== 'string' || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(row.src)) throw new Error('房产图片格式无效');
      return row.src;
    });
    const facts: [string,string][] = asset.facts.map((item: unknown) => { const row = object(item); if (!row) throw new Error('资产公开字段无效'); return [requiredText(row, 'label'), requiredText(row, 'value')]; });
    if (asset.subtype === '住宅物业') for (const [keys, label] of [[['netRentAmount', 'netRentCny'], '核实净租金'], [['netRentPeriod'], '净租金核算期间'], [['netRentCheckedAt'], '净租金核对日期']] as const)
      if (!asset.facts.some((item: unknown) => keys.some(key => object(item)?.key === key))) facts.push([label, '未提供']);
    const terms: [string,string][] = right.terms.map((item: unknown) => { const row = object(item); if (!row) throw new Error('权益条款无效'); const label = requiredText(row, 'label'); const value = requiredText(row, 'value'); return [label, label === '参与比例' && /^\d+(?:\.\d+)?$/.test(value) ? `${value}%` : value]; });
    const normalizedTerms = [pair('投资者法律权利', right.description), pair('每 Token 权益映射', right.tokenMapping), ...terms].filter((item): item is [string,string] => item !== null);
    if (directEquity && equity) normalizedTerms.push(['交易方式', equity.transaction === 'new_issue' ? '企业新股增发' : '单一股东老股转让'], ['每份对应股份', `${equity.sharesPerUnit} 股普通股`], ['本期计划股份', `${equity.plannedShares} 股`], ['资金经济归属方', String(equity.proceedsTo)]);
    if (type === '债权') normalizedTerms.push(...[pair('合同固定年利率', typeof right.contractFixedAnnualRatePercent === 'number' ? `${right.contractFixedAnnualRatePercent}%（非保证兑付）` : kind === '合同固定年利率' ? `${returned.minPercent}%（非保证兑付）` : null)].filter((item): item is [string,string] => item !== null));
    const documents = dto.documents.map((item: unknown) => { const row = object(item); if (!row || !Number.isSafeInteger(row.version) || (row.version as number) <= 0) throw new Error('公开文件版本无效'); if (row.visibility !== '公开' || row.status !== '可引用') throw new Error('文件未授权公开'); return { id: requiredText(row, 'id'), name: requiredText(row, 'name'), category: requiredText(row, 'category'), source: requiredText(row, 'source'), version: `v${row.version}`, status: '可引用', visibility: '公开' }; });
    if (!documents.some(d => d.source === 'Instrument' && d.category === '核心协议') || !documents.some(d => d.source === 'Offering' && d.category === '发行披露')) throw new Error('缺少公开权益或发行文件');
    const fixedRate = typeof right.contractFixedAnnualRatePercent === 'number' ? right.contractFixedAnnualRatePercent : null;
    const revenueSource = terms.find(([label]) => label === '收益来源')?.[1];
    const frequency = terms.find(([label]) => label === '分配周期')?.[1];
    const returnLine = kind === '未提供'
      ? type === '债权' && fixedRate !== null ? `合同固定年利率 ${fixedRate}% · 非保证兑付`
        : type === '收益参与权' && revenueSource && frequency ? `${revenueSource} · ${frequency}分配`
          : directEquity ? '股息依有效决议 · 不保证分红' : '未提供预期年化'
      : `${kind} ${returned.minPercent}${typeof returned.maxPercent === 'number' ? `–${returned.maxPercent}` : ''}% · ${kind === '合同固定年利率' ? '非保证兑付' : '非承诺'}`;
    const spv = object(dto.spv);
    if (spv && spv.roles !== undefined) {
      const allowedRoles = ['底层资产持有人', '权益发行主体', '偿付主体', '收益责任主体'];
      if (!Array.isArray(spv.roles) || !spv.roles.length || spv.roles.some(role => typeof role !== 'string' || !allowedRoles.includes(role)) || new Set(spv.roles).size !== spv.roles.length || spv.role !== spv.roles[0]) throw new Error('SPV 角色无效');
    }
    const issuerName = requiredText(issuer, 'legalName');
    const legalIssuer = requiredText(right, 'legalIssuer');
    const roles = spv ? Array.isArray(spv.roles) ? spv.roles as string[] : [requiredText(spv, 'role')] : [];
    const spvName = spv ? requiredText(spv, 'legalName') : null;
    if (spv) { requiredText(spv, 'assetRelationship'); requiredText(spv, 'issuerRelationship'); }
    const expectedIssuer = roles.includes('权益发行主体') ? spvName : issuerName;
    if (legalIssuer !== expectedIssuer) throw new Error('权益法律发行主体与发行企业或 SPV 角色不一致');
    if (roles.includes('收益责任主体') && type !== '收益参与权') throw new Error('SPV 收益责任主体与权益类型不一致');
    if (roles.includes('偿付主体') && type !== '债权') throw new Error('SPV 偿付主体与权益类型不一致');
    if ((roles.includes('收益责任主体') || roles.includes('偿付主体')) && requiredText(right, 'responsibleParty') !== spvName)
      throw new Error('权益责任主体与 SPV 法律角色不一致');
    const schedule = object(right.schedule);
    const approvedListing = localListingDecisions ? locallyListedOnM(id, localListingDecisions) : channels.mListingApproved === true && approvedMListingIds.includes(id);
    if (directEquity) for (const fact of facts) if (fact[0] === '当前已发行总股数') fact[0] = '披露基准日已发行总股数';
    return {
      id, issuerId: slug, issuerSlug: slug, issuerName: optionalText(issuer.legalName) || '发行企业待核实',
      title: requiredText(offering, 'name'), category: category(requiredText(asset, 'subtype')), place: optionalText(asset.location) || '地区待披露',
      right: type, status: '即将开放', priceCents: unitPrice, minimumCents: minimum, maxUnits: 0,
      supplyUnits: offering.totalUnits as number, listing: approvedListing ? 'active' : 'pending',
      image: assetImages[0] || (requiredText(asset, 'subtype') === '单笔企业借款债权' ? images.debt : images.residence),
      assetImages,
      yieldLine: returnLine, summary: optionalText(offering.summary) || '以获准公开的发行文件为准',
      features: [['资产类别', requiredText(asset, 'subtype')], ['所在地区', optionalText(asset.location) || '待披露'], ...facts],
      terms: normalizedTerms, documents,
      ...(schedule ? { investmentSchedule: {
        ...(optionalText(schedule.startDate) ? { startDate: String(schedule.startDate) } : {}),
        ...(optionalText(schedule.maturityDate) ? { maturityDate: String(schedule.maturityDate) } : {}),
        ...(optionalText(schedule.termArrangement) ? { termArrangement: String(schedule.termArrangement) } : {}),
        ...(optionalText(schedule.paymentFrequency) ? { paymentFrequency: String(schedule.paymentFrequency) } : {}),
        ...(optionalText(schedule.distributionFrequency) ? { distributionFrequency: String(schedule.distributionFrequency) } : {}),
        ...(optionalText(schedule.repayment) ? { repayment: String(schedule.repayment) } : {}),
        ...(optionalText(schedule.exitArrangement) ? { exitArrangement: String(schedule.exitArrangement) } : {}),
      } } : {}),
      listedAt: requiredText(source, 'publishedAt'), opensAt: requiredText(offering, 'subscriptionStart'), closesAt: requiredText(offering, 'subscriptionEnd'),
      assetVersion: `Asset v${source.assetVersion ?? '待核实'}`,
      instrumentVersion: `Instrument ${source.instrumentVersion ?? '待核实'}`, offeringVersion: '披露 v1.1',
      risk: dto.risks.filter((item): item is string => typeof item === 'string').join('；') || '以完整风险披露文件为准',
      ...(directEquity && equity ? { equity: { transaction: equity.transaction as 'new_issue' | 'existing_share_transfer', sharesPerUnit: Number(equity.sharesPerUnit), plannedShares: Number(equity.plannedShares), capitalBeforeShares: Number(equity.capitalBeforeShares), capitalAfterFullShares: Number(equity.capitalAfterFullShares), proceedsTo: equity.proceedsTo as '发行企业' | '出售股东', collectionWalletAddress: String(equity.collectionWalletAddress) } } : {}),
      spv: spv ? { legalName: requiredText(spv, 'legalName'), jurisdiction: requiredText(spv, 'jurisdiction'), role: requiredText(spv, 'role'), ...(Array.isArray(spv.roles) ? { roles: spv.roles as string[] } : {}), assetRelationship: requiredText(spv, 'assetRelationship'), issuerRelationship: requiredText(spv, 'issuerRelationship'), ...(optionalText(spv.registrationNumber) ? { registrationNumber: String(spv.registrationNumber) } : {}) } : null,
      legalParties: {
        ...(optionalText(asset.holder) ? { assetHolder: String(asset.holder) } : {}),
        ...(optionalText(right.legalIssuer) ? { rightIssuer: String(right.legalIssuer) } : {}),
        ...(optionalText(right.underlyingDebtor) ? { underlyingDebtor: String(right.underlyingDebtor) } : {}),
        ...(optionalText(right.responsibleParty) ? { responsibleParty: String(right.responsibleParty) } : {}),
      },
      returnMethodology: methodology ? { priceAtCalculation: methodology.priceAtCalculation as number, calculatedAt: requiredText(methodology, 'calculatedAt'), period: requiredText(methodology, 'period'), incomeBasis: requiredText(methodology, 'incomeBasis'), includesAppreciation: methodology.includesAppreciation === true, assumptions: requiredText(methodology, 'assumptions'), feesAndTaxes: requiredText(methodology, 'feesAndTaxes'), evidence: requiredText(methodology, 'evidence'), risks: requiredText(methodology, 'risks') } : undefined,
      sourcePublicationId: requiredText(source, 'publicationId'), sourceSchemaVersion: '1.1.0',
    } satisfies Offering;
  });
}
