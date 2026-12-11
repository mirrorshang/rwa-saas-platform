import test from "node:test";
import assert from "node:assert/strict";
import { canonicalTokenMapping, mappedUnitsPerToken, spvRoles, v11InstrumentMissing } from "./v11Instrument.ts";

const file = (category = "核心协议") => ({ id: "F1", name: "Mock.pdf", category, version: 1, status: "可引用" });
const asset = { id: "AST", status: "Ready" };
const base = (type, terms) => {
  const row = { id: "INS", type, assetId: "AST", status: "Draft", termsSchemaVersion: 2, mappingSchemaVersion: 2,
    totalRights: 100, tokenCap: 100, legalUnitsPerToken: 1, mappingBasisFileId: "F1", mappingBasisFileVersion: 1, mappingConfirmedAt: "2026-11-28T10:00:00Z",
    files: [file()], spvMode: "不涉及", terms: { responsibleParty: "发行人", rightsDescription: "权利", startDate: "2026-12-01", ...terms } };
  row.terms.tokenLegalMapping = canonicalTokenMapping(row);
  return row;
};

test("新版普通股不以收益参与比例或到期日代替股权条款", () => {
  const instrument = base("股权", { shareIssuer: "企业", shareClass: "普通股", shareCount: "100", votingRights: "按文件", dividendRights: "按决议", liquidationRights: "按文件", exitArrangement: "受限转让", termArrangement: "无固定期限" });
  assert.deepEqual(v11InstrumentMissing(instrument, asset), []);
  assert.ok(v11InstrumentMissing({ ...instrument, terms: { ...instrument.terms, shareCount: "99" } }, asset).some(x => x.includes("股份数量")));
  assert.ok(v11InstrumentMissing({ ...instrument, terms: { ...instrument.terms, votingRights: "" } }, asset).includes("表决权"));
});

test("债权仍须有效投资者本金、利率、计息与精准映射", () => {
  const instrument = base("债权", { maturityDate: "2028-12-01", principal: "100", annualRate: "12", interestMethod: "Actual/365 Fixed", frequency: "每月付息", repayment: "到期一次还本金", debtor: "债务人" });
  assert.deepEqual(v11InstrumentMissing(instrument, asset), []);
  assert.ok(v11InstrumentMissing({ ...instrument, terms: { ...instrument.terms, principal: "99" } }, asset).some(x => x.includes("名义本金")));
});

test("收益参与权按合同百分比精确映射，历史单位映射保持原值", () => {
  const old = base("收益参与权", { maturityDate: "2027-12-01", revenueSource: "租金", distributableBasis: "净额", participationRate: "50", frequency: "每月", expiryArrangement: "到期终止" });
  assert.equal(canonicalTokenMapping(old), "每 Token 对应 1 份收益参与权益单位");
  const current = { ...old, mappingSchemaVersion: 3, totalRights: 50, tokenCap: 1000, legalUnitsPerToken: 0.05 };
  current.terms = { ...old.terms, tokenLegalMapping: canonicalTokenMapping(current) };
  assert.equal(mappedUnitsPerToken(current), 0.05);
  assert.equal(current.terms.tokenLegalMapping, "每 Token 对应 0.05% 收益参与比例");
  assert.deepEqual(v11InstrumentMissing(current, asset), []);
  assert.ok(v11InstrumentMissing({ ...current, terms: { ...current.terms, participationRate: "49" } }, asset).some(x => x.includes("映射总量不一致")));
  assert.ok(v11InstrumentMissing({ ...current, tokenCap: 3 }, asset).some(x => x.includes("8 位小数精度")));
});

test("已有 SPV 缺法律主体或证明时不能 Ready", () => {
  const instrument = base("收益参与权", { maturityDate: "2027-12-01", revenueSource: "租金", distributableBasis: "净额", participationRate: "50", frequency: "每月", expiryArrangement: "到期终止" });
  const spv = { id: "SPV", legalName: "测试主体", jurisdiction: "中国", registrationNumber: "0012", role: "收益责任主体", assetRelationship: "授权", issuerRelationship: "关联", registrationFile: file(), assetAuthorityFile: file(), rightsFile: file() };
  assert.deepEqual(v11InstrumentMissing({ ...instrument, spvMode: "已有SPV", spv, terms: { ...instrument.terms, responsibleParty: "测试主体" } }, asset), []);
  assert.ok(v11InstrumentMissing({ ...instrument, spvMode: "已有SPV", spv: { ...spv, registrationFile: { ...file(), status: "待扫描" } } }, asset).some(x => x.includes("SPV 注册")));
});

test("旧权益记录保留原校验语义且不推断新版股权字段", () => {
  const historical = base("收益参与权", { maturityDate: "2027-12-01", revenueSource: "租金", participationRate: "100", frequency: "每月", expiryArrangement: "到期终止" });
  delete historical.termsSchemaVersion;
  delete historical.mappingSchemaVersion;
  delete historical.mappingConfirmedAt;
  delete historical.mappingBasisFileId;
  delete historical.legalUnitsPerToken;
  delete historical.spvMode;
  delete historical.terms.tokenLegalMapping;
  assert.deepEqual(v11InstrumentMissing(historical, asset), []);
});

test("新版数值映射须由已确认授权量生成，手工矛盾和更换文件不能 Ready", () => {
  const row = base("债权", { maturityDate: "2028-12-01", principal: "100", annualRate: "12", interestMethod: "Actual/365 Fixed", frequency: "每月付息", repayment: "到期一次还本金", debtor: "底层债务人" });
  assert.deepEqual(v11InstrumentMissing(row, asset), []);
  assert.ok(v11InstrumentMissing({ ...row, legalUnitsPerToken: 2 }, asset).some(x => x.includes("数值映射")));
  assert.ok(v11InstrumentMissing({ ...row, terms: { ...row.terms, tokenLegalMapping: "每 Token 对应 200 U" } }, asset).some(x => x.includes("数值映射")));
  assert.ok(v11InstrumentMissing({ ...row, mappingBasisFileId: "OTHER" }, asset).some(x => x.includes("核心权益文件")));
  assert.ok(v11InstrumentMissing({ ...row, files: [{ ...file(), version: 2 }] }, asset).some(x => x.includes("核心权益文件")));
  assert.ok(v11InstrumentMissing({ ...row, mappingConfirmedAt: undefined }, asset).some(x => x.includes("企业须")));
  assert.ok(v11InstrumentMissing({ ...row, mappingSchemaVersion: undefined }, asset).some(x => x.includes("存量权益草稿")));
  assert.ok(v11InstrumentMissing({ ...row, status: "Ready", mappingSchemaVersion: undefined }, asset).some(x => x.includes("存量权益草稿")));
});

test("固定期限股权须有有效到期日，SPV 角色须与法律主体一致", () => {
  const row = base("股权", { shareIssuer: "发行人", shareClass: "普通股", shareCount: "100", votingRights: "按文件", dividendRights: "按决议", liquidationRights: "按文件", exitArrangement: "受限转让", termArrangement: "固定期限" });
  assert.ok(v11InstrumentMissing(row, asset).some(x => x.includes("固定期限股权")));
  assert.deepEqual(v11InstrumentMissing({ ...row, terms: { ...row.terms, maturityDate: "2028-12-01" } }, asset), []);
  const spv = { id: "SPV", legalName: "另一主体", jurisdiction: "中国", registrationNumber: "0012", role: "权益发行主体", assetRelationship: "授权", issuerRelationship: "关联", registrationFile: file(), assetAuthorityFile: file(), rightsFile: file() };
  assert.ok(v11InstrumentMissing({ ...row, spvMode: "已有SPV", spv }, asset).some(x => x.includes("法律主体不一致")));
  assert.ok(v11InstrumentMissing({ ...row, spvMode: undefined }, asset).some(x => x.includes("SPV 关系未选择")));
});

test("one SPV can hold asset and issue rights; invalid multi-role records cannot become Ready", () => {
  const row = base("收益参与权", { maturityDate: "2027-12-01", revenueSource: "租金", distributableBasis: "净额", participationRate: "50", frequency: "每月", expiryArrangement: "到期终止" });
  const spv = { id: "SPV", legalName: "测试 SPV", jurisdiction: "UAE", registrationNumber: "0012", role: "底层资产持有人", roles: ["底层资产持有人", "权益发行主体", "收益责任主体"], assetRelationship: "持有物业", issuerRelationship: "获授权发行", registrationFile: file(), assetAuthorityFile: file(), rightsFile: file() };
  const ready = { ...row, spvMode: "已有SPV", spv, terms: { ...row.terms, responsibleParty: spv.legalName } };
  assert.deepEqual(v11InstrumentMissing(ready, { ...asset, details: { owner: spv.legalName } }), []);
  assert.deepEqual(spvRoles({ ...spv, roles: undefined }), ["底层资产持有人"]);
  assert.ok(v11InstrumentMissing({ ...ready, spv: { ...spv, roles: [] } }, asset).some(x => x.includes("至少选择")));
  assert.ok(v11InstrumentMissing({ ...ready, spv: { ...spv, roles: ["权益发行主体", "权益发行主体"] } }, asset).some(x => x.includes("不得重复")));
  assert.ok(v11InstrumentMissing({ ...ready, spv: { ...spv, roles: ["未知角色"] } }, asset).some(x => x.includes("未知角色")));
  assert.ok(v11InstrumentMissing({ ...ready, spv: { ...spv, role: "权益发行主体" } }, { ...asset, details: { owner: spv.legalName } }).some(x => x.includes("主角色")));
  assert.ok(v11InstrumentMissing(ready, asset).some(x => x.includes("资产持有人")));
  assert.ok(v11InstrumentMissing({ ...ready, terms: { ...ready.terms, responsibleParty: "其他主体" } }, { ...asset, details: { owner: spv.legalName } }).some(x => x.includes("不一致")));
});

test("日期控件写入非 ISO 值时不得进入 Ready", () => {
  const row = base("收益参与权", { maturityDate: "93020-02-07", revenueSource: "租金", distributableBasis: "净额", participationRate: "50", frequency: "每月", expiryArrangement: "到期终止" });
  const reasons = v11InstrumentMissing({ ...row, terms: { ...row.terms, startDate: "100120-02-06" } }, asset);
  assert.ok(reasons.some(reason => reason.includes("权益起始日格式无效")));
  assert.ok(reasons.some(reason => reason.includes("权益到期日格式无效")));
});
