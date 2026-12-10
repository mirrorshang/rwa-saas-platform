import type { AppState, Asset, BusinessFile, Offering } from "./data.ts";
import { businessDay } from "./holderHistory.ts";

export const DIRECT_EQUITY_SUBTYPE = "非上市企业普通股权";

export type EquityTransaction = "new_issue" | "existing_share_transfer";

const equitySpecificFileCategories = {
  new_issue: new Set(["增发决议及授权", "股份认购协议"]),
  existing_share_transfer: new Set(["出售方持股证明", "转让授权", "股份转让协议"]),
};

export function equityDisclosureFilesForTransaction(files: BusinessFile[], transaction: EquityTransaction): BusinessFile[] {
  const excluded = equitySpecificFileCategories[transaction === "new_issue" ? "existing_share_transfer" : "new_issue"];
  return files.filter(file => !excluded.has(file.category));
}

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

/** Units already registered or tied to an unresolved matched/Unknown payment. */
export function equityCommittedUnits(state: AppState, offering: Offering): number | undefined {
  const instrument = state.instruments.find(row => row.id === offering.instrumentId);
  const ratio = instrument && instrument.totalRights / instrument.tokenCap;
  if (!ratio || !Number.isSafeInteger(ratio)) return undefined;
  const holders = state.holders.filter(row => row.offeringId === offering.id && row.registration === "登记有效");
  const orderIds = new Set<string>();
  let committed = 0;
  for (const holder of holders) {
    if (!holder.orderId || orderIds.has(holder.orderId) || !Number.isSafeInteger(holder.rights)
      || holder.rights <= 0 || holder.rights % ratio !== 0) return undefined;
    orderIds.add(holder.orderId);
    committed += holder.rights / ratio;
  }
  for (const order of state.orders) {
    if (order.offeringId !== offering.id || orderIds.has(order.id)
      || (order.payment !== "最终匹配" && order.payment !== "Unknown")) continue;
    if (!Number.isSafeInteger(order.requested) || order.requested <= 0) return undefined;
    const allocation = state.allocations.find(row => row.orderId === order.id);
    if (allocation && (!Number.isSafeInteger(order.confirmed) || order.confirmed !== allocation.quantity)) return undefined;
    committed += allocation ? allocation.quantity : order.requested;
  }
  return Number.isSafeInteger(committed) && committed <= offering.tokens ? committed : undefined;
}

type CapitalVersion = NonNullable<Asset["capitalVersions"]>[number];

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
  const baseDate = String(details.shareRegisterDate || "");
  const baseEvidence = asset?.files?.find(file => file.category === "股东名册及股本证明" && referenced(file));
  if (!asset || !positiveInteger(baseline) || !date(baseDate) || baseDate > at || !baseEvidence) return undefined;
  const versions = asset.capitalVersions;
  if (versions && (!Array.isArray(versions) || !versions.length || versions.some((row, index) =>
    !positiveInteger(row?.issuedShares) || !date(row.checkedAt) || !referenced(row.evidence)
    || row.evidence.category !== "股东名册及股本证明" || !Array.isArray(row.registrationIds)
    || !Number.isSafeInteger(row.registeredSharesAtVersion) || row.registeredSharesAtVersion < 0
    || new Set(row.registrationIds).size !== row.registrationIds.length
    || (index > 0 && row.checkedAt <= versions[index - 1].checkedAt)))) return undefined;
  const selected = versions?.filter(row => row.checkedAt <= at).at(-1);
  if (versions && !selected) return undefined;
  const checkedAt = selected?.checkedAt || baseDate;
  const evidence = selected?.evidence || baseEvidence;
  const captured = new Set(selected?.registrationIds || []);
  let issued = selected?.issuedShares || baseline;
  let registered = 0;
  let capturedShares = 0;
  const seen = new Set<string>();
  const holderIds = new Set<string>();
  for (const holder of state.holders) {
    const offering = state.offerings.find(row => row.id === holder.offeringId && row.assetId === assetId);
    if (!offering?.equity || !effectiveRegistration(holder.registration)) continue;
    if (!holder.effectiveAt) return undefined;
    let registeredOn: string;
    try { registeredOn = businessDay(holder.effectiveAt); } catch { return undefined; }
    if (registeredOn > at) continue;
    if (seen.has(holder.orderId) || holderIds.has(holder.id) || !positiveInteger(holder.rights)) return undefined;
    seen.add(holder.orderId);
    holderIds.add(holder.id);
    registered += holder.rights;
    if (captured.has(holder.id)) {
      if (registeredOn > checkedAt) return undefined;
      capturedShares += holder.rights;
    }
    if (!captured.has(holder.id) && offering.equity.transaction === "new_issue") issued += holder.rights;
  }
  if ([...captured].some(id => !holderIds.has(id))) return undefined;
  if (selected && capturedShares !== selected.registeredSharesAtVersion) return undefined;
  if (!Number.isSafeInteger(issued) || registered > issued) return undefined;
  const version = (asset.version || 1) + seen.size + Math.max(0, (versions?.filter(row => row.checkedAt <= at).length || 0) - 1);
  if (!Number.isSafeInteger(version)) return undefined;
  return { issued, registered, external: issued - registered, checkedAt, evidence, version };
}

/** Record an external change without rewriting prior platform registrations or dividend snapshots. */
export function recordExternalEquityCapital(
  state: AppState, assetId: string,
  input: { issuedShares: number; checkedAt: string; evidence: BusinessFile },
): { state: AppState; changed: boolean; error?: string } {
  const unchanged = (error: string) => ({ state, changed: false, error });
  const asset = state.assets.find(row => row.id === assetId && row.subtype === DIRECT_EQUITY_SUBTYPE);
  if (!asset) return unchanged("未找到当前企业普通股资产");
  if (!positiveInteger(input.issuedShares) || !date(input.checkedAt) || input.checkedAt > state.sandboxClock
    || !referenced(input.evidence) || input.evidence.category !== "股东名册及股本证明"
    || input.evidence.visibility !== "内部" || !input.evidence.id || !positiveInteger(input.evidence.version))
    return unchanged("外部股本变更须有有效日期、正整数股数及内部可引用的新版名册证明");
  const current = equityCapital(state, assetId, input.checkedAt);
  if (!current || input.checkedAt <= current.checkedAt || input.issuedShares < current.registered
    || input.evidence.id === current.evidence.id || input.evidence.version! <= (current.evidence.version || 1))
    return unchanged("股本版本日期、证明或总股数与已登记股份冲突");
  if (state.offerings.some(row => row.assetId === assetId && row.equity
    && ["认购中", "未开始", "暂停"].includes(row.status)))
    return unchanged("当前企业仍有活动股权发行，请先结束并核对剩余授权");
  if (state.distributions.some(row => row.equityDividend?.assetId === assetId
    && row.recordDate >= input.checkedAt && row.status !== "已作废"))
    return unchanged("已有股息登记日快照，不能追溯改写其股本依据");
  const registered = state.holders.filter(holder => state.offerings.some(row => row.id === holder.offeringId
    && row.assetId === assetId && row.equity) && effectiveRegistration(holder.registration));
  try {
    if (registered.some(holder => !holder.effectiveAt || businessDay(holder.effectiveAt) > input.checkedAt))
      return unchanged("存在晚于本次股本核对日的登记，不能追溯改写");
  } catch { return unchanged("登记日期不可核对"); }
  const baseline: CapitalVersion = { issuedShares: Number(asset.details?.issuedShares),
    checkedAt: String(asset.details?.shareRegisterDate),
    evidence: structuredClone(asset.files!.find(file => file.category === "股东名册及股本证明" && referenced(file))!),
    registrationIds: [], registeredSharesAtVersion: 0 };
  const versions = asset.capitalVersions || [baseline];
  const nextVersion: CapitalVersion = { issuedShares: input.issuedShares, checkedAt: input.checkedAt,
    evidence: structuredClone(input.evidence), registrationIds: registered.map(holder => holder.id).sort(),
    registeredSharesAtVersion: current.registered };
  return { changed: true, state: { ...state, assets: state.assets.map(row => row.id === assetId
    ? { ...row, capitalVersions: [...versions, nextVersion] } : row) } };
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
  if (!match) throw new Error("分红金额须为最多六位小数的正数 USDT");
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
