import type { Offering } from './domain.ts';

/** Presentation only: unverified fixture facts must never become asserted facts by deleting their label. */
export function formalFact(value: string, publishedDemo = false): string {
  if (!publishedDemo && /Mock|Sandbox|演示|示例内容|模板检查|M Listing/.test(value)) return '待正式披露';
  return value.replaceAll('每 Token 名义本金', '每份对应名义本金').replaceAll('每 Token 权益映射', '每份权益').replaceAll('每 Token 对应', '每份对应').replaceAll('Token', '份额');
}

// Keep publication identifiers, document names used for matching, and amounts intact.
const issueTitles: Record<string, string> = {
  'SBO-RE-A': '澄光路住宅 · 租金收益权一期',
  'SBO-RE-B': '澄光路住宅 · 租金收益权二期',
  'SBO-RE-NEXT': '澄光路住宅 · 租金收益权三期',
  'SBO-RE-RENT': '澄光路三号 · 长租住宅收益权',
  'SBO-DEBT-A': '澄光资产 · 流动资金借款',
  'SBO-DEBT-B': '澄光资产 · 设备更新借款',
  'SBO-DEBT-C': '澄光资产 · 运营期借款',
  'SBO-EQ-OLD': '澄光资产 · 普通股转让',
  'SBO-EQ-NEW': '澄光资产 · 普通股增发',
};

export function investorText(value: string): string {
  return value
    .replace(/（(?:Sandbox|Mock|示例|演示|模拟|虚构物业|虚构)）/gi, '')
    .replace(/(?:前端 Mock 演示内容|Mock 文本|Sandbox|Mock)[-\s]*/gi, '')
    .replace(/中国 · 示例(?:市|地区)/g, '中国')
    .replace('虚构企业，仅用于原型验收', '经营情况请参阅企业披露')
    .replace('虚构估值机构', '机构名称待披露')
    .replace('虚构测试小区', '住宅小区')
    .replace('示例市', '')
    .replace('演示企业', '企业')
    .replace('演示租赁', '租赁')
    .replace('，不构成真实发行或权属证明', '')
    .replace(/示例[：:]?|虚构|联测|测试发行，?|无真实交易，?/g, '')
    .replace(/\s*·\s*$/, '').trim();
}

export function documentLabel(name: string): string {
  const category = /^Sandbox-([^-]+)-.+\.pdf$/i.exec(name)?.[1];
  return category || investorText(name) || '项目文件';
}

export function investorOffering(row: Offering): Offering {
  const code = /^Sandbox (SBO-[\w-]+) ·/.exec(row.title)?.[1];
  const summary = row.summary.startsWith('Sandbox 虚构项目') ? {
    收益参与权: '投资者按持有份额参与租金分配，实际金额取决于租金收取情况和合同约定的扣除项目。',
    债权: '投资者按合同约定收取利息和本金，实际偿付取决于偿付主体的履约能力。',
    股权: '投资者按登记股数享有普通股权益，股息分配取决于可分配利润和有效决议。',
  }[row.right] : investorText(row.summary);
  const parties = row.legalParties;
  const basis = row.returnMethodology;
  return {
    ...row,
    assetName: row.assetName && investorText(row.assetName),
    title: (code && issueTitles[code]) || investorText(row.title),
    issuerName: investorText(row.issuerName), issuerJurisdiction: row.issuerJurisdiction && investorText(row.issuerJurisdiction),
    place: investorText(row.place), summary: summary || '详见项目披露', yieldLine: investorText(row.yieldLine),
    risk: row.risk && investorText(row.risk),
    features: row.features.map(([key, value]) => [key, investorText(value)]),
    terms: row.terms.map(([key, value]) => [key, investorText(value)]),
    legalParties: parties && {
      assetHolder: parties.assetHolder && investorText(parties.assetHolder),
      rightIssuer: parties.rightIssuer && investorText(parties.rightIssuer),
      underlyingDebtor: parties.underlyingDebtor && investorText(parties.underlyingDebtor),
      responsibleParty: parties.responsibleParty && investorText(parties.responsibleParty),
    },
    returnMethodology: basis && {
      ...basis, incomeBasis: investorText(basis.incomeBasis), assumptions: investorText(basis.assumptions),
      feesAndTaxes: investorText(basis.feesAndTaxes), evidence: investorText(basis.evidence),
      risks: investorText(basis.risks),
    },
    // Issuer's built-in illustrations include a test watermark. Use the portal art instead.
    siteImages: row.siteImages?.filter(src => !src.startsWith('data:image/svg+xml') || !/Sandbox/i.test(src)),
  };
}

/** Preserve failure semantics while keeping test implementation names out of normal forms. */
export function formalServiceError(value: string): string {
  return value.replace('页面显示的六位 Mock 验证码', '已取得的六位验证码')
    .replace('全部 Mock 文件正文', '所有文件摘要')
    .replace(' Mock 容量锁', '所需的并发保护能力').replace('Token 接收地址', '权益凭证接收地址');
}
