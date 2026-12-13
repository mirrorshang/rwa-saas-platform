import test from "node:test";
import { referenceFacts } from "../test-fixtures/residential-reference.mjs";
import assert from "node:assert/strict";
import { v11DisclosureIssues } from "./v11Disclosure.ts";
import { buildPublishedOfferingDisclosure, publicAssetFacts, publicAssetImages } from "./v11PublishedDisclosure.ts";
import { emptyState } from "./data.ts";
import { ensureProjects, confirmIssuerOffering } from "./issuerModule01.ts";

test("住宅图片只从确认快照按顺序披露", () => {
  const front = "data:image/png;base64,YQ==", room = "data:image/jpeg;base64,Yg==";
  const asset = { subtype: "住宅物业", images: [{ id: "A", name: "front.png", dataUrl: front }, { id: "B", name: "room.jpg", dataUrl: room }] };
  const snapshot = structuredClone(asset);
  asset.images.reverse();
  assert.deepEqual(publicAssetImages(snapshot), [{ src: front }, { src: room }]);
  assert.deepEqual(publicAssetImages({ ...snapshot, subtype: "单笔企业借款债权" }), []);
  assert.deepEqual(publicAssetImages({ ...snapshot, images: [{ id: "bad", name: "bad", dataUrl: "javascript:alert(1)" }] }), []);
});

const file = (id, source, visibility = "公开") => ({ id, name: `${source}.pdf`, category: source, status: "可引用", version: 1, visibility });
const asset = { id: "AST", name: "住宅", category: "房地产", subtype: "住宅物业", version: 2, status: "Ready", location: "北京", details: { address: "公开地址", monthlyRentCny: 8000, owner: "内部权利人" }, publicFields: ["address"], files: [file("FA", "权属证明", "内部")] };
const instrument = { id: "INS", type: "收益参与权", status: "Ready", version: "v2", totalRights: 100, tokenCap: 100, termsSchemaVersion: 2, mappingSchemaVersion: 2, legalUnitsPerToken: 1, mappingBasisFileId: "FI", mappingBasisFileVersion: 1, mappingConfirmedAt: "2026-11-28T08:00:00Z", files: [file("FI", "核心协议")], terms: { responsibleParty: "发行企业", rightsDescription: "合法参与收益", startDate: "2026-12-01", maturityDate: "2027-12-01", tokenLegalMapping: "每 Token 对应 1 份收益参与权益单位", revenueSource: "核实收入", distributableBasis: "净收益", participationRate: "50", frequency: "每月", expiryArrangement: "到期终止" }, spvMode: "不涉及" };
const offering = { id: "OFF", disclosureSchemaVersion: 2, price: 100, minimum: 100, tokens: 100, riskDisclosure: "经营波动风险", returnDisclosure: { kind: "未提供" }, disclosureFiles: [file("FO", "发行披露")] };

test("无预期回报可披露；未公开或未版本化文件阻断确认", () => {
  assert.deepEqual(v11DisclosureIssues(offering, instrument), []);
  assert.ok(v11DisclosureIssues({ ...offering, disclosureFiles: [file("FO", "发行披露", "内部")] }, instrument).some(x => x.includes("公开")));
  assert.ok(v11DisclosureIssues({ ...offering, disclosureFiles: [{ ...file("FO", "发行披露"), version: undefined }] }, instrument).some(x => x.includes("公开")));
});

test("预期回报数值、依据及改价失效均阻断确认", () => {
  const expected = { kind: "发行方预期年化收益率", minPercent: 8, priceAtCalculation: 100, calculatedAt: "2026-11-28", period: "12 个月", incomeBasis: "净收益", includesAppreciation: false, assumptions: "租约持续", feesAndTaxes: "扣税费", evidence: "估值文件 v1", risks: "空置风险" };
  assert.deepEqual(v11DisclosureIssues({ ...offering, returnDisclosure: expected }, instrument), []);
  assert.ok(v11DisclosureIssues({ ...offering, price: 120, returnDisclosure: expected }, instrument).some(x => x.includes("价格变化")));
  assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...expected, maxPercent: 7 } }, instrument).some(x => x.includes("区间无效")));
  assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...expected, evidence: "" } }, instrument).some(x => x.includes("依据缺失")));
});

test("预期年化允许有依据的零和负值，缺值与无效区间仍拒绝", () => {
  const basis = { kind: "发行方预期年化收益率", minPercent: 0, maxPercent: 0, priceAtCalculation: 100, calculatedAt: "2026-11-28", period: "12 个月", incomeBasis: "净收益", includesAppreciation: false, assumptions: "租金及费用已核对", feesAndTaxes: "按文件", evidence: "测算文件 v1", risks: "可能亏损" };
  assert.deepEqual(v11DisclosureIssues({ ...offering, returnDisclosure: basis }, instrument), []);
  assert.deepEqual(v11DisclosureIssues({ ...offering, returnDisclosure: { ...basis, minPercent: -4, maxPercent: 2 } }, instrument), []);
  for (const minPercent of [NaN, Infinity, -Infinity]) assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...basis, minPercent } }, instrument).some(x => x.includes("数值")));
  assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...basis, minPercent: 2, maxPercent: -4 } }, instrument).some(x => x.includes("区间")));
  assert.ok(v11DisclosureIssues({ ...offering, price: 101, returnDisclosure: basis }, instrument).some(x => x.includes("重新确认")));
  assert.deepEqual(v11DisclosureIssues({ ...offering, returnDisclosure: { kind: "未提供" } }, instrument), []);
});

test("单一测算说明保留依据，回报标签受权益范围约束", () => {
  const expected = { kind: "发行方预期年化收益率", minPercent: -2, priceAtCalculation: 100, calculatedAt: "2026-11-28", period: "12 个月", incomeBasis: "净收益", includesAppreciation: false, calculationNotes: "租金与空置率假设；扣除管理费及适用税费；依据已核验租约", assumptions: "", feesAndTaxes: "", evidence: "租约 v2", risks: "旧风险文案" };
  assert.deepEqual(v11DisclosureIssues({ ...offering, returnDisclosure: expected }, instrument), []);
  assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...expected, calculationNotes: "" } }, instrument).some(x => x.includes("说明")));
  assert.ok(v11DisclosureIssues({ ...offering, returnDisclosure: { ...expected, kind: "发行方预期年化回报率", includesAppreciation: true } }, instrument).some(x => x.includes("资本增值")));
  const publication = { id: "PUB-NOTES", offeringId: "OFF", environment: "Sandbox", publishedAt: "2026-11-28T10:00:00Z", confirmedOffering: {
    confirmedAt: "2026-11-28T09:00:00Z", disclosureSchemaVersion: 2, asset: structuredClone(asset), instrument: structuredClone(instrument), issuer: { legalName: "发行企业", jurisdiction: "中国", slug: "test-issuer" }, disclosureFiles: [file("FO", "发行披露")],
    offeringTerms: { name: "住宅发行", round: "第 1 期", tokens: 100, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", summary: "住宅权益", riskDisclosure: "本期空置与现金流风险" }, returnDisclosure: expected,
  } };
  const dto = buildPublishedOfferingDisclosure(publication);
  assert.equal(dto.return.methodology.calculationNotes, expected.calculationNotes);
  assert.equal(dto.return.methodology.assumptions, expected.calculationNotes);
  assert.equal(dto.return.methodology.risks, "本期空置与现金流风险");
  assert.deepEqual(dto.risks, ["本期空置与现金流风险"]);
});

test("公开 DTO 只含授权字段与文件，且冻结后不随原对象变化", () => {
  const publication = { id: "PUB", offeringId: "OFF", environment: "Sandbox", publishedAt: "2026-11-28T10:00:00Z", confirmedOffering: {
    confirmedAt: "2026-11-28T09:00:00Z", disclosureSchemaVersion: 2, asset: structuredClone(asset), instrument: structuredClone(instrument), issuer: { legalName: "发行企业", jurisdiction: "中国", slug: "test-issuer" }, disclosureFiles: [file("FO", "发行披露")],
    offeringTerms: { name: "住宅发行", round: "第 1 期", tokens: 100, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", summary: "风险自负", riskDisclosure: "空置风险" }, returnDisclosure: { kind: "未提供" },
  } };
  const dto = buildPublishedOfferingDisclosure(publication);
  const percentagePublication = structuredClone(publication);
  percentagePublication.confirmedOffering.instrument = {
    ...percentagePublication.confirmedOffering.instrument,
    mappingSchemaVersion: 3, totalRights: 50, tokenCap: 1000, legalUnitsPerToken: 0.05,
    terms: { ...instrument.terms, tokenLegalMapping: "每 Token 对应 0.05% 收益参与比例" },
  };
  const percentageDto = buildPublishedOfferingDisclosure(percentagePublication);
  assert.equal(percentageDto.right.tokenMapping, "每 Token 对应 0.05% 收益参与比例");
  assert.equal(percentageDto.right.legalUnitsPerToken, 0.05);
  const debtPublication = structuredClone(publication);
  debtPublication.confirmedOffering.instrument.type = "债权";
  debtPublication.confirmedOffering.instrument.terms = { ...instrument.terms, principal: "100", annualRate: "12", interestMethod: "Actual/365 Fixed", frequency: "每月付息", repayment: "到期一次还本金", debtor: "底层债务人", tokenLegalMapping: "每 Token 对应 1 U 投资者名义债权" };
  const debtDto = buildPublishedOfferingDisclosure(debtPublication);
  assert.equal(debtDto.right.contractFixedAnnualRatePercent, 12);
  assert.equal(debtDto.return.kind, "未提供");
  assert.equal(dto.schemaVersion, "1.1.0");
  assert.equal(dto.asset.facts.length, 3);
  assert.equal(dto.asset.facts[0].value, "公开地址");
  assert.deepEqual(dto.documents.map(x => x.id), ["FI", "FO"]);
  assert.equal(dto.channels.mListingApproved, false);
  assert.deepEqual(dto.right.schedule, { startDate: "2026-12-01", maturityDate: "2027-12-01", termArrangement: null, paymentFrequency: null, distributionFrequency: "每月", repayment: null, exitArrangement: "到期终止" });
  const json = JSON.stringify(dto);
  assert.ok(json.includes("内部权利人"));
  assert.ok(json.includes("monthlyRentCny"));
  assert.ok(!json.includes('"visibility":"内部"'));
  const priorAddress = asset.details.address, priorPrice = offering.price;
  try {
    asset.details.address = "改后地址";
    offering.price = 999;
    assert.equal(buildPublishedOfferingDisclosure(publication).asset.facts[0].value, "公开地址");
    assert.equal(buildPublishedOfferingDisclosure(publication).offering.unitPriceU, 100);
  } finally { asset.details.address = priorAddress; offering.price = priorPrice; }
});

test("六类资产公开字段只取模板白名单，内部扩展字段不外泄", () => {
  for (const subtype of ["住宅物业", "写字楼", "商业商铺", "工业园/仓储物流物业", "非上市企业普通股权", "单笔企业借款债权"]) {
    assert.deepEqual(publicAssetFacts({ subtype, details: { secret: "不可见" }, publicFields: ["secret"] }), []);
  }
});

test("六类资产已填写模板字段默认公开，历史勾选状态不再遗漏字段", () => {
  const cases = [
    ["住宅物业", "appraisalCny", "1900000", "monthlyRentCny", "8000"],
    ["写字楼", "occupancyRate", "85", "valuation", "2000000"],
    ["商业商铺", "businessType", "社区商业", "operatingStatus", "已出租"],
    ["工业园/仓储物流物业", "facilityType", "仓储", "valuation", "3000000"],
    ["非上市企业普通股权", "business", "软件服务", "valuation", "5000000"],
    ["单笔企业借款债权", "outstanding", "400000", "outstandingCheckedAt", "2026-10-01"],
  ];
  for (const [subtype, first, firstValue, second, secondValue] of cases) {
    const row = { subtype, details: { [first]: firstValue, [second]: secondValue, privateMemo: "不可公开" }, publicFields: [first, second, "privateMemo"] };
    const facts = publicAssetFacts(row);
    assert.deepEqual(facts.map(fact => fact.key), [first, second]);
    assert.deepEqual(facts.map(fact => fact.value), [firstValue, secondValue]);
    assert.ok(!JSON.stringify(facts).includes("不可公开"));
  }
  const equity = { subtype: "非上市企业普通股权", details: { ownershipPercent: "20", ownershipDenominator: "全部已发行普通股", ownershipHolder: "已核实持有人" }, publicFields: ["ownershipPercent"] };
  assert.equal(publicAssetFacts(equity).length, 3);
  equity.publicFields = ["ownershipPercent", "ownershipDenominator", "ownershipHolder"];
  assert.equal(publicAssetFacts(equity).length, 3);
});

test("Offering 确认二次复核 V1.1 权益、公开文件和回报，并冻结快照", () => {
  const state = structuredClone(emptyState);
  state.company = { name: "Mock 发行企业", country: "中国" };
  state.portal.slug = "v11-demo";
  state.kybStatus = "已通过";
  state.plan = "Standard";
  state.assets = [{ ...asset, ...structuredClone(referenceFacts), details:{...asset.details,...referenceFacts.details}, value: 10000 }];
  state.instruments = [{ ...instrument, assetId: "AST", name: "权益", totalRights: 100, tokenCap: 100, used: 0, termsSchemaVersion: 2, terms: { ...instrument.terms, startDate: "2026-12-01", maturityDate: "2027-12-01", frequency: "每月", expiryArrangement: "到期终止" } }];
  state.wallets = [{ id: "W", name: "Mock 钱包", address: "0x1111111111111111111111111111111111111111", network: "OP", status: "已验证", isDefault: true }];
  state.offerings = [{ ...offering, assetId: "AST", instrumentId: "INS", name: "住宅首期", round: "第 1 期", start: "2026-12-01", end: "2027-01-01", status: "草稿", walletId: "W", summary: "Mock 项目", assetVersion: 2, instrumentVersion: "v2", revision: 1 }];
  const prepared = ensureProjects(state);
  const unknownSpv = structuredClone(prepared);
  delete unknownSpv.instruments[0].spvMode;
  delete unknownSpv.instruments[0].termsSchemaVersion;
  delete unknownSpv.instruments[0].mappingSchemaVersion;
  assert.match(confirmIssuerOffering(unknownSpv, "OFF", 1, "2026-11-28T09:00:00Z").error, /Instrument 条款、映射或 SPV/);
  const blocked = confirmIssuerOffering({ ...prepared, offerings: prepared.offerings.map(o => ({ ...o, price: 120, returnDisclosure: { kind: "发行方预期年化收益率", minPercent: 8, priceAtCalculation: 100, calculatedAt: "2026-11-28", period: "12 个月", incomeBasis: "净收益", includesAppreciation: false, assumptions: "合同", feesAndTaxes: "税费", evidence: "文件", risks: "空置" } })) }, "OFF", 1, "2026-11-28T09:00:00Z");
  assert.equal(blocked.changed, false);
  assert.match(blocked.error, /价格变化/);
  const valid = confirmIssuerOffering(prepared, "OFF", 1, "2026-11-28T09:00:00Z");
  assert.equal(valid.changed, true, valid.error);
  const snapshot = valid.state.offerings[0].confirmationSnapshot;
  assert.equal(snapshot.disclosureSchemaVersion, 2);
  assert.equal(snapshot.issuer.slug, "v11-demo");
  assert.equal(snapshot.offeringTerms.price, 100);
  assert.equal(valid.state.instruments[0].used, 100);
  assert.equal(confirmIssuerOffering(valid.state, "OFF", 2, "2026-11-28T10:00:00Z").changed, false);
});
