import {fulfillmentTermIssues} from './fulfillmentTerms.ts';
import type { Asset, ExistingSpv, Instrument } from "./data.ts";
import { ACTUAL_365_FIXED } from "./actual365.ts";

const has = (value: unknown) => typeof value === "string" ? value.trim().length > 0 : value !== undefined && value !== null && value !== "";
export const isValidIsoDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
export const spvRoleOptions = ["底层资产持有人", "权益发行主体", "偿付主体", "收益责任主体"] as const;
export const spvRoles = (spv: ExistingSpv): string[] => Array.isArray(spv.roles) ? spv.roles : spv.role ? [spv.role] : [];

type MappingInput = Pick<Instrument, "type" | "totalRights" | "tokenCap" | "terms"> & Partial<Pick<Instrument, "mappingSchemaVersion">>;

export function mappedUnitsPerToken(instrument: MappingInput): number | null {
  const { totalRights, tokenCap } = instrument;
  if (!Number.isFinite(totalRights) || totalRights <= 0 || !Number.isSafeInteger(tokenCap) || tokenCap <= 0) return null;
  if (instrument.type === "收益参与权" && instrument.mappingSchemaVersion === 3) {
    const scaled = totalRights * 100_000_000;
    const rounded = Math.round(scaled);
    if (!Number.isSafeInteger(rounded) || Math.abs(scaled - rounded) > 0.00001 || rounded % tokenCap !== 0) return null;
    return rounded / tokenCap / 100_000_000;
  }
  return Number.isSafeInteger(totalRights) && totalRights % tokenCap === 0 ? totalRights / tokenCap : null;
}

export function canonicalTokenMapping(instrument: MappingInput): string {
  const units = mappedUnitsPerToken(instrument) ?? instrument.totalRights / instrument.tokenCap;
  if (instrument.type === "债权") return `每 Token 对应 ${units} U 投资者名义债权`;
  if (instrument.type === "股权") return `每 Token 对应 ${units} 股${String(instrument.terms?.shareClass || "").trim()}`;
  if (instrument.mappingSchemaVersion === 3) return `每 Token 对应 ${units}% 收益参与比例`;
  return `每 Token 对应 ${units} 份收益参与权益单位`;
}

/** V1.1 terms are additive. Historical records are read as recorded and never inferred from another right type. */
export function v11InstrumentMissing(instrument: Instrument, asset?: Asset): string[] {
  const terms = instrument.terms || {};
  const v11 = instrument.termsSchemaVersion === 2;
  const directEquity = instrument.type === "股权" && asset?.subtype === "非上市企业普通股权" && asset.details?.equityMode === "直接持股";
  const fields: [string, string][] = [
    ["responsibleParty", "法律责任主体"],
    ["rightsDescription", "权利描述"],
    ["startDate", "权益起始日"],
  ];
  if (instrument.type === "股权" && v11) fields.push(
    ["shareIssuer", "股份发行主体"], ["shareClass", "股份类别"],
    ["shareCount", "股份数量"], ["votingRights", "表决权"],
    ["dividendRights", "股息安排"], ["liquidationRights", "清算安排"],
    ["exitArrangement", "退出或锁定安排"], ["termArrangement", "固定或无固定期限"],
    ["tokenLegalMapping", "Token 与法律股权映射"],
  );
  if (instrument.type === "债权") fields.push(
    ["maturityDate", "权益到期日"], ["principal", "投资者名义本金"],
    ["annualRate", "投资者固定年利率"], ["interestMethod", "计息方式"],
    ["frequency", "付息频率"], ["repayment", "本金偿还方式"],
  );
  if (instrument.type === "债权" && v11) fields.push(["debtor", "债务人"], ["tokenLegalMapping", "Token 与法律债权映射"]);
  if (instrument.type === "收益参与权") fields.push(
    ["maturityDate", "权益到期日"], ["revenueSource", "收益来源"],
    ["participationRate", "收益参与比例"],
    ["frequency", "分配周期"], ["expiryArrangement", "到期及退出安排"],
  );
  if (instrument.type === "收益参与权" && v11) fields.push(["distributableBasis", "可分配收益口径"], ["tokenLegalMapping", "Token 与法律权益映射"]);
  if (instrument.type === "股权" && !v11) fields.push(["maturityDate", "权益到期日"], ["revenueSource", "历史收益来源"], ["participationRate", "历史参与比例"], ["frequency", "历史分配频率"], ["expiryArrangement", "历史到期安排"]);
  const missing = fields.filter(([key]) => !has(terms[key])).map(([, label]) => label);
  for (const [key, label] of [["startDate", "权益起始日"], ["maturityDate", "权益到期日"]] as const) {
    if (has(terms[key]) && !isValidIsoDate(terms[key])) missing.push(`${label}格式无效`);
  }
  if (!asset || asset.status !== "Ready") missing.push("上游 Asset 尚未 Ready");
  if (!instrument.files?.some(file => file.category === "核心协议" && file.status === "可引用")) missing.push("核心协议须可引用");
  const incomePercentageMapping = instrument.type === "收益参与权" && instrument.mappingSchemaVersion === 3;
  const units = mappedUnitsPerToken(instrument);
  if (units === null) missing.push(incomePercentageMapping ? "收益参与比例须在 8 位小数精度内与 Token 份数精确映射" : "权益总量必须与 Token 份数精确映射");
  if (incomePercentageMapping && Number(terms.participationRate) !== instrument.totalRights) missing.push("收益参与比例与映射总量不一致");
  if (v11 && instrument.mappingSchemaVersion !== 2 && !incomePercentageMapping)
    missing.push("存量权益草稿须重新确认数值映射及依据");
  if (instrument.mappingSchemaVersion === 2 || incomePercentageMapping) {
    const core = instrument.files?.find(file => file.category === "核心协议" && file.id === instrument.mappingBasisFileId);
    if (units === null || instrument.legalUnitsPerToken !== units ||
      instrument.terms?.tokenLegalMapping !== canonicalTokenMapping(instrument)) missing.push("Token 与法律权益数值映射不一致");
    if (!core || core.status !== "可引用" || !Number.isSafeInteger(core.version) || core.version !== instrument.mappingBasisFileVersion || !instrument.mappingConfirmedAt) missing.push("企业须依据当前版本的可引用核心权益文件确认数值映射");
  }
  if (terms.startDate && terms.maturityDate && String(terms.startDate) >= String(terms.maturityDate))
    missing.push("投资者权益到期日必须晚于起始日");
  if (instrument.type === "股权" && v11) {
    if (!Number.isSafeInteger(Number(terms.shareCount)) || Number(terms.shareCount) <= 0 || Number(terms.shareCount) !== instrument.totalRights)
      missing.push("股份数量必须是正整数且与法律权益总量一致");
    if (terms.termArrangement === "固定期限" && !has(terms.maturityDate)) missing.push("固定期限股权须填写权益到期日");
    if (terms.termArrangement === "无固定期限" && has(terms.maturityDate)) missing.push("无固定期限股权不得保留到期日");
    if (directEquity) {
      if (instrument.spvMode !== "不涉及" || instrument.spv) missing.push("直接普通股不涉及 SPV 股权发行");
      if (String(terms.shareIssuer || "").trim() !== String(asset?.details?.investee || "").trim() || terms.shareClass !== "普通股") missing.push("股份发行主体及类别必须是当前企业普通股");
      if (terms.termArrangement !== "无固定期限" || has(terms.maturityDate)) missing.push("普通股无固定到期日");
      for (const [key, label] of [["informationRights", "知情权"], ["preemptiveRights", "优先认购权说明"], ["lockTerms", "锁定期"], ["exitArrangement", "退出安排"]] as const)
        if (!has(terms[key])) missing.push(label);
      if (!String(terms.votingRights || "").includes("每股一票")) missing.push("须说明普通股每股一票及行使方式");
    }
  }
  if (instrument.type === "债权") {
    if (!(Number(terms.principal) > 0) || Number(terms.principal) !== instrument.totalRights) missing.push("投资者名义本金必须与债权权益总量一致");
    if (!(Number(terms.annualRate) > 0) || !Number.isFinite(Number(terms.annualRate))) missing.push("投资者利率必须大于 0");
    if (terms.interestMethod !== ACTUAL_365_FIXED) missing.push("计息方式必须为 Actual/365 Fixed");
    if (v11 && (terms.frequency !== "每月付息" || terms.repayment !== "到期一次还本金")) missing.push("当前仅支持按月付息、到期一次还本金");
  }
  if (instrument.type !== "债权" && (!v11 || instrument.type === "收益参与权") && (!(Number(terms.participationRate) > 0) || Number(terms.participationRate) > 100))
    missing.push("收益参与比例必须大于 0 且不超过 100%");
  if (v11 && !instrument.spvMode) missing.push("SPV 关系未选择");
  if (instrument.spvMode === "不涉及" && instrument.spv) missing.push("不涉及 SPV 时不得保留主体资料");
  if (instrument.spvMode === "已有SPV") {
    const spv = instrument.spv;
    if (!spv || !spv.id || !spv.legalName.trim() || !spv.jurisdiction.trim() || !spv.registrationNumber.trim() ||
      !spv.assetRelationship.trim() || !spv.issuerRelationship.trim()) missing.push("已有 SPV 法律主体信息不完整");
    const roles = spv ? spvRoles(spv) : [];
    if (!roles.length || roles.some(role => !spvRoleOptions.includes(role as typeof spvRoleOptions[number])) || new Set(roles).size !== roles.length)
      missing.push("SPV 角色须至少选择一项且不得重复或包含未知角色");
    if (spv && Array.isArray(spv.roles) && spv.roles.length && spv.role !== spv.roles[0])
      missing.push("SPV 历史主角色与多角色记录不一致");
    if (!spv || [spv.registrationFile, spv.assetAuthorityFile, spv.rightsFile].some(file => !file?.id || file.status !== "可引用"))
      missing.push("SPV 注册、资产授权与权益文件须可引用");
    if (spv?.legalName && roles.includes("权益发行主体") && String(terms.shareIssuer || terms.responsibleParty || "").trim() !== spv.legalName.trim())
      missing.push("SPV 权益发行主体与权益条款中的法律主体不一致");
    if (spv?.legalName && roles.includes("偿付主体") && (instrument.type !== "债权" || String(terms.responsibleParty || "").trim() !== spv.legalName.trim()))
      missing.push("SPV 偿付主体与债权责任主体不一致");
    if (spv?.legalName && roles.includes("收益责任主体") && (instrument.type !== "收益参与权" || String(terms.responsibleParty || "").trim() !== spv.legalName.trim()))
      missing.push("SPV 收益责任主体与权益条款不一致");
    if (spv?.legalName && roles.includes("底层资产持有人") && String(asset?.details?.owner || asset?.details?.creditor || "").trim() !== spv.legalName.trim())
      missing.push("SPV 底层资产持有人与资产档案不一致或待核实");
  }
  missing.push(...fulfillmentTermIssues(instrument));
  return missing;
}
