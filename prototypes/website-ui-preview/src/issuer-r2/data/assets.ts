import { useSyncExternalStore } from 'react';

export const categoryGroups = [
  { name: '房地产', children: ['住宅', '写字楼', '商铺', '酒店', '工业园／仓储物流', '土地'] },
  { name: '金融资产', children: ['债券', '基金份额', '贷款债权', '应收账款'] },
  { name: '企业资产', children: ['企业股权', '项目公司股权'] },
  { name: '商品', children: ['金属商品', '能源商品', '农产品'] },
  { name: '基础设施', children: ['新能源设施', '数据中心／算力设施', '交通设施'] },
  { name: '自然资源', children: ['矿产权益', '碳资产'] },
  { name: '艺术与收藏', children: ['艺术品', '收藏品'] },
  { name: '其他资产', children: ['知识产权／版权', '设备资产'] },
] as const;
export const openSubtypes = ['住宅', '写字楼', '商铺', '工业园／仓储物流'] as const;
export type AssetSubtype = typeof openSubtypes[number];
export type ScanState = 'pending' | 'passed' | 'failed';
export type DocumentVersion = { id: string; version: number; name: string; size: number; mime: string; uploadedAt: string; uploadedBy: string; scan: ScanState };
export type DocumentRecord = { id: string; category: string; label: string; versions: DocumentVersion[]; currentVersionId: string };
export type AssetFields = {
  description: string; country: string; city: string; address: string; usage: string; usageOther: string;
  registeredOwner: string; rightNature: string; rightNatureOther: string; rightRegistration: string; issuerRelation: string; relationNote: string; operator: string;
  encumbrance: string; encumbranceNote: string; valuation: string; valuationDate: string; valuationBasis: string; valuer: string; valuationNote: string;
  residenceForm: string; residenceCount: string; propertyForm: string; buildingArea: string; rentableArea: string; occupancy: string;
};
export type AssetHistory = { version: number; at: string; subtype: string; name: string; fields: AssetFields; documents: DocumentRecord[]; status: 'draft' | 'ready' };
export type Asset = { id: string; tenant: string; number: string; category: '房地产'; subtype: AssetSubtype | ''; name: string; status: 'draft' | 'ready'; savedStep: number; fields: AssetFields; documents: DocumentRecord[]; version: number; updatedAt: string; history: AssetHistory[]; instrumentId: string | null };
export type Issue = { step: number; field: string; message: string };
export const emptyFields = (): AssetFields => ({ description: '', country: '', city: '', address: '', usage: '', usageOther: '', registeredOwner: '', rightNature: '', rightNatureOther: '', rightRegistration: '', issuerRelation: '', relationNote: '', operator: '', encumbrance: '', encumbranceNote: '', valuation: '', valuationDate: '', valuationBasis: '', valuer: '', valuationNote: '', residenceForm: '', residenceCount: '', propertyForm: '', buildingArea: '', rentableArea: '', occupancy: '' });
export const newAsset = (tenant: string): Asset => ({ id: crypto.randomUUID(), tenant, number: '', category: '房地产', subtype: '', name: '', status: 'draft', savedStep: 0, fields: emptyFields(), documents: [], version: 0, updatedAt: '', history: [], instrumentId: null });
export const currentDocument = (record: DocumentRecord) => record.versions.find(item => item.id === record.currentVersionId);
export const currentAssetDocument = (asset: Asset, category: string) => asset.documents.find(item => item.category === category);
const issue = (list: Issue[], step: number, field: string, message: string) => list.push({ step, field, message });
const positive = (value: string) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) > 0;
const percentage = (value: string) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100;
export function assetIssues(asset: Asset, ready: boolean): Issue[] {
  const f = asset.fields; const problems: Issue[] = [];
  if (!asset.subtype || !openSubtypes.includes(asset.subtype as AssetSubtype)) issue(problems, 0, '资产子类', '请选择已开放的房地产子类。');
  if (!asset.name.trim() || asset.name.trim().length > 120) issue(problems, 1, '资产名称', '资产名称须为 1～120 字。');
  for (const [field, value] of [['参考估值', f.valuation], ['建筑面积', f.buildingArea], ['可出租面积', f.rentableArea]] as const) if (value && !positive(value)) issue(problems, field === '参考估值' ? 2 : 3, field, '请输入大于 0 的数值。');
  if (f.rentableArea && f.buildingArea && positive(f.rentableArea) && positive(f.buildingArea) && Number(f.rentableArea) > Number(f.buildingArea)) issue(problems, 3, '可出租面积', '可出租面积不能超过建筑面积。');
  if (f.occupancy && !percentage(f.occupancy)) issue(problems, 3, '出租率', '出租率须在 0%～100% 之间。');
  if (f.residenceCount && (!Number.isSafeInteger(Number(f.residenceCount)) || Number(f.residenceCount) <= 0)) issue(problems, 3, '住宅套数', '请输入正整数。');
  if (f.valuationDate && (Number.isNaN(Date.parse(f.valuationDate)) || f.valuationDate > new Date().toISOString().slice(0, 10))) issue(problems, 2, '估值基准日期', '估值基准日期不能晚于今天。');
  if (!ready) return problems;
  for (const [field, value] of [['国家或地区', f.country], ['城市或行政区域', f.city], ['详细地址／地块位置', f.address], ['当前使用情况', f.usage]] as const) if (!value.trim()) issue(problems, 1, field, '请填写' + field + '。');
  if (f.usage === '其他' && !f.usageOther.trim()) issue(problems, 1, '使用情况说明', '选择“其他”时须说明使用情况。');
  for (const [field, value] of [['登记权利人', f.registeredOwner], ['权利性质', f.rightNature], ['与发行企业的关系', f.issuerRelation], ['抵押及其他权利限制', f.encumbrance], ['估值依据', f.valuationBasis]] as const) if (!value.trim()) issue(problems, 2, field, '请填写' + field + '。');
  if (f.rightNature === '其他' && !f.rightNatureOther.trim()) issue(problems, 2, '权利性质说明', '请说明其他权利的法律依据。');
  if (f.issuerRelation && f.issuerRelation !== '同一主体' && !f.relationNote.trim()) issue(problems, 2, '关系说明', '请说明权利人与发行企业的关系。');
  if (f.encumbrance === '尚未确认') issue(problems, 2, '抵押及其他权利限制', '请先核实权利限制情况。');
  if (f.encumbrance === '有' && !f.encumbranceNote.trim()) issue(problems, 2, '权利限制说明', '请说明已存在的权利限制。');
  if (!f.valuation || !positive(f.valuation)) issue(problems, 2, '参考估值', '请填写大于 0 的参考估值。');
  if (!f.valuationDate) issue(problems, 2, '估值基准日期', '请选择估值基准日期。');
  if (f.valuationBasis === '第三方评估' && !f.valuer.trim()) issue(problems, 2, '评估机构', '请填写评估机构。');
  if (f.valuationBasis === '其他可核验依据' && !f.valuationNote.trim()) issue(problems, 2, '估值说明', '请说明估值依据。');
  const requiredDocs = [['ownership', '资产权属证明'], ['valuation', '资产估值依据文件'], ...(f.encumbrance === '有' ? [['encumbrance', '抵押／权利限制证明']] : [])];
  for (const [category, label] of requiredDocs) { const record = currentAssetDocument(asset, category); const version = record && currentDocument(record); if (!version) issue(problems, 2, label, '请上传' + label + '。'); else if (version.scan !== 'passed') issue(problems, 2, label, label + (version.scan === 'pending' ? '仍待安全扫描。' : '安全扫描未通过，请更换文件。')); }
  if (!f.buildingArea || !positive(f.buildingArea)) issue(problems, 3, '建筑面积', '请填写大于 0 的建筑面积。');
  if (asset.subtype === '住宅') { if (!f.residenceForm) issue(problems, 3, '住宅形态', '请选择住宅形态。'); if (f.residenceForm === '住宅社区' && !f.residenceCount) issue(problems, 3, '住宅套数', '多套住宅须填写套数。'); }
  if (asset.subtype === '商铺' && !f.propertyForm) issue(problems, 3, '商铺形态', '请选择商铺形态。');
  if (asset.subtype === '工业园／仓储物流' && !f.propertyForm) issue(problems, 3, '物业形态', '请选择物业形态。');
  return problems;
}
const key = 'wdex-issuer-r2-assets-v1';
const load = (): Record<string, Asset[]> => { try { return JSON.parse(sessionStorage.getItem(key) || '{}') as Record<string, Asset[]>; } catch { return {}; } };
let records = load(); const listeners = new Set<() => void>(); const emptyAssets: Asset[] = [];
const emit = (tenant: string, assets: Asset[]) => { records = { ...records, [tenant]: assets }; sessionStorage.setItem(key, JSON.stringify(records)); listeners.forEach(listener => listener()); };
export const listAssets = (tenant: string) => records[tenant] || emptyAssets;
export const useAssets = (tenant: string) => useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => listAssets(tenant));
export const getAsset = (tenant: string, id: string) => listAssets(tenant).find(asset => asset.id === id);
export function saveAsset(tenant: string, input: Asset): { asset?: Asset; error?: string } {
  if (!tenant || input.tenant !== tenant) return { error: '企业关联无效。' };
  const problems = assetIssues(input, false); if (problems.length) return { error: problems[0].message };
  const items = listAssets(tenant); const existing = items.find(item => item.id === input.id);
  if (existing && existing.subtype !== input.subtype && (existing.status === 'ready' || existing.instrumentId)) return { error: '此资产已资料完备或被权益结构引用，不能直接切换类别。' };
  const at = new Date().toISOString(); const version = (existing?.version || 0) + 1;
  const number = existing?.number || 'AST-' + new Date().getFullYear() + '-' + String(items.length + 1).padStart(4, '0');
  const history = existing ? [...existing.history, { version: existing.version, at: existing.updatedAt, subtype: existing.subtype, name: existing.name, fields: structuredClone(existing.fields), documents: structuredClone(existing.documents), status: existing.status } as AssetHistory] : [];
  const asset: Asset = { ...input, name: input.name.trim(), number, version, updatedAt: at, status: existing?.status === 'ready' && JSON.stringify({ name: existing.name, fields: existing.fields, documents: existing.documents }) === JSON.stringify({ name: input.name.trim(), fields: input.fields, documents: input.documents }) ? 'ready' : 'draft', history, instrumentId: existing?.instrumentId || null };
  emit(tenant, existing ? items.map(item => item.id === asset.id ? asset : item) : [...items, asset]);
  return { asset };
}
export function markAssetReady(tenant: string, id: string): Issue[] {
  const asset = getAsset(tenant, id); if (!asset) return [{ step: 0, field: '资产', message: '资产不存在或无权访问。' }];
  const problems = assetIssues(asset, true); if (problems.length) return problems;
  emit(tenant, listAssets(tenant).map(item => item.id === id ? { ...item, status: 'ready' } : item)); return [];
}
export function attachInstrument(tenant: string, assetId: string, instrumentId: string): boolean {
  const asset = getAsset(tenant, assetId); if (!asset || (asset.instrumentId && asset.instrumentId !== instrumentId)) return false;
  emit(tenant, listAssets(tenant).map(item => item.id === assetId ? { ...item, instrumentId } : item)); return true;
}
export function setAssetScan(tenant: string, id: string, scan: ScanState): boolean {
  const asset = getAsset(tenant, id); if (!asset) return false;
  const documents = asset.documents.map(record => ({ ...record, versions: record.versions.map(version => version.id === record.currentVersionId && version.scan === 'pending' ? { ...version, scan } : version) }));
  const changed = JSON.stringify(documents) !== JSON.stringify(asset.documents);
  if (!changed) return false;
  emit(tenant, listAssets(tenant).map(item => item.id === id ? { ...item, documents, status: 'draft' } : item)); return true;
}
const dbName = 'wdex-issuer-r2-documents';
const openDb = (): Promise<IDBDatabase> => new Promise((resolve, reject) => { const request = indexedDB.open(dbName, 1); request.onupgradeneeded = () => request.result.createObjectStore('files'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
export async function storeDocument(file: File, uploader: string, formats: 'proof' | 'image' | 'video' = 'proof'): Promise<DocumentVersion> {
  const allowed = formats === 'image' ? ['image/jpeg', 'image/png'] : formats === 'video' ? ['video/mp4'] : ['application/pdf', 'image/jpeg', 'image/png'];
  if (!allowed.includes(file.type) || !file.size || file.size > 20 * 1024 * 1024) throw Error('文件格式不符或超过 20MB，请选择有效文件。');
  const version: DocumentVersion = { id: crypto.randomUUID(), version: 1, name: file.name, size: file.size, mime: file.type, uploadedAt: new Date().toISOString(), uploadedBy: uploader, scan: 'pending' };
  const db = await openDb(); await new Promise<void>((resolve, reject) => { const tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(file, version.id); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); db.close(); return version;
}
export async function readDocument(versionId: string): Promise<File | null> { const db = await openDb(); const file = await new Promise<File | null>((resolve, reject) => { const request = db.transaction('files', 'readonly').objectStore('files').get(versionId); request.onsuccess = () => resolve(request.result as File || null); request.onerror = () => reject(request.error); }); db.close(); return file; }
export function appendDocument(documents: DocumentRecord[], category: string, label: string, next: DocumentVersion): DocumentRecord[] {
  const existing = category === 'other' ? documents.find(item => item.category === 'other' && item.label === label) : documents.find(item => item.category === category);
  if (!existing) return [...documents, { id: crypto.randomUUID(), category, label, versions: [next], currentVersionId: next.id }];
  const version = { ...next, version: existing.versions.length + 1 };
  return documents.map(item => item.id === existing.id ? { ...item, versions: [...item.versions, version], currentVersionId: version.id } : item);
}
export function canEditRecords(kyb: string, plan: string) { return kyb === 'approved' && plan !== 'downgraded' && plan !== 'grace'; }
