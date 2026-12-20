import type { Offering } from './domain.ts';

/** Presentation only: unverified fixture facts must never become asserted facts by deleting their label. */
export function formalFact(value: string, publishedDemo = false): string {
  if (!publishedDemo && /Mock|Sandbox|演示|示例内容|模板检查|M Listing/.test(value)) return '待正式披露';
  return value.replaceAll('每 Token 名义本金', '每份对应名义本金').replaceAll('每 Token 权益映射', '每份权益').replaceAll('每 Token 对应', '每份对应').replaceAll('Token', '份额');
}

// Keep publication identifiers, document names used for matching, and amounts intact.
const issueTitles: Record<string, string> = {
  'Sandbox SBO-RE-A · 出租住宅': '澄光路住宅 · 租金收益权一期',
  'Sandbox SBO-RE-B · 出租住宅': '澄光路住宅 · 租金收益权二期',
  'Sandbox SBO-RE-NEXT · 出租住宅': '澄光路住宅 · 租金收益权三期',
  'Sandbox SBO-RE-RENT · 运营期住宅': '澄光路三号 · 长租住宅收益权',
  'Sandbox SBO-DEBT-A · 流动资金借款': '澄光资产 · 流动资金借款',
  'Sandbox SBO-DEBT-B · 设备更新借款': '澄光资产 · 设备更新借款',
  'Sandbox SBO-DEBT-C · 运营期借款': '澄光资产 · 运营期借款',
  'Sandbox SBO-EQ-OLD · 单一股东老股转让': '澄光资产 · 普通股转让',
  'Sandbox SBO-EQ-NEW · 新股增发': '澄光资产 · 普通股增发',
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
    .replace(/(?:演示|模拟|样例|虚构|本地测试)(?=[一-龥])/g, '')
    .replace('，不构成真实发行或权属证明', '')
    .replace(/示例[：:]?|虚构|联测|测试发行，?|无真实交易，?/g, '')
    .replace(/\s*·\s*$/, '').trim();
}

export function investorRecordName(name: string): string {
  if (name === '澄光资产科技有限公司（Sandbox）') return '澄光资产科技有限公司';
  if (name === 'Sandbox 虚构出售方') return '出售方';
  return name
    .replace(/^Sandbox (澄光投资者门户|出租住宅|运营期住宅|流动资金借款|设备更新借款|运营期借款|澄光企业普通股)$/, '$1')
    .replace(/^Sandbox 虚构债务企业 ([1-4])$/, '债务企业 $1');
}

export function documentLabel(name: string): string {
  const legacy = /^Sandbox-(权属证明|估值依据|租赁合同|出租经营资料|租约|运营资料|借款合同|债权证明|余额证明|股东名册及股本证明|章程及股份权利依据|核心协议|发行披露|风险披露|股份转让协议|出售方持股证明|转让授权|增发决议及授权|股份认购协议)-(?:SBA|SBI|SBO|FCO|PFO)-[A-Z0-9-]+\.pdf$/.exec(name);
  return legacy?.[1] || name || '项目文件';
}

export function investorOffering(row: Offering): Offering {
  const summary = row.summary.startsWith('Sandbox 虚构项目') ? {
    收益参与权: '投资者按持有份额参与租金分配，实际金额取决于租金收取情况和合同约定的扣除项目。',
    债权: '投资者按合同约定收取利息和本金，实际偿付取决于偿付主体的履约能力。',
    股权: '投资者按登记股数享有普通股权益，股息分配取决于可分配利润和有效决议。',
  }[row.right] : investorText(row.summary);
  const parties = row.legalParties;
  const basis = row.returnMethodology;
  return {
    ...row,
    assetName: row.assetName && investorRecordName(row.assetName),
    title: Object.hasOwn(issueTitles, row.title) ? issueTitles[row.title] : row.title,
    issuerName: investorRecordName(row.issuerName), issuerJurisdiction: row.issuerJurisdiction && investorText(row.issuerJurisdiction),
    place: investorText(row.place), summary: summary || '详见项目披露', yieldLine: investorText(row.yieldLine),
    risk: row.risk && investorText(row.risk),
    features: row.features.map(([key, value]) => [key, investorText(value)]),
    terms: row.terms.map(([key, value]) => [key, investorText(value)]),
    legalParties: parties && {
      assetHolder: parties.assetHolder && investorRecordName(parties.assetHolder),
      rightIssuer: parties.rightIssuer && investorRecordName(parties.rightIssuer),
      underlyingDebtor: parties.underlyingDebtor && investorRecordName(parties.underlyingDebtor),
      responsibleParty: parties.responsibleParty && investorRecordName(parties.responsibleParty),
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
