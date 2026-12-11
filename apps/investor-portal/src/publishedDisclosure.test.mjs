import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPublishedDisclosures } from './publishedDisclosure.ts';
import { visibleOfferings, actionState, investmentFacts, investmentPeriod } from './domain.ts';
import { samplePublishedRightsText } from './legalDocs.ts';
import { locallyListedOnM } from './localListing.ts';

const dto = () => ({
  schemaVersion: '1.1.0', status: 'Sandbox 已发布',
  source: { publicationId: 'PUB-1', offeringId: 'OFF-1', assetVersion: 2, instrumentVersion: 'v2', publishedAt: '2026-11-28T10:00:00Z' },
  asset: { name: '住宅', subtype: '住宅物业', location: '北京', facts: [{ key: 'address', label: '物业位置', value: '公开地点' }] },
  issuer: { legalName: '测试发行人', jurisdiction: '中国', slug: 'test-issuer' },
  right: { type: '收益参与权', description: '合法收益参与', legalIssuer: '测试发行人', responsibleParty: '测试发行人', tokenMapping: '1 Token = 1 单位', terms: [{ label: '收益来源', value: '核实净收入' }, { label: '分配周期', value: '每月' }, { label: '参与比例', value: '50' }] },
  spv: null, return: { kind: '未提供', warning: '未提供预期年化回报' },
  offering: { name: '住宅首期', round: '第 1 期', unitPriceU: 100, minimumU: 1000, totalUnits: 500, subscriptionStart: '2026-12-01', subscriptionEnd: '2027-02-28', summary: '资料示例' },
  documents: [{ id: 'FI', name: '权益文件', category: '核心协议', source: 'Instrument', version: 1, status: '可引用', visibility: '公开' }, { id: 'FO', name: '风险文件', category: '发行披露', source: 'Offering', version: 1, status: '可引用', visibility: '公开' }],
  risks: ['空置风险'], channels: { v: true, mListingApproved: false },
});
const images = { residence: 'residence.svg', debt: 'debt.svg' };

test('住宅确认图片的首图用于 V/M 封面，详情保留顺序，非法来源拒绝', () => {
  const item = dto();
  const front = 'data:image/png;base64,YQ==', room = 'data:image/webp;base64,Yg==';
  item.channels.mListingApproved = true;
  item.asset.images = [{ src: front }, { src: room }];
  const [offering] = loadPublishedDisclosures([item], images, ['test-issuer--OFF-1']);
  assert.equal(offering.image, front);
  assert.deepEqual(offering.assetImages, [front, room]);
  assert.equal(visibleOfferings([offering], { kind: 'v', issuerSlug: 'test-issuer' }).length, 1);
  assert.equal(visibleOfferings([offering], { kind: 'm' }).length, 1);
  assert.throws(() => loadPublishedDisclosures([{ ...item, asset: { ...item.asset, images: [{ src: 'javascript:alert(1)' }] } }], images), /房产图片格式/);
  assert.throws(() => loadPublishedDisclosures([{ ...item, asset: { ...item.asset, subtype: '写字楼' } }], images), /房产图片列表/);
});

test('direct equity disclosure preserves shares and transaction while hiding seller identity', () => {
  const item = dto();
  item.asset.subtype = '非上市企业普通股权';
  item.right = { ...item.right, type: '股权', tokenMapping: '每 Token 对应 2 股普通股', terms: [{ label: '股息安排', value: '依有效决议' }] };
  item.offering.equity = { transaction: 'existing_share_transfer', sharesPerUnit: 2, plannedShares: 1000, capitalBeforeShares: 1000000, capitalAfterFullShares: 1000000, proceedsTo: '出售股东', collectionWalletAddress: '0x1111111111111111111111111111111111111111' };
  item.offering.totalUnits = 500;
  item.asset.facts.push({ key: 'issuedShares', label: '当前已发行总股数', value: '1000000' });
  const [row] = loadPublishedDisclosures([item], images);
  assert.deepEqual(row.features.find(([label]) => label === '披露基准日已发行总股数'), ['披露基准日已发行总股数', '1000000']);
  assert.equal(row.equity.plannedShares, 1000);
  assert.equal(row.equity.collectionWalletAddress, '0x1111111111111111111111111111111111111111');
  assert.equal(row.yieldLine, '股息依有效决议 · 不保证分红');
  assert.deepEqual(row.terms.find(([label]) => label === '资金经济归属方'), ['资金经济归属方', '出售股东']);
  assert.throws(() => loadPublishedDisclosures([{ ...item, offering: { ...item.offering, equity: { ...item.offering.equity, plannedShares: 999 } } }], images), /股份、股本/);
  assert.throws(() => loadPublishedDisclosures([{ ...item, offering: { ...item.offering, equity: { ...item.offering.equity, collectionWalletAddress: 'invalid' } } }], images), /股份、股本/);
  assert.throws(() => loadPublishedDisclosures([{ ...item, offering: { ...item.offering, equity: undefined } }], images), /股份、股本/);
});

test('债权合同利率与发行方预期回报分列，缺失最低认购额不推断', () => {
  const item = dto();
  item.right = { ...item.right, type: '债权', contractFixedAnnualRatePercent: 12 };
  item.offering.minimumU = null;
  const [row] = loadPublishedDisclosures([item], images);
  assert.deepEqual(row.terms.find(([key]) => key === '合同固定年利率'), ['合同固定年利率', '12%（非保证兑付）']);
  assert.equal(row.yieldLine, '合同固定年利率 12% · 非保证兑付');
  assert.equal(row.minimumCents, null);
  assert.deepEqual(row.features.filter(([key]) => key.includes('净租金')).map(([, value]) => value), ['未提供', '未提供', '未提供']);
  assert.throws(() => loadPublishedDisclosures([{ ...item, right: { ...item.right, contractFixedAnnualRatePercent: 0 } }], images), /合同固定利率/);
});

test('V 读取 Issuer 版本数据，M 未获独立上架不显示且认购保持关闭', () => {
  const [offering] = loadPublishedDisclosures([dto()], images);
  assert.equal(offering.sourcePublicationId, 'PUB-1');
  assert.equal(offering.priceCents, 10000);
  assert.deepEqual(offering.features.find(([k]) => k === '物业位置'), ['物业位置', '公开地点']);
  assert.equal(visibleOfferings([offering], { kind: 'v', issuerSlug: 'test-issuer' }).length, 1);
  assert.equal(visibleOfferings([offering], { kind: 'm' }).length, 0);
  assert.equal(actionState(offering.status).enabled, false);
});

test('原币种披露及 SPV 多角色在 V/M 保真，缺失净租金仍显示未提供', () => {
  const item = dto();
  item.asset.facts.push({ key: 'netRentAmount', label: '核实净租金', value: 'AED 8500' });
  item.spv = { legalName: '测试 SPV', jurisdiction: '阿联酋', role: '底层资产持有人', roles: ['底层资产持有人', '权益发行主体'], assetRelationship: '持有资产', issuerRelationship: '发行权益' };
  item.right.legalIssuer = '测试 SPV';
  const [row] = loadPublishedDisclosures([item], images);
  assert.deepEqual(row.features.find(([key]) => key === '核实净租金'), ['核实净租金', 'AED 8500']);
  assert.deepEqual(row.spv.roles, ['底层资产持有人', '权益发行主体']);
  assert.throws(() => loadPublishedDisclosures([{ ...item, spv: { ...item.spv, roles: ['底层资产持有人', '底层资产持有人'] } }], images), /SPV 角色/);
  const missing = dto();
  assert.deepEqual(loadPublishedDisclosures([missing], images)[0].features.find(([key]) => key === '核实净租金'), ['核实净租金', '未提供']);
});

test('法律主体必须与无 SPV 发行企业或双角色 SPV 一致', () => {
  const plain = dto();
  assert.equal(loadPublishedDisclosures([plain], images)[0].legalParties.rightIssuer, '测试发行人');
  assert.throws(() => loadPublishedDisclosures([{ ...plain, right: { ...plain.right, legalIssuer: '未知主体' } }], images), /法律发行主体/);
  assert.throws(() => loadPublishedDisclosures([{ ...plain, right: { ...plain.right, legalIssuer: '' } }], images), /legalIssuer/);
  const dual = dto();
  dual.spv = { legalName: '测试 SPV', jurisdiction: '中国', role: '权益发行主体', roles: ['权益发行主体', '收益责任主体'], assetRelationship: '资产授权', issuerRelationship: '企业控制的主体' };
  dual.right.legalIssuer = '测试 SPV';
  dual.right.responsibleParty = '测试 SPV';
  assert.deepEqual(loadPublishedDisclosures([dual], images)[0].spv.roles, dual.spv.roles);
  assert.throws(() => loadPublishedDisclosures([{ ...dual, right: { ...dual.right, legalIssuer: '未知主体' } }], images), /法律发行主体/);
  assert.throws(() => loadPublishedDisclosures([{ ...dual, right: { ...dual.right, responsibleParty: '未知主体' } }], images), /责任主体/);
  assert.throws(() => loadPublishedDisclosures([{ ...dual, spv: { ...dual.spv, issuerRelationship: '' } }], images), /issuerRelationship/);
});

test('未知 schema、重复 ID、损坏价格及文件版本一律拒绝', () => {
  assert.throws(() => loadPublishedDisclosures([{ ...dto(), schemaVersion: '2.0' }], images), /schema/);
  assert.throws(() => loadPublishedDisclosures([dto(), dto()], images), /重复/);
  assert.throws(() => loadPublishedDisclosures([{ ...dto(), offering: { ...dto().offering, unitPriceU: -1 } }], images), /单价/);
  assert.throws(() => loadPublishedDisclosures([{ ...dto(), documents: [{ ...dto().documents[0], version: 0 }] }], images), /文件版本/);
});

test('M 的单独许可仍不能把 Sandbox 项目变成可认购', () => {
  const item = dto(); item.channels.mListingApproved = true;
  const [offering] = loadPublishedDisclosures([item], images, ['test-issuer--OFF-1']);
  assert.equal(visibleOfferings([offering], { kind: 'm' }).length, 1);
  assert.equal(offering.status, '即将开放');
  assert.equal(actionState(offering.status).enabled, false);
});

test('本地 Listing 各状态只在已批准且上架成功时放行 M，V 保持独立', () => {
  const item = dto(); item.channels.mListingApproved = true;
  const id = 'test-issuer--OFF-1';
  for (const [review, publication, visible] of [
    ['待审核', '未上架', false], ['未批准', '未上架', false],
    ['已批准', '上架失败', false], ['已批准', '已暂停', false],
    ['已批准', '已下架', false], ['已批准', '已上架', true],
  ]) {
    const decision = { offeringId: id, channel: 'M', review, publication };
    const [row] = loadPublishedDisclosures([item], images, [], [decision]);
    assert.equal(visibleOfferings([row], { kind: 'm' }).length === 1, visible, `${review}/${publication}`);
    assert.equal(visibleOfferings([row], { kind: 'v', issuerSlug: 'test-issuer' }).length, 1);
    assert.equal(actionState(row.status).enabled, false);
  }
  assert.equal(locallyListedOnM(id, [{ offeringId: id, channel: 'M', review: '已批准', publication: '已上架' }, { offeringId: id, channel: 'M', review: '已批准', publication: '已上架' }]), false);
  item.channels.mListingApproved = false;
  assert.equal(loadPublishedDisclosures([item], images, [], [{ offeringId: id, channel: 'M', review: '已批准', publication: '已上架' }])[0].listing, 'active');
});

test('同一 Offering 编号在不同发行企业隔离，M 许可不能跨企业复用', () => {
  const first = dto(); first.channels.mListingApproved = true;
  const second = dto(); second.issuer = { ...second.issuer, slug: 'other-issuer', legalName: '另一发行企业' }; second.right.legalIssuer = '另一发行企业'; second.channels.mListingApproved = true;
  const rows = loadPublishedDisclosures([first, second], images, ['test-issuer--OFF-1']);
  assert.deepEqual(rows.map(row => row.id), ['test-issuer--OFF-1', 'other-issuer--OFF-1']);
  assert.equal(visibleOfferings(rows, { kind: 'm' }).length, 1);
  assert.equal(visibleOfferings(rows, { kind: 'm' })[0].issuerSlug, 'test-issuer');
});

test('有依据的正、零、负预期年化与未提供严格区分', () => {
  const base = dto();
  const methodology = { priceAtCalculation: 100, calculatedAt: '2026-11-28', period: '12 个月', incomeBasis: '净收益', includesAppreciation: false, assumptions: '租金测算', feesAndTaxes: '按文件', evidence: '测算文件 v1', risks: '可能亏损' };
  for (const value of [8, 0, -4]) {
    const item = { ...base, return: { kind: '发行方预期年化收益率', minPercent: value, maxPercent: value + 2, methodology, warning: '非承诺收益' } };
    const [row] = loadPublishedDisclosures([item], images);
    assert.match(row.yieldLine, new RegExp(String(value)));
  }
  assert.equal(loadPublishedDisclosures([base], images)[0].yieldLine, '核实净收入 · 每月分配');
  for (const value of [NaN, Infinity, -Infinity]) assert.throws(() => loadPublishedDisclosures([{ ...base, return: { kind: '发行方预期年化收益率', minPercent: value, methodology } }], images), /回报数值/);
  assert.throws(() => loadPublishedDisclosures([{ ...base, return: { kind: '发行方预期年化收益率', minPercent: 2, maxPercent: -1, methodology } }], images), /回报数值/);
  assert.throws(() => loadPublishedDisclosures([{ ...base, return: { kind: '合同固定年利率', minPercent: 0 } }], images), /合同固定利率/);
});

test('结构化期限和周期优先于旧中文标签，旧数据继续兼容', () => {
  const item = dto();
  item.right.schedule = { startDate: '2026-12-01', maturityDate: '2027-12-01', termArrangement: null, paymentFrequency: null, distributionFrequency: '每月', repayment: null, exitArrangement: '到期终止' };
  const [row] = loadPublishedDisclosures([item], images);
  assert.equal(investmentPeriod(row), '2026-12-01 至 2027-12-01 · 每月');
  assert.deepEqual(investmentFacts(row).find(([key]) => key === '分配周期'), ['分配周期', '每月']);
  const old = dto(); old.right.terms = [{ label: '收益来源', value: '已核实收入' }, { label: '分配周期', value: '每季' }, { label: '参与比例', value: '50' }];
  assert.equal(investmentPeriod(loadPublishedDisclosures([old], images)[0]), '每季');
  const debt = dto(); debt.right = { ...debt.right, type: '债权', terms: [{ label: '合同固定年利率', value: '12%' }, { label: '付息周期', value: '每月付息' }, { label: '本金偿还', value: '到期一次还本金' }], schedule: { startDate: '2026-12-01', maturityDate: '2028-12-01', paymentFrequency: '每月付息', repayment: '到期一次还本金' } };
  debt.return = { kind: '合同固定年利率', minPercent: 12 };
  const [debtRow] = loadPublishedDisclosures([debt], images);
  assert.equal(investmentPeriod(debtRow), '2026-12-01 至 2028-12-01 · 每月付息');
  assert.deepEqual(investmentFacts(debtRow).find(([key]) => key === '付息频率'), ['付息频率', '每月付息']);
});

test('权益说明预览仅使用已公开版本字段并明确无签署效力', () => {
  const item = dto();
  item.right.schedule = { startDate: '2026-12-01', maturityDate: '2027-12-01', distributionFrequency: '每月' };
  const [row] = loadPublishedDisclosures([item], images);
  const text = samplePublishedRightsText(row, row.documents[0].version).join('\n');
  assert.match(text, /权益说明预览（非正式法律文件/);
  assert.match(text, /住宅首期/);
  assert.match(text, /每月/);
  assert.match(text, /v1/);
  assert.match(text, /不构成签署|不可用于签署/);
  assert.match(text, /不包含法律文件原件、签名或授权下载凭证/);
  assert.ok(!text.includes('PUB-1'));
});
