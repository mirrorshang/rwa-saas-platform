import type { AppState, Asset, PublicationSnapshot, ReturnDisclosure } from "./data.ts";
import { authorizedPublicFile, v11DisclosureIssues } from "./v11Disclosure.ts";
import { spvRoles, v11InstrumentMissing } from "./v11Instrument.ts";
import { assetTemplates, type AssetTemplateName } from "./v11AssetTemplates.ts";
import { residentialMoney, residentialMoneyFields, type ResidentialMoneyKind } from "./assetMoney.ts";
import { validPropertyImage } from './residentialReference.ts';

export const DISCLOSURE_SCHEMA = "1.1.0" as const;

// Publish only a unique, deployed subscription contract in the local sale envelope.
export function publishedEscrow(state: AppState, dto: PublishedOfferingDisclosure) {
  const { offeringId, publicationId } = dto.source;
  const contracts = state.tokenQueryEvidence?.contracts.filter(c => c.kind === 'subscription' && c.status === '已部署') ?? [];
  const matches = contracts.filter(c => c.offeringIds.includes(offeringId));
  if (matches.length !== 1) return;
  const { address, chainId, offeringIds } = matches[0];
  if (!address || chainId !== 10 || offeringIds.length !== 1 ||
      contracts.some(c => c !== matches[0] && c.address?.toLowerCase() === address.toLowerCase())) return;
  return { offeringId: dto.issuer.slug + '--' + offeringId, publicationId, address, chainId, verified: true };
}

export function publicAssetFacts(asset: Asset): { key: string; label: string; value: string }[] {
  const labels: Record<string, string> = assetTemplates[asset.subtype as AssetTemplateName]?.fields || {};
  const validEquityRatio = ["ownershipPercent", "ownershipDenominator", "ownershipHolder"].every(key => String(asset.details?.[key] ?? "").trim());
  const legacyMoneyKeys = new Set<string>(Object.values(residentialMoneyFields).map(field => field.legacy));
  return Object.entries(labels).filter(([key]) => !(asset.moneySchemaVersion === 2 && key === 'netRentCheckedAt') && !(asset.moneySchemaVersion === 1 && legacyMoneyKeys.has(key)) && asset.details?.[key] !== undefined && String(asset.details[key]).trim() !== "" &&
      (!(["ownershipPercent", "ownershipDenominator", "ownershipHolder"].includes(key)) || validEquityRatio))
    .flatMap(([key, label]) => {
      const kind = (Object.keys(residentialMoneyFields) as ResidentialMoneyKind[]).find(name => residentialMoneyFields[name].amount === key);
      if (kind) {
        const money = residentialMoney(asset, kind);
        return money ? [{ key, label, value: `${money.currency} ${money.amount}` }] : [];
      }
      return [{ key, label, value: String(asset.details![key]) }];
    });
}

/** V11-018: publish only residential display photos from the already confirmed Asset snapshot, in saved order. */
export function publicAssetImages(asset: Asset): { src: string }[] {
  if (asset.subtype !== "住宅物业") return [];
  return (asset.images || []).filter(item => validPropertyImage(item.dataUrl)).map(item => ({ src: item.dataUrl }));
}

export interface PublishedOfferingDisclosure {
  schemaVersion: typeof DISCLOSURE_SCHEMA;
  source: { publicationId: string; offeringId: string; assetId: string; assetVersion: number | null; instrumentId: string; instrumentVersion: string | null; confirmedAt: string; publishedAt: string };
  asset: { name: string; category: string; subtype: string; location: string | null; holder?: string | null; facts: ReturnType<typeof publicAssetFacts>; images: ReturnType<typeof publicAssetImages> };
  issuer: { legalName: string | null; jurisdiction: string | null; slug: string | null };
  right: { type: "股权" | "债权" | "收益参与权"; description: string | null; legalIssuer: string | null; responsibleParty?: string | null; underlyingDebtor?: string | null; contractFixedAnnualRatePercent?: number; tokenMapping: string | null; legalUnitsPerToken?: number; terms: { label: string; value: string }[];
    schedule?: { startDate: string | null; maturityDate: string | null; termArrangement: string | null; paymentFrequency: string | null; distributionFrequency: string | null; repayment: string | null; exitArrangement: string | null } };
  spv: null | { legalName: string; jurisdiction: string; role: string; roles?: string[]; assetRelationship: string; issuerRelationship: string; registrationNumber?: string };
  return: { kind: ReturnDisclosure["kind"]; minPercent?: number; maxPercent?: number; methodology?: Omit<Extract<ReturnDisclosure, { kind: "发行方预期年化收益率" | "发行方预期年化回报率" }>, "kind" | "minPercent" | "maxPercent">; warning: string };
  offering: { name: string; round: string; unitPriceU: number; minimumU: number | null; totalUnits: number; totalIssueAmountU: number; subscriptionStart: string; subscriptionEnd: string; summary: string | null;
    equity?: { transaction: "new_issue" | "existing_share_transfer"; sharesPerUnit: number; plannedShares: number; capitalBeforeShares: number; capitalAfterFullShares: number; proceedsTo: "发行企业" | "出售股东"; collectionWalletAddress: string } };
  risks: string[];
  documents: { id: string; name: string; category: string; version: number; status: "可引用"; visibility: "公开"; source: "Asset" | "Instrument" | "Offering" }[];
  channels: { v: true; mListingApproved: false };
  status: "Sandbox 已发布";
}

const termKeys: Record<string, [string, string][]> = {
  "股权": [["shareIssuer", "股份发行主体"], ["shareClass", "股份类别"], ["shareCount", "股份数量"], ["votingRights", "表决权"], ["dividendRights", "股息安排"], ["informationRights", "知情权"], ["preemptiveRights", "优先认购权"], ["lockTerms", "锁定期"], ["liquidationRights", "清算安排"], ["exitArrangement", "退出与锁定"], ["termArrangement", "权益期限"]],
  "债权": [["principal", "投资者名义本金"], ["debtor", "债务人"], ["interestMethod", "计息规则"], ["frequency", "付息周期"], ["repayment", "本金偿还"], ["maturityDate", "权益到期日"]],
  "收益参与权": [["revenueSource", "收益来源"], ["distributableBasis", "可分配收益口径"], ["participationRate", "参与比例"], ["frequency", "分配周期"], ["expiryArrangement", "退出安排"],["firstPeriodFrom","首个收益期间开始"],["firstPeriodTo","首个收益期间结束"],["firstPaymentDate","首次租金收益发放日期"],["paymentDateRule","后续发放规则"],["paymentDay","合同固定发放日"],["recordDateRule","权益登记日规则"],["allowFinalSettlement","到期后最后结算安排"]],
};
const termText = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : typeof value === "number" && Number.isFinite(value) ? String(value) : null;

export function buildPublishedOfferingDisclosure(publication: PublicationSnapshot): PublishedOfferingDisclosure {
  const snap = publication.confirmedOffering;
  if (publication.environment !== "Sandbox" || snap.disclosureSchemaVersion !== 2 || !snap.asset || !snap.instrument)
    throw new Error("仅能导出已发布且符合 V1.1 schema 的披露快照");
  const { asset, instrument, offeringTerms: off } = snap;
  if (v11InstrumentMissing(instrument, asset).length || v11DisclosureIssues({ disclosureSchemaVersion: 2, returnDisclosure: snap.returnDisclosure, riskDisclosure: off.riskDisclosure, price: off.price, disclosureFiles: snap.disclosureFiles }, instrument).length)
    throw new Error("固定披露快照未通过 V1.1 权益或文件复核");
  const directEquity = asset.subtype === "非上市企业普通股权" && asset.details?.equityMode === "直接持股";
  const sharesPerUnit = instrument.totalRights / instrument.tokenCap;
  if (directEquity && (!off.equity || instrument.spvMode !== "不涉及" || !Number.isSafeInteger(sharesPerUnit) || sharesPerUnit <= 0 || !Number.isSafeInteger(snap.equityCapitalBeforeShares) || Number(snap.equityCapitalBeforeShares) <= 0 || !/^0x[a-fA-F0-9]{40}$/.test(snap.walletAddress)))
    throw new Error("直接普通股披露缺少固定交易方式、股本或股份映射");
  const documents: PublishedOfferingDisclosure["documents"] = [];
  for (const [source, files] of [["Asset", asset.files], ["Instrument", instrument.files], ["Offering", snap.disclosureFiles]] as const)
    for (const file of files || []) if (authorizedPublicFile(file)) documents.push({ id: file.id, name: file.name, category: file.category, version: file.version!, status: "可引用", visibility: "公开", source });
  if (instrument.spvMode === "已有SPV" && instrument.spv)
    for (const file of [instrument.spv.registrationFile, instrument.spv.assetAuthorityFile, instrument.spv.rightsFile])
      if (authorizedPublicFile(file)) documents.push({ id: file.id, name: file.name, category: file.category, version: file.version!, status: "可引用", visibility: "公开", source: "Instrument" });
  if (!documents.some(doc => doc.source === "Instrument" && doc.category === "核心协议") || !documents.some(doc => doc.source === "Offering" && doc.category === "发行披露"))
    throw new Error("披露快照缺少授权公开的权益及发行文件");
  const expected = snap.returnDisclosure;
  const assetFacts = publicAssetFacts(asset);
  const reportedReturn: PublishedOfferingDisclosure["return"] = expected && expected.kind !== "未提供"
    ? { kind: expected.kind, minPercent: expected.minPercent, maxPercent: expected.maxPercent,
        methodology: { priceAtCalculation: expected.priceAtCalculation, calculatedAt: expected.calculatedAt, period: expected.period, incomeBasis: expected.incomeBasis, includesAppreciation: expected.includesAppreciation, ...(expected.calculationNotes ? { calculationNotes: expected.calculationNotes } : {}), assumptions: expected.calculationNotes || expected.assumptions, feesAndTaxes: expected.calculationNotes || expected.feesAndTaxes, evidence: expected.evidence, risks: expected.calculationNotes ? off.riskDisclosure || expected.risks : expected.risks },
        warning: "发行方预期测算，非承诺收益；实际收益以合法应付事件为准" }
    : { kind: "未提供", warning: directEquity ? "股息依有效分红决议，无固定收益" : "未提供发行方预期年化回报" };
  return {
    schemaVersion: DISCLOSURE_SCHEMA,
    source: { publicationId: publication.id, offeringId: publication.offeringId, assetId: asset.id, assetVersion: asset.version || null, instrumentId: instrument.id, instrumentVersion: instrument.version || null, confirmedAt: snap.confirmedAt, publishedAt: publication.publishedAt },
    asset: { name: asset.name, category: asset.category, subtype: asset.subtype, location: asset.location || null, holder: assetFacts.find(fact => fact.key === "owner" || fact.key === "creditor")?.value || null, facts: assetFacts, images: publicAssetImages(asset) },
    issuer: { legalName: snap.issuer?.legalName || null, jurisdiction: snap.issuer?.jurisdiction || null, slug: snap.issuer?.slug || null },
    right: { type: instrument.type, description: termText(instrument.terms?.rightsDescription), legalIssuer: termText(instrument.terms?.shareIssuer || instrument.terms?.responsibleParty), responsibleParty: termText(instrument.terms?.responsibleParty), underlyingDebtor: instrument.type === "债权" ? termText(instrument.terms?.debtor) : null, ...(instrument.type === "债权" ? { contractFixedAnnualRatePercent: Number(instrument.terms?.annualRate) } : {}), tokenMapping: termText(instrument.terms?.tokenLegalMapping), ...([2, 3].includes(instrument.mappingSchemaVersion || 0) ? { legalUnitsPerToken: instrument.legalUnitsPerToken } : {}), terms: (termKeys[instrument.type] || []).filter(([key]) => instrument.terms?.[key] !== undefined && instrument.terms[key] !== "").map(([key, label]) => ({ label: directEquity && key === "shareCount" ? "本权益授权股份上限" : label, value: String(instrument.terms![key]) })), schedule: {
      startDate: termText(instrument.terms?.startDate), maturityDate: termText(instrument.terms?.maturityDate),
      termArrangement: instrument.type === "股权" ? termText(instrument.terms?.termArrangement) : instrument.type === "债权" ? "固定期限" : null,
      paymentFrequency: instrument.type === "债权" ? termText(instrument.terms?.frequency) : null,
      distributionFrequency: instrument.type === "收益参与权" ? termText(instrument.terms?.frequency) : null,
      repayment: instrument.type === "债权" ? termText(instrument.terms?.repayment) : null,
      exitArrangement: instrument.type === "股权" ? termText(instrument.terms?.exitArrangement) : instrument.type === "收益参与权" ? termText(instrument.terms?.expiryArrangement) : null,
    } },
    spv: instrument.spvMode === "已有SPV" && instrument.spv ? { legalName: instrument.spv.legalName, jurisdiction: instrument.spv.jurisdiction, role: instrument.spv.role, roles: spvRoles(instrument.spv), assetRelationship: instrument.spv.assetRelationship, issuerRelationship: instrument.spv.issuerRelationship, ...(authorizedPublicFile(instrument.spv.registrationFile) ? { registrationNumber: instrument.spv.registrationNumber } : {}) } : null,
    return: reportedReturn,
    offering: { name: off.name, round: off.round, unitPriceU: off.price, minimumU: off.minimum || null, totalUnits: off.tokens, totalIssueAmountU: off.tokens * off.price, subscriptionStart: off.start, subscriptionEnd: off.end, summary: off.summary || null,
      ...(directEquity && off.equity ? { equity: { transaction: off.equity.transaction, sharesPerUnit, plannedShares: off.tokens * sharesPerUnit, capitalBeforeShares: snap.equityCapitalBeforeShares!, capitalAfterFullShares: snap.equityCapitalBeforeShares! + (off.equity.transaction === "new_issue" ? off.tokens * sharesPerUnit : 0), proceedsTo: "发行企业" as const, collectionWalletAddress: snap.walletAddress } } : {}) },
    risks: off.riskDisclosure ? [off.riskDisclosure] : [],
    documents,
    channels: { v: true, mListingApproved: false },
    status: "Sandbox 已发布",
  };
}
