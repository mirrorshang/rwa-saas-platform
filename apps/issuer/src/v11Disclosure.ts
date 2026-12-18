import type { Offering, Instrument, BusinessFile } from "./data.ts";

export const authorizedPublicFile = (file: BusinessFile) =>
  Boolean(file.id?.trim() && file.name?.trim() && file.category?.trim()) && file.status === "可引用" && file.visibility === "公开" && Number.isSafeInteger(file.version) && (file.version || 0) > 0;

/** Expected returns are issuer disclosures, never an input to the income ledger. */
export function v11DisclosureIssues(offering: Pick<Offering, "disclosureSchemaVersion" | "returnDisclosure" | "riskDisclosure" | "price" | "disclosureFiles">, instrument?: Instrument): string[] {
  if (offering.disclosureSchemaVersion !== 2) return [];
  const issues: string[] = [];
  const disclosure = offering.returnDisclosure;
  if (!disclosure) issues.push("投资回报披露未选择");
  if (!offering.riskDisclosure?.trim()) issues.push("主要投资风险未披露");
  if (disclosure && disclosure.kind !== "未提供") {
    if (!Number.isFinite(disclosure.minPercent) ||
      (disclosure.maxPercent !== undefined && (!Number.isFinite(disclosure.maxPercent) || disclosure.maxPercent < disclosure.minPercent)))
      issues.push("预期年化数值或区间无效");
    if (disclosure.priceAtCalculation !== offering.price) issues.push("发行价格变化，须重新确认预期回报测算");
    if (disclosure.includesAppreciation && instrument?.type !== "股权") issues.push("当前权益不包含资本增值权利，不能披露含资本增值的回报率");
    if ((disclosure.kind === "发行方预期年化回报率") !== disclosure.includesAppreciation) issues.push("预期回报标签与资本增值口径不一致");
    const unifiedNotes = disclosure.calculationNotes?.trim();
    for (const [value, label] of [
      [disclosure.calculatedAt, "测算日期"], [disclosure.period, "测算期间"],
      [disclosure.incomeBasis, "收益口径"], [unifiedNotes || disclosure.assumptions, "收益测算说明或收益及估值假设"],
      [unifiedNotes || disclosure.feesAndTaxes, "收益测算说明或费用税费处理"], [disclosure.evidence, "测算依据"],
      [disclosure.risks, "风险提示"],
    ]) if (!value?.trim()) issues.push(`${label}缺失`);
  }
  if (instrument?.type === "债权" && (!(Number(instrument.terms?.annualRate) > 0) || !["Ready","Active"].includes(instrument.status)))
    issues.push("合同固定利率须取自确定的 Ready 或 Active 债权权益版本");
  if (!offering.disclosureFiles?.some(file => file.category === "发行披露" && authorizedPublicFile(file))) issues.push("缺少已授权公开的版本化发行披露文件");
  if (!instrument?.files?.some(file => file.category === "核心协议" && authorizedPublicFile(file))) issues.push("缺少已授权公开的版本化权益文件");
  return issues;
}
