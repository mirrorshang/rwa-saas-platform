import { useSyncExternalStore } from 'react';
import { getAsset, currentDocument, canEditRecords, type DocumentRecord, type Issue, type ScanState } from './assets';
import { getInstrument, instrumentReadyForNextStep, exactSplit, type FileReference } from './instruments';
import { readBusiness, walletAddressPattern } from './business';
import { readPreview } from './preview';

export type Offering = {
  id: string; tenant: string; assetId: string; instrumentId: string; instrumentVersion: number; projectId: string;
  instrumentSnapshot: { name: string; type: string; rights: string; totalTokens: string; perToken: string };
  status: 'draft'; version: number; updatedAt: string;
  name: string; investorSummary: string; tokenCount: string; priceU: string; minimumU: string;
  startAt: string; endAt: string; timeZone: string; investorTypes: ('individual' | 'institution')[];
  regions: string; kycRequirement: string; lockMode: 'none' | 'fixed'; lockDays: string;
  beneficiaryWalletId: string; documents: DocumentRecord[]; assetReferences: FileReference[]; instrumentReferences: FileReference[];
  reviewedSourceVersions?: Record<string, string>;
};

const key = 'wdex-issuer-r2-offerings-v1';
const load = (): Record<string, Offering[]> => { try { return JSON.parse(sessionStorage.getItem(key) || '{}') as Record<string, Offering[]>; } catch { return {}; } };
let records = load();
const listeners = new Set<() => void>();
const empty: Offering[] = [];
const emit = (tenant: string, next: Offering[]) => { records = { ...records, [tenant]: next }; sessionStorage.setItem(key, JSON.stringify(records)); listeners.forEach(listener => listener()); };
export const listOfferings = (tenant: string) => records[tenant] || empty;
export const useOfferings = (tenant: string) => useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => listOfferings(tenant));
export const getOffering = (tenant: string, id: string) => listOfferings(tenant).find(item => item.id === id);

export function createOffering(tenant: string, assetId: string, kyb: string, plan: string): { item?: Offering; error?: string } {
  const account = readPreview();
  if (!tenant || account.session !== tenant || account.kyb !== kyb || readBusiness(tenant).subscription.status !== plan || !canEditRecords(kyb, plan)) return { error: '当前企业状态不允许新建发行方案。' };
  const asset = getAsset(tenant, assetId);
  const instrument = getInstrument(tenant, assetId);
  if (!asset || asset.tenant !== tenant) return { error: '资产不存在或无权访问。' };
  if (!instrument || instrument.tenant !== tenant || instrument.assetId !== asset.id || !instrumentReadyForNextStep(instrument)) return { error: '请先完成当前权益结构的资料检查。' };
  const items = listOfferings(tenant).filter(item => item.assetId === assetId);
  const item: Offering = {
    id: crypto.randomUUID(), tenant, assetId, instrumentId: instrument.id, instrumentVersion: instrument.version,
    projectId: 'PRJ-' + asset.id,
    instrumentSnapshot: { name: instrument.name, type: instrument.type, rights: instrument.fields.rights, totalTokens: instrument.tokenCount, perToken: exactSplit(instrument.totalRights, instrument.tokenCount, instrument.type).value || '' },
    status: 'draft', version: 1, updatedAt: new Date().toISOString(),
    name: asset.name + ' 第 ' + (items.length + 1) + ' 期', investorSummary: '', tokenCount: '', priceU: '', minimumU: '',
    startAt: '', endAt: '', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai',
    investorTypes: [], regions: '', kycRequirement: '', lockMode: 'none', lockDays: '', beneficiaryWalletId: '',
    documents: [],
    assetReferences: asset.documents.flatMap(record => { const version = currentDocument(record); return version?.scan === 'passed' ? [{ fileId: record.id, versionId: version.id, label: record.label }] : []; }),
    instrumentReferences: instrument.documents.flatMap(record => { const version = currentDocument(record); return version?.scan === 'passed' ? [{ fileId: record.id, versionId: version.id, label: record.label }] : []; }),
    reviewedSourceVersions: Object.fromEntries([...asset.documents.map(record => ['asset:' + record.id, record.currentVersionId]), ...instrument.documents.map(record => ['instrument:' + record.id, record.currentVersionId])]),
  };
  emit(tenant, [...listOfferings(tenant), item]);
  return { item };
}

export function saveOffering(tenant: string, input: Offering, kyb: string, plan: string): { item?: Offering; error?: string } {
  const account = readPreview();
  if (!tenant || account.session !== tenant || account.kyb !== kyb || readBusiness(tenant).subscription.status !== plan || !canEditRecords(kyb, plan) || input.tenant !== tenant) return { error: '当前企业状态不允许修改发行方案。' };
  const current = getOffering(tenant, input.id);
  if (!current || current.assetId !== input.assetId || current.instrumentId !== input.instrumentId || current.instrumentVersion !== input.instrumentVersion || current.status !== 'draft') return { error: '发行方案关联或状态已改变，请刷新后重试。' };
  const asset = getAsset(tenant, current.assetId);
  const instrument = getInstrument(tenant, current.assetId);
  if (!asset || asset.tenant !== tenant || !instrument || instrument.id !== current.instrumentId) return { error: '关联资产或权益结构不可用。' };
  if (input.assetReferences.some(ref => !asset.documents.some(doc => doc.id === ref.fileId && doc.versions.some(version => version.id === ref.versionId))) || input.instrumentReferences.some(ref => !instrument.documents.some(doc => doc.id === ref.fileId && doc.versions.some(version => version.id === ref.versionId)))) return { error: '固定文件版本无效或不属于当前企业。' };
  if (input.beneficiaryWalletId && !eligibleWallets(tenant).some(wallet => wallet.id === input.beneficiaryWalletId)) return { error: '所选企业收款钱包尚未通过验证或已失效。' };
  const item = { ...input, tenant, assetId: current.assetId, instrumentId: current.instrumentId, instrumentVersion: current.instrumentVersion, instrumentSnapshot: current.instrumentSnapshot, reviewedSourceVersions: current.reviewedSourceVersions, projectId: current.projectId, status: 'draft' as const, version: current.version + 1, updatedAt: new Date().toISOString() };
  emit(tenant, listOfferings(tenant).map(old => old.id === item.id ? item : old));
  return { item };
}

export function setOfferingScan(tenant: string, id: string, scan: ScanState): boolean {
  const item = getOffering(tenant, id); if (!item) return false;
  const documents = item.documents.map(record => ({ ...record, versions: record.versions.map(version => version.id === record.currentVersionId && version.scan === 'pending' ? { ...version, scan } : version) }));
  if (JSON.stringify(documents) === JSON.stringify(item.documents)) return false;
  emit(tenant, listOfferings(tenant).map(old => old.id === id ? { ...old, documents, version: old.version + 1, updatedAt: new Date().toISOString() } : old)); return true;
}

export function affectedOfferingReferences(item: Offering) {
  const asset = getAsset(item.tenant, item.assetId);
  const instrument = getInstrument(item.tenant, item.assetId);
  return ([...item.assetReferences.map(ref => ({ kind: 'asset' as const, ref, documents: asset?.documents || [] })), ...item.instrumentReferences.map(ref => ({ kind: 'instrument' as const, ref, documents: instrument?.documents || [] }))]).flatMap(({ kind, ref, documents }) => {
    const record = documents.find(doc => doc.id === ref.fileId);
    const reviewed = item.reviewedSourceVersions?.[kind + ':' + ref.fileId] || ref.versionId;
    return record && record.currentVersionId !== reviewed ? [{ kind, fileId: ref.fileId, label: ref.label, fixedVersion: record.versions.find(version => version.id === ref.versionId)?.version ?? null, currentVersion: currentDocument(record)?.version ?? null, currentScan: currentDocument(record)?.scan ?? null }] : [];
  });
}
export function reviewOfferingReferences(tenant: string, id: string, kyb: string, plan: string): string | null {
  const account = readPreview(); const item = getOffering(tenant, id);
  if (!item || account.session !== tenant || account.kyb !== kyb || readBusiness(tenant).subscription.status !== plan || !canEditRecords(kyb, plan)) return '当前状态不允许复核发行方案。';
  const asset = getAsset(tenant, item.assetId); const instrument = getInstrument(tenant, item.assetId);
  if (!asset || !instrument) return '关联资料不可用。';
  const pairs = [...item.assetReferences.map(ref => ({ kind: 'asset', ref, documents: asset.documents })), ...item.instrumentReferences.map(ref => ({ kind: 'instrument', ref, documents: instrument.documents }))];
  for (const { ref, documents } of pairs) { const record = documents.find(doc => doc.id === ref.fileId); const fixed = record?.versions.find(version => version.id === ref.versionId); const current = record && currentDocument(record); if (!fixed || fixed.scan !== 'passed' || !current || current.scan !== 'passed') return '固定引用或当前文件版本尚未通过检查。'; }
  const reviewedSourceVersions = Object.fromEntries(pairs.map(({ kind, ref, documents }) => [kind + ':' + ref.fileId, documents.find(doc => doc.id === ref.fileId)?.currentVersionId || ref.versionId]));
  emit(tenant, listOfferings(tenant).map(old => old.id === id ? { ...old, reviewedSourceVersions, version: old.version + 1, updatedAt: new Date().toISOString() } : old)); return null;
}

export function eligibleWallets(tenant: string) {
  const business = readBusiness(tenant);
  return [
    ...(business.mpcStatus === 'ready' && business.mpcAddress && walletAddressPattern.test(business.mpcAddress) ? [{ id: 'mpc', name: '企业 MPC 钱包', address: business.mpcAddress }] : []),
    ...business.ownWallets.filter(wallet => wallet.status === 'verified' && walletAddressPattern.test(wallet.address)).map(wallet => ({ id: wallet.id, name: wallet.name || '自有钱包', address: wallet.address })),
  ];
}

const decimal = (value: string) => /^\d+(?:\.\d+)?$/.test(value.trim()) && Number.isFinite(Number(value)) && Number(value) > 0;
export function moneyProduct(a: string, b: string): string | null {
  if (!/^\d+$/.test(a.trim()) || !decimal(b)) return null;
  const [whole, fraction = ''] = b.trim().split('.');
  const product = BigInt(a.trim()) * BigInt(whole + fraction);
  const raw = product.toString().padStart(fraction.length + 1, '0');
  const decimalPart = fraction.length ? raw.slice(-fraction.length).replace(/0+$/, '') : '';
  return decimalPart ? raw.slice(0, -fraction.length) + '.' + decimalPart : fraction.length ? raw.slice(0, -fraction.length) : raw;
}
export function minimumPurchase(minimum: string, price: string): { tokens: string; payable: string } | null {
  if (!decimal(minimum) || !decimal(price)) return null;
  minimum = minimum.trim(); price = price.trim();
  const scale = Math.max(minimum.split('.')[1]?.length || 0, price.split('.')[1]?.length || 0);
  const scaled = (value: string) => { const [whole, fraction = ''] = value.split('.'); return BigInt(whole + fraction.padEnd(scale, '0')); };
  const min = scaled(minimum); const unit = scaled(price);
  const tokens = (min + unit - 1n) / unit;
  return { tokens: tokens.toString(), payable: moneyProduct(tokens.toString(), price) || '' };
}

const problem = (issues: Issue[], step: number, field: string, message: string) => issues.push({ step, field, message });
export function offeringIssues(item: Offering): Issue[] {
  const issues: Issue[] = [];
  const asset = getAsset(item.tenant, item.assetId);
  const instrument = getInstrument(item.tenant, item.assetId);
  if (!asset || asset.status !== 'ready') problem(issues, 2, '资产资料', '关联资产资料尚未完备。');
  if (!instrument || instrument.id !== item.instrumentId || instrument.version !== item.instrumentVersion || !instrumentReadyForNextStep(instrument)) problem(issues, 2, '权益结构', '关联权益结构已变化或需重新完成资料检查。');
  if (!item.name.trim()) problem(issues, 0, '发行名称', '请填写发行名称。');
  if (!item.investorSummary.trim()) problem(issues, 0, '投资者简介', '请填写投资者展示简介。');
  if (!/^\d+$/.test(item.tokenCount.trim()) || BigInt(item.tokenCount || '0') <= 0n) problem(issues, 0, '本期 Token 份数', '请输入大于 0 的整数份数。');
  else if (instrument && BigInt(item.tokenCount) > BigInt(/^\d+$/.test(instrument.tokenCount) ? instrument.tokenCount : '0')) problem(issues, 0, '本期 Token 份数', '本期份数超过当前权益结构可用份数。');
  if (!decimal(item.priceU)) problem(issues, 0, '每 Token 价格', '请输入大于 0 的有效价格。');
  if (!decimal(item.minimumU)) problem(issues, 0, '最低认购金额', '请输入大于 0 的有效金额。');
  const minimum = minimumPurchase(item.minimumU, item.priceU);
  if (minimum && /^\d+$/.test(item.tokenCount) && BigInt(minimum.tokens) > BigInt(item.tokenCount)) problem(issues, 0, '最低认购金额', '最低认购金额超过本期最高可认购金额。');
  if (!item.startAt || !item.endAt || !item.timeZone || Number.isNaN(Date.parse(item.startAt)) || Number.isNaN(Date.parse(item.endAt)) || Date.parse(item.startAt) >= Date.parse(item.endAt)) problem(issues, 0, '认购时间', '请选择有效的认购起止时间，开始时间须早于结束时间。');
  if (!item.investorTypes.length) problem(issues, 1, '投资者类型', '请选择个人或机构投资者。');
  if (!item.regions.trim()) problem(issues, 1, '适用地区', '请填写适用地区；实际地区合法性仍须独立审核。');
  if (!item.kycRequirement.trim()) problem(issues, 1, 'KYC 要求', '请说明适用的投资者身份核验要求。');
  if (item.lockMode === 'fixed' && (!/^\d+$/.test(item.lockDays) || BigInt(item.lockDays || '0') <= 0n)) problem(issues, 1, '锁仓天数', '请输入大于 0 的整数天数。');
  if (!item.beneficiaryWalletId || !eligibleWallets(item.tenant).some(wallet => wallet.id === item.beneficiaryWalletId)) problem(issues, 2, '企业收款钱包', '请选择本企业已验证且可用的钱包。');
  for (const [category, label] of [['agreement', '认购协议'], ['risk', '风险披露']] as const) {
    const doc = item.documents.find(record => record.category === category); const version = doc && currentDocument(doc);
    if (!version) problem(issues, 2, label, '请上传' + label + '。');
    else if (version.scan !== 'passed') problem(issues, 2, label, version.scan === 'pending' ? label + '待安全扫描。' : label + '扫描失败，请更换文件。');
  }
  for (const ref of item.assetReferences) { const doc = asset?.documents.find(record => record.id === ref.fileId); const version = doc?.versions.find(value => value.id === ref.versionId); if (!version || version.scan !== 'passed') problem(issues, 2, ref.label, '资产固定引用文件不可用。'); }
  for (const ref of item.instrumentReferences) { const doc = instrument?.documents.find(record => record.id === ref.fileId); const version = doc?.versions.find(value => value.id === ref.versionId); if (!version || version.scan !== 'passed') problem(issues, 2, ref.label, '权益固定引用文件不可用。'); }
  for (const ref of affectedOfferingReferences(item)) problem(issues, 2, ref.label, ref.label + '已换版，请确认固定引用并重新检查。');
  return issues;
}
export function inheritedRights(item: Offering) {
  return item.instrumentSnapshot;
}
