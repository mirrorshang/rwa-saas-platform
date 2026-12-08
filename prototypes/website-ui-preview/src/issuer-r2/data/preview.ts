import { useSyncExternalStore } from 'react';
import { activateMpc, clearBusiness, ensureBusiness } from './business';

// R2 preview only. This namespace is never read by the historical Issuer.
const key = 'wdex-issuer-r2-preview-v1';
export type CodeResult = 'ok' | 'wrong' | 'expired' | 'used' | 'network';
export type MailResult = 'ok' | 'rate' | 'unavailable' | 'network';
type Account = { email: string; termsVersion: string; acceptedAt: string };
export type KybFile = { id: string; category: 'registration' | 'license' | 'control' | 'authorization' | 'regulatory' | 'other'; name: string; size: number; type: string; uploadedAt: string; scan: 'passed' | 'failed'; version: number; preview?: string };
export type Owner = { name: string; role: string; relation: string; share: string; note: string };
export type Representative = { name: string; title: string; authority: 'registry' | 'special' | ''; registryVerifiable: boolean };
export type Manager = { name: string; title: string };
export type KybDraft = {
  legalName: string; entityType: string; country: string; registrationNumber: string; address: string; website: string;
  files: KybFile[]; owners: Owner[]; contactName: string; contactRole: string; contactEmail: string; declaration: boolean; supplement: string;
  schemaVersion: 3; entityTypeOther: string; industry: string; industryOther: string; businessSummary: string;
  regulated: '' | 'yes' | 'no' | 'uncertain'; licenseStatus: string; regulator: string; licenseNumber: string;
  representatives: Representative[]; uboPath: '' | 'shareholding' | 'other' | 'unidentified'; uboReason: string; managers: Manager[];
  contactPhone: string; contactReuse: string; controlEvidence: 'registry' | 'file' | ''; licenseEvidence: 'registry' | 'file' | '';
  authorizedDeclaration: boolean;
};
export const emptyOwner = (): Owner => ({ name: '', role: '', relation: '', share: '', note: '' });
export const emptyDraft = (email = ''): KybDraft => ({ legalName: '', entityType: '', country: '', registrationNumber: '', address: '', website: '', files: [], owners: [emptyOwner()], contactName: '', contactRole: '', contactEmail: email, declaration: false, supplement: '', schemaVersion: 3, entityTypeOther: '', industry: '', industryOther: '', businessSummary: '', regulated: '', licenseStatus: '', regulator: '', licenseNumber: '', representatives: [{ name: '', title: '', authority: '', registryVerifiable: true }], uboPath: '', uboReason: '', managers: [{ name: '', title: '' }], contactPhone: '', contactReuse: '', controlEvidence: '', licenseEvidence: '', authorizedDeclaration: false });
// Upgrade only editable drafts. Submitted snapshots remain the exact historical JSON.
export const upgradeKybDraft = (source: Partial<KybDraft> | null | undefined, email = ''): KybDraft => {
  const base = emptyDraft(email);
  if (!source) return base;
  const legacy = source.schemaVersion !== 3;
  const entityType = source.entityType === '有限公司' ? '有限责任公司' : source.entityType === '股份公司' ? '股份有限公司' : source.entityType;
  const owners = Array.isArray(source.owners) && source.owners.length ? source.owners : base.owners;
  const inferredPath = owners.some(item => item.relation === '其他控制') ? 'other' : owners.some(item => item.name) ? 'shareholding' : '';
  return { ...base, ...source, schemaVersion: 3, entityType: entityType || '', files: Array.isArray(source.files) ? source.files : [], owners,
    representatives: Array.isArray(source.representatives) && source.representatives.length ? source.representatives : base.representatives,
    managers: Array.isArray(source.managers) && source.managers.length ? source.managers : base.managers,
    uboPath: source.uboPath || (legacy ? inferredPath : ''),
    contactEmail: source.contactEmail || email,
    declaration: legacy ? false : Boolean(source.declaration), authorizedDeclaration: legacy ? false : Boolean(source.authorizedDeclaration),
  };
};
export type KybStatus = 'none' | 'draft' | 'submitted' | 'reviewing' | 'supplement' | 'approved' | 'rejected';
type Submission = { id: string; version: number; submittedAt: string; snapshot: KybDraft; operator?: string; auditEvent?: string; schemaVersion?: number };
type ReviewEvent = { version: number; status: KybStatus; note: string; at?: string };
type Workspace = { kyb: KybStatus; draft: KybDraft; submissions: Submission[]; reviewNote: string; reviewHistory?: ReviewEvent[]; supplementGroups?: number[]; freeActive: boolean; mpcAddress: string | null };
type State = {
  accounts: Account[];
  session: string | null;
  pending: { email: string; issuedAt: number; used: boolean } | null;
  scenario: 'new' | 'existing' | 'restricted';
  mail: MailResult;
  code: CodeResult;
  fileScan: 'passed' | 'failed';
  kyb: KybStatus;
  draft: KybDraft;
  submissions: Submission[];
  reviewNote: string;
  reviewHistory?: ReviewEvent[];
  supplementGroups?: number[];
  freeActive: boolean;
  mpcAddress: string | null;
  workspaces: Record<string, Workspace>;
};
const emptyWorkspace = (email = ''): Workspace => ({ kyb: 'none', draft: emptyDraft(email), submissions: [], reviewNote: '', reviewHistory: [], supplementGroups: [], freeActive: false, mpcAddress: null });
const workspaceOf = (value: State): Workspace => ({ kyb: value.kyb, draft: value.draft, submissions: value.submissions, reviewNote: value.reviewNote, reviewHistory: value.reviewHistory, supplementGroups: value.supplementGroups, freeActive: value.freeActive, mpcAddress: value.mpcAddress });
const initial = (): State => ({ accounts: [], session: null, pending: null, scenario: 'new', mail: 'ok', code: 'ok', fileScan: 'passed', ...emptyWorkspace(), workspaces: {} });
function load(): State {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null') as Partial<State> | null;
    if (!value?.accounts || !Array.isArray(value.accounts)) return initial();
    const loaded = { ...initial(), ...value };
    loaded.workspaces = Object.fromEntries(Object.entries(loaded.workspaces || {}).map(([email, workspace]) => [email, { ...workspace, draft: upgradeKybDraft(workspace.draft, email) }]));
    loaded.draft = upgradeKybDraft(loaded.draft, loaded.session || '');
    if (loaded.session && !loaded.workspaces[loaded.session]) loaded.workspaces[loaded.session] = workspaceOf(loaded);
    return loaded;
  } catch { return initial(); }
}
let state = load();
const listeners = new Set<() => void>();
const emit = (next: State) => {
  const workspaces = { ...state.workspaces };
  if (next.session) workspaces[next.session] = workspaceOf(next);
  else if (state.session) workspaces[state.session] = workspaceOf(state);
  state = { ...next, workspaces };
  sessionStorage.setItem(key, JSON.stringify(state));
  listeners.forEach(fn => fn());
};
export const readPreview = () => state;
export const usePreview = () => useSyncExternalStore(fn => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => state);
export const updatePreview = (changes: Partial<State>) => emit({ ...state, ...changes });
const clearKybFiles = () => { try { indexedDB.deleteDatabase('wdex-issuer-r2-kyb-files'); } catch { /* private browser mode */ } };
export const resetPreview = () => { clearKybFiles(); clearBusiness(); state = initial(); sessionStorage.setItem(key, JSON.stringify(state)); listeners.forEach(fn => fn()); };
export const resetKyb = () => { if (state.session) clearBusiness(state.session); emit({ ...state, ...emptyWorkspace(state.session || '') }); };
export const saveKybDraft = (draft: KybDraft) => {
  if (state.kyb === 'approved' || state.kyb === 'submitted' || state.kyb === 'reviewing') return;
  emit({ ...state, draft, kyb: state.kyb === 'supplement' ? 'supplement' : 'draft' });
};
export const reopenKyb = () => {
  if (state.kyb !== 'rejected') return false;
  const history = state.reviewHistory?.length ? state.reviewHistory : state.reviewNote ? [{ version: state.submissions.length, status: 'rejected' as KybStatus, note: state.reviewNote }] : [];
  emit({ ...state, kyb: 'draft', reviewNote: '', reviewHistory: history, draft: { ...state.draft, declaration: false, authorizedDeclaration: false } });
  return true;
};
export const duplicateTenant = (draft: KybDraft) => Object.entries(state.workspaces).some(([email, workspace]) =>
  email !== state.session && workspace.submissions.length > 0 && workspace.draft.country === draft.country &&
  workspace.draft.registrationNumber.trim().toLowerCase() === draft.registrationNumber.trim().toLowerCase());
export const submitKyb = (draft: KybDraft) => {
  if (state.kyb === 'submitted' || state.kyb === 'reviewing' || state.kyb === 'approved') return false;
  const version = state.submissions.length + 1;
  const submission: Submission = { id: state.submissions[0]?.id || 'KYB-' + Date.now().toString(36).toUpperCase(), version, submittedAt: new Date().toISOString(), snapshot: structuredClone(draft), operator: state.session || undefined, auditEvent: 'submitted', schemaVersion: 3 };
  emit({ ...state, draft, submissions: [...state.submissions, submission], kyb: 'submitted', reviewNote: '' });
  return true;
};
const createDemoAddress = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return '0x' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
};
export const setKybReview = (status: KybStatus, note = '', supplementGroups: number[] = [3]) => {
  if (status !== 'none' && status !== 'draft' && !state.submissions.length) return false;
  if (['approved', 'rejected'].includes(state.kyb) && status !== state.kyb) return false;
  if (state.kyb === 'supplement' && status !== 'supplement') return false;
  const reviewHistory = [...(state.reviewHistory || []), { version: state.submissions.length, status, note, at: new Date().toISOString() }];
  if (status === 'approved') {
    const address = state.mpcAddress || createDemoAddress();
    emit({ ...state, kyb: status, reviewNote: note, reviewHistory, freeActive: true, mpcAddress: address });
    if (state.session) activateMpc(state.session, address);
  } else emit({ ...state, kyb: status, reviewNote: note, reviewHistory, supplementGroups: status === 'supplement' ? supplementGroups : [], freeActive: false, mpcAddress: null });
  return true;
};
const storeScenarioDocument = (id: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 560;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('无法生成资料文件');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#192b39';
  context.font = 'bold 32px sans-serif';
  context.fillText('企业注册证明', 70, 110);
  context.font = '24px sans-serif';
  context.fillText('企业名称：示例资产管理有限公司', 70, 200);
  context.fillText('注册编号：91310000MA1K000000', 70, 260);
  context.fillText('仅供测试环境流程演示', 70, 360);
  const bytes = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), char => char.charCodeAt(0));
  const file = new File([bytes], '企业注册证明.png', { type: 'image/png' });
  const request = indexedDB.open('wdex-issuer-r2-kyb-files', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('files');
  request.onsuccess = () => {
    const database = request.result;
    const transaction = database.transaction('files', 'readwrite');
    transaction.objectStore('files').put(file, id);
    transaction.oncomplete = () => database.close();
  };
  return file;
};
export const generateKybScenario = (status: KybStatus = 'draft', path: KybDraft['uboPath'] = 'shareholding') => {
  if (!state.session) return false;
  if (state.submissions.length || state.kyb === 'approved') return false;
  clearBusiness(state.session);
  const fileId = crypto.randomUUID();
  const documentFile = storeScenarioDocument(fileId);
  const draft: KybDraft = { ...emptyDraft(state.session),
    legalName: '示例资产管理有限公司', entityType: '有限责任公司', country: 'CN', registrationNumber: '91310000MA1K000000',
    address: '示例市发展大道 88 号', website: 'https://example.com', industry: '金融与投资管理', businessSummary: '提供资产管理与咨询服务。', regulated: 'no',
    files: [{ id: fileId, category: 'registration', name: documentFile.name, size: documentFile.size, type: documentFile.type, uploadedAt: new Date().toISOString(), scan: 'passed', version: 1 }],
    representatives: [{ name: '王示例', title: '执行董事', authority: 'registry', registryVerifiable: true }],
    uboPath: path, owners: path === 'unidentified' ? [] : path === 'other' ? [{ name: '王示例', role: '实际控制人', relation: '其他控制', share: '', note: '通过协议控制企业经营决策。' }] : [{ name: '王示例', role: '受益所有人', relation: '直接持股', share: '60', note: '' }],
    uboReason: path === 'unidentified' ? '股权分散，无法识别自然人最终受益所有人。' : '', managers: [{ name: '王示例', title: '总经理' }],
    contactName: '王示例', contactRole: '业务联系人', contactEmail: state.session, contactReuse: 'representative:0',
    controlEvidence: 'registry', declaration: true, authorizedDeclaration: true,
  };
  emit({ ...state, draft, kyb: 'draft', submissions: [], reviewNote: '', freeActive: false, mpcAddress: null });
  if (status !== 'draft' && status !== 'none') { submitKyb(draft); if (status !== 'submitted') setKybReview(status); }
  return true;
};
export const prepareScenario = (scenario: State['scenario']) => {
  const email = 'demo@wdex.example';
  const accounts = scenario === 'existing'
    ? [...state.accounts.filter(item => item.email !== email), { email, termsVersion: 'preview-v1', acceptedAt: new Date().toISOString() }]
    : state.accounts.filter(item => item.email !== email);
  emit({ ...state, accounts, scenario, session: null, pending: null, ...emptyWorkspace(), mail: 'ok', code: 'ok', fileScan: 'passed' });
};
export const issueCode = (email: string): string | null => {
  if (state.mail !== 'ok') return state.mail === 'rate' ? '请求过于频繁，请稍后重试。' : state.mail === 'network' ? '网络连接异常，请重试。' : '邮件服务暂不可用。';
  emit({ ...state, pending: { email, issuedAt: Date.now(), used: false } });
  return null;
};
export const verifyCode = (email: string, code: string): string | null => {
  const pending = state.pending;
  if (!pending || pending.email !== email) return '请先获取验证码。';
  if (pending.used || state.code === 'used') return '验证码已使用，请重新获取。';
  if (Date.now() - pending.issuedAt > 10 * 60_000 || state.code === 'expired') return '验证码已过期，请重新获取。';
  if (state.code === 'network') return '网络异常，请稍后重试。';
  if (state.code === 'wrong' || code !== '123456') return '验证码错误，请重新输入。';
  if (state.scenario === 'restricted') return '账号访问受限，请联系支持。';
  emit({ ...state, pending: { ...pending, used: true } });
  return null;
};
export const finishLogin = (email: string, accept: boolean): string | null => {
  if (!state.pending?.used || state.pending.email !== email) return '请先完成邮箱验证。';
  const existing = state.accounts.find(item => item.email === email);
  if (!existing && !accept) return '请先同意服务条款及隐私政策。';
  const accounts = existing ? state.accounts : [...state.accounts, { email, termsVersion: 'preview-v1', acceptedAt: new Date().toISOString() }];
  const workspace = state.workspaces[email] || emptyWorkspace(email);
  emit({ ...state, accounts, session: email, pending: null, ...workspace, draft: { ...workspace.draft, contactEmail: workspace.draft.contactEmail || email } });
  if (workspace.kyb === 'approved') ensureBusiness(email, workspace.mpcAddress);
  return null;
};
export const logout = () => emit({ ...state, session: null, pending: null });
