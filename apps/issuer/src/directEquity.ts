import type { AppState, Asset, BusinessFile, Offering } from "./data.ts";
import { businessDay } from "./holderHistory.ts";

export const DIRECT_EQUITY_SUBTYPE = "非上市企业普通股权";

export type EquityTransaction = "new_issue" | "existing_share_transfer";

export interface EquityTerms {
  transaction: EquityTransaction;
  authorizedShares: number;
  capitalVersion: number;
  recipient: string;
  collectionBasis?: string;
  seller?: {
    name: string;
    identityRef: string;
    verifiedShares: number;
    transferableShares: number;
    checkedAt: string;
    sourceRef: string;
  };
}

export interface EquityCapital {
  issued: number;
  registered: number;
  external: number;
  checkedAt: string;
  evidence: BusinessFile;
  version: number;
}

const positiveInteger = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;
const date = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const referenced = (file: BusinessFile | undefined) => file?.status === "可引用";
const effectiveRegistration = (status: string) => status === "登记有效" || status === "登记生效";

export function equityAssetMissing(asset: Asset, company: AppState["company"], businessDate: string): string[] {
  if (asset.subtype !== DIRECT_EQUITY_SUBTYPE) return [];
  const details = asset.details || {};
  const missing: string[] = [];
  if (details.equityMode !== "直接持股") missing.push("历史股权草稿须保留；本期仅支持新建的企业直接持股普通股");
  if (!company?.name || !company.registration || !company.country) missing.push("请先核对企业法定名称、注册地区与注册编号");
  if (String(details.investee || "").trim() !== company?.name?.trim()) missing.push("股份发行主体必须与当前企业一致");
  if (!String(details.business || "").trim()) missing.push("请填写主营业务");
  if (!String(details.industry || "").trim()) missing.push("请填写行业");
  if (!positiveInteger(Number(details.issuedShares))) missing.push("当前已发行总股数必须是正整数");
  if (!date(details.shareRegisterDate) || String(details.shareRegisterDate) > businessDate) missing.push("股本核对日无效或晚于当前业务日期");
  if (!referenced(asset.files?.find(file => file.category === "股东名册及股本证明"))) missing.push("请提供可引用的股东名册及股本证明");
  if (!referenced(asset.files?.find(file => file.category === "章程及股份权利依据"))) missing.push("请提供可引用的章程及股份权利依据");
  if (details.restrictions === "有条件限制" && !String(details.restrictionDetails || "").trim()) missing.push("请说明股份转让限制");
  if (!String(details.restrictions || "").trim()) missing.push("请选择股份转让限制");
  if (details.valuation && (!details.valuationCurrency || !details.valuationDate || !details.valuationBasis)) missing.push("企业股权估值须同时提供币种、日期和依据");
  return missing;
}

/** Capital is reconstructed from the evidenced baseline and effective registrations. */
export function equityCapital(state: AppState, assetId: string, at: string): EquityCapital | undefined {
  const asset = state.assets.find(row => row.id === assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
  const details = asset?.details || {};
  const baseline = Number(details.issuedShares);
  const checkedAt = String(details.shareRegisterDate || "");
  const evidence = asset?.files?.find(file => file.category === "股东名册及股本证明" && referenced(file));
  if (!asset || !positiveInteger(baseline) || !date(checkedAt) || checkedAt > at || !evidence) return undefined;
  let issued = baseline;
  let registered = 0;
  const seen = new Set<string>();
  for (const holder of state.holders) {
    const offering = state.offerings.find(row => row.id === holder.offeringId && row.assetId === assetId);
    if (!offering?.equity || !effectiveRegistration(holder.registration)) continue;
    if (!holder.effectiveAt) return undefined;
    let registeredOn: string;
    try { registeredOn = businessDay(holder.effectiveAt); } catch { return undefined; }
    if (registeredOn > at) continue;
    if (seen.has(holder.orderId) || !positiveInteger(holder.rights)) return undefined;
    seen.add(holder.orderId);
    registered += holder.rights;
    if (offering.equity.transaction === "new_issue") issued += holder.rights;
  }
  if (!Number.isSafeInteger(issued) || registered > issued) return undefined;
  const version = (asset.version || 1) + seen.size;
  if (!Number.isSafeInteger(version)) return undefined;
  return { issued, registered, external: issued - registered, checkedAt, evidence, version };
}

export function equityOfferingMissing(state: AppState, offering: Offering): string[] {
  const terms = offering.equity;
  if (!terms) return [];
  const missing: string[] = [];
  const asset = state.assets.find(row => row.id === offering.assetId);
  const instrument = state.instruments.find(row => row.id === offering.instrumentId);
  const capital = equityCapital(state, offering.assetId, state.sandboxClock);
  const mapping = instrument ? instrument.totalRights / instrument.tokenCap : NaN;
  const shares = offering.tokens * mapping;
  if (asset?.subtype !== DIRECT_EQUITY_SUBTYPE || !capital) missing.push("股本版本或证明不可核对");
  if (!instrument || instrument.type !== "股权" || instrument.spvMode !== "不涉及") missing.push("仅支持发行企业普通股直接持股");
  if (!positiveInteger(mapping) || !positiveInteger(shares)) missing.push("每份对应股份及发行股份数量须为正整数");
  if (!positiveInteger(terms.authorizedShares) || shares > terms.authorizedShares) missing.push("发行股份数超过本次授权");
  if (capital && terms.capitalVersion !== capital.version) missing.push("股本版本已变化，请重新核对");
  if (state.offerings.some(row => row.id !== offering.id && row.assetId === offering.assetId && row.equity && ["认购中", "未开始", "暂停"].includes(row.status))) missing.push("当前企业已有活动股权发行");
  if (terms.transaction === "new_issue") {
    if (terms.recipient.trim() !== state.company?.name?.trim()) missing.push("新股募集款归属方须为发行企业");
    if (!referenced(offering.disclosureFiles?.find(file => file.category === "增发决议及授权"))) missing.push("缺少可引用的增发决议及授权");
    if (!referenced(offering.disclosureFiles?.find(file => file.category === "股份认购协议"))) missing.push("缺少可引用的股份认购协议");
  } else {
    const seller = terms.seller;
    if (!seller?.name.trim() || !seller.identityRef.trim() || !seller.sourceRef.trim() || !date(seller.checkedAt)) missing.push("请核对单一出售方、身份、持股来源与日期");
    if (!positiveInteger(seller?.verifiedShares) || !positiveInteger(seller?.transferableShares) || shares > Number(seller?.verifiedShares) || shares > Number(seller?.transferableShares)) missing.push("老股数量超过出售方可核持股或转让授权");
    if (capital && shares > capital.external) missing.push("老股数量超过非平台管理股份");
    if (seller?.sourceRef && state.offerings.some(row => row.id !== offering.id && row.assetId === offering.assetId
      && row.equity?.transaction === "existing_share_transfer" && row.equity.seller?.sourceRef === seller.sourceRef
      && (row.confirmed || row.publicationStatus === "Sandbox 已发布" || state.holders.some(holder => holder.offeringId === row.id && effectiveRegistration(holder.registration)))))
      missing.push("同一股份来源或转让授权已用于其他发行，不得重复使用");
    const previouslyRegistered = state.holders.reduce((sum, holder) => {
      const prior = state.offerings.find(row => row.id === holder.offeringId && row.id !== offering.id);
      return sum + (prior?.equity?.transaction === "existing_share_transfer" && prior.equity.seller?.sourceRef === seller?.sourceRef && effectiveRegistration(holder.registration) ? holder.rights : 0);
    }, 0);
    if (seller?.sourceRef && previouslyRegistered + shares > seller.transferableShares) missing.push("同一股份来源的剩余转让授权不足");
    if (terms.recipient.trim() !== seller?.name.trim()) missing.push("老股转让款经济归属方须为出售股东");
    if (!terms.collectionBasis?.trim()) missing.push("请提供出售方授权收款依据");
    if (!referenced(offering.disclosureFiles?.find(file => file.category === "股份转让协议"))) missing.push("缺少可引用的股份转让协议");
    if (!referenced(offering.disclosureFiles?.find(file => file.category === "出售方持股证明"))) missing.push("缺少可引用的出售方持股证明");
    if (!referenced(offering.disclosureFiles?.find(file => file.category === "转让授权"))) missing.push("缺少可引用的转让授权");
  }
  return missing;
}

export function equityRegistrationMissing(state: AppState, orderId: string, at: string): string[] {
  let day: string;
  try { day = businessDay(at); } catch { return ["登记时间无效"]; }
  const order = state.orders.find(row => row.id === orderId);
  const offering = state.offerings.find(row => row.id === order?.offeringId);
  if (!offering?.equity) return [];
  const capital = equityCapital(state, offering.assetId, day);
  const allocation = state.allocations.find(row => row.orderId === orderId);
  const missing = equityOfferingMissing(state, offering).filter(reason => reason !== "股本版本已变化，请重新核对");
  if (!capital) missing.push("股本与已登记股份无法核对");
  if (!allocation || !positiveInteger(allocation.rights)) missing.push("实际配售股份无效");
  const registeredInOffering = state.holders.filter(row => row.offeringId === offering.id && effectiveRegistration(row.registration)).reduce((sum, row) => sum + row.rights, 0);
  const ownRegistrations = capital ? state.holders.filter(row => row.offeringId === offering.id && effectiveRegistration(row.registration)
    && row.effectiveAt && businessDay(row.effectiveAt) <= day).length : 0;
  if (capital && capital.version - ownRegistrations !== offering.equity.capitalVersion)
    missing.push("股本版本包含其他登记变更，请重新核对来源");
  if (allocation && registeredInOffering + allocation.rights > offering.equity.authorizedShares) missing.push("实际登记股份超过本期授权");
  if (offering.equity.transaction === "existing_share_transfer" && capital && allocation) {
    if (allocation.rights > capital.external) missing.push("非平台股份不足，不得重复转让");
    const seller = offering.equity.seller;
    if (seller && (registeredInOffering + allocation.rights > seller.verifiedShares
      || registeredInOffering + allocation.rights > seller.transferableShares)) missing.push("出售方真实持股或授权余额不足");
  }
  return missing;
}

export interface EquityDividendLine {
  investorId: string;
  holderIds: string[];
  shares: number;
  grossMicroU: bigint;
  deductionMicroU: bigint;
  netMicroU: bigint;
}

/** A fixed record-date allocation; the external shareholders remain one aggregate item. */
export function calculateEquityDividend(
  state: AppState,
  assetId: string,
  recordDate: string,
  eligibleShares: number,
  approvedAmountU: string,
  deductionsMicroU: Record<string, bigint> = {},
): { issuedShares: number; platformShares: number; externalShares: number; externalGrossMicroU: bigint; platformNetMicroU: bigint; lines: EquityDividendLine[] } {
  const capital = equityCapital(state, assetId, recordDate);
  if (!capital) throw new Error("登记日股本或登记来源不可核对");
  if (!positiveInteger(eligibleShares) || eligibleShares > capital.issued || eligibleShares < capital.registered) throw new Error("全体合资格股份数与股本或平台登记冲突");
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(approvedAmountU);
  if (!match) throw new Error("分红金额须为最多六位小数的正数 U");
  const amount = BigInt(match[1]) * 1_000_000n + BigInt((match[2] || "").padEnd(6, "0"));
  if (amount <= 0n) throw new Error("分红金额必须大于零");
  const rows: { key: string; investorId: string; shares: number; holderIds: string[] }[] = [];
  for (const holder of state.holders) {
    const offering = state.offerings.find(row => row.id === holder.offeringId && row.assetId === assetId && row.equity);
    if (!offering || !effectiveRegistration(holder.registration)) continue;
    if (!holder.effectiveAt) throw new Error("平台股东缺少有效登记日期");
    if (businessDay(holder.effectiveAt) > recordDate) continue;
    if (rows.some(row => row.key === holder.id)) throw new Error("股东登记编号重复");
    rows.push({ key: holder.id, investorId: holder.investorId, shares: holder.rights, holderIds: [holder.id] });
  }
  const externalShares = eligibleShares - capital.registered;
  const denominator = BigInt(eligibleShares);
  rows.push({ key: "~external", investorId: "", shares: externalShares, holderIds: [] });
  const allocations = rows.map(row => {
    const numerator = amount * BigInt(row.shares);
    return { ...row, gross: numerator / denominator, remainder: numerator % denominator };
  });
  let remaining = amount - allocations.reduce((sum, row) => sum + row.gross, 0n);
  for (const row of [...allocations].sort((a, b) => a.remainder === b.remainder ? a.key.localeCompare(b.key) : a.remainder > b.remainder ? -1 : 1)) {
    if (remaining === 0n) break;
    row.gross += 1n;
    remaining -= 1n;
  }
  const externalGrossMicroU = allocations.find(row => row.key === "~external")!.gross;
  const lines = allocations.filter(row => row.key !== "~external").map(row => {
    const legacyDeduction = allocations.filter(item => item.investorId === row.investorId).length === 1 ? deductionsMicroU[row.investorId] : undefined;
    const deductionMicroU = deductionsMicroU[row.key] ?? legacyDeduction ?? 0n;
    if (deductionMicroU < 0n || deductionMicroU > row.gross) throw new Error("平台股东扣项无效");
    return { investorId: row.investorId, holderIds: row.holderIds, shares: row.shares, grossMicroU: row.gross, deductionMicroU, netMicroU: row.gross - deductionMicroU };
  });
  return { issuedShares: capital.issued, platformShares: capital.registered, externalShares, externalGrossMicroU, platformNetMicroU: lines.reduce((sum, row) => sum + row.netMicroU, 0n), lines };
}
