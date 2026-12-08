import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import { duplicateTenant, emptyOwner, readPreview, reopenKyb, saveKybDraft, submitKyb, usePreview, type KybDraft, type KybFile, type Owner, type Representative, type Manager } from './data/preview';

const steps = ['企业基本信息', '企业业务信息', '企业关联人员', '企业证明材料', '预览与确认提交'];
const types = ['有限责任公司', '股份有限公司', '合伙企业', '基金或投资主体', '其他'];
const industries = ['房地产', '金融与投资管理', '贸易与供应链', '能源与基础设施', '科技与专业服务', '工业制造', '其他'];
const countries = [['CN', '中国'], ['HK', '中国香港'], ['SG', '新加坡'], ['AE', '阿联酋'], ['JP', '日本'], ['US', '美国'], ['GB', '英国'], ['OTHER', '其他国家或地区']];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const fileType = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const fileLabels: Record<KybFile['category'], string> = { registration: '企业注册证明／营业执照', control: '股权或控制关系证明', authorization: '企业授权证明', regulatory: '行业许可证明', license: '旧版资质文件', other: '其他补充材料' };
const validFile = (draft: KybDraft, category: KybFile['category']) => draft.files.some(file => file.category === category && file.scan === 'passed');
function validate(draft: KybDraft, step: number): string | null {
  if (step === 0) {
    if (!draft.legalName.trim() || !draft.entityType || !draft.country || !draft.registrationNumber.trim() || !draft.address.trim()) return '请填写全部必填的企业基本信息。';
    if (draft.entityType === '其他' && !draft.entityTypeOther.trim()) return '请说明企业类型。';
    if (draft.website.trim()) { try { const url = new URL(draft.website); if (!['http:', 'https:'].includes(url.protocol)) throw Error(); } catch { return '请输入有效的企业官网地址。'; } }
  }
  if (step === 1) {
    if (!draft.industry || !draft.businessSummary.trim() || !draft.regulated) return '请填写行业、主营业务及受监管业务情况。';
    if (draft.industry === '其他' && !draft.industryOther.trim()) return '请说明所属行业。';
    if (draft.regulated === 'yes' && !draft.licenseStatus) return '请选择监管许可情况。';
    if (draft.regulated === 'yes' && draft.licenseStatus === 'licensed' && (!draft.regulator.trim() || !draft.licenseNumber.trim())) return '已持牌企业须填写监管机构和许可证编号。';
  }
  if (step === 2) {
    if (!draft.representatives.length || draft.representatives.some(person => !person.name.trim() || !person.title.trim() || !person.authority)) return '请完整填写至少一位授权代表及授权依据。';
    if (!draft.uboPath) return '请选择受益所有人识别路径。';
    if (draft.uboPath === 'unidentified') { if (!draft.uboReason.trim() || !draft.managers.length || draft.managers.some(person => !person.name.trim() || !person.title.trim())) return '请说明无法识别原因，并登记高级管理人员替代识别信息。'; }
    else if (!draft.owners.length || draft.owners.some(owner => !owner.name.trim() || (draft.uboPath === 'shareholding' ? !['直接持股', '间接持股'].includes(owner.relation) || !owner.share || !Number.isFinite(Number(owner.share)) || Number(owner.share) <= 0 || Number(owner.share) > 100 : !owner.note.trim()))) return draft.uboPath === 'shareholding' ? '请填写持股人的姓名、控制方式及大于0且不超过100%的持股比例。' : '请填写控制人的姓名及其他控制关系说明。';
    if (!draft.contactName.trim() || !emailPattern.test(draft.contactEmail.trim())) return '请填写业务联系人姓名及有效邮箱。';
  }
  if (step === 3) {
    if (draft.files.some(file => file.scan !== 'passed')) return '存在安全扫描未通过的文件，请删除或替换后继续。';
    if (!validFile(draft, 'registration')) return '请上传可用的企业注册证明或营业执照。';
    if (draft.controlEvidence === 'file' && !validFile(draft, 'control')) return '请上传股权或控制关系证明。';
    if (draft.representatives.some(person => person.authority === 'special' && !person.registryVerifiable) && !validFile(draft, 'authorization')) return '请上传专项授权证明。';
    if (draft.regulated === 'yes' && draft.licenseStatus === 'licensed' && draft.licenseEvidence !== 'registry' && !validFile(draft, 'regulatory')) return '请提供行业许可证或官方核验依据。';
  }
  if (step === 4 && (!draft.declaration || !draft.authorizedDeclaration)) return '请分别确认资料真实性及企业提交授权。';
  return null;
}
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('wdex-issuer-r2-kyb-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeFile(id: string, file: File) {
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const tx = database.transaction('files', 'readwrite');
    tx.objectStore('files').put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  database.close();
}
async function openFile(id: string) {
  const database = await db();
  const file = await new Promise<File | undefined>((resolve, reject) => {
    const request = database.transaction('files', 'readonly').objectStore('files').get(id);
    request.onsuccess = () => resolve(request.result as File | undefined);
    request.onerror = () => reject(request.error);
  });
  database.close();
  if (!file) return false;
  const url = URL.createObjectURL(file);
  const overlay = document.createElement('div');
  overlay.className = 'r2-file-preview-overlay';
  const panel = document.createElement('section');
  panel.className = 'r2-file-preview-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', file.name);
  const header = document.createElement('header');
  const title = document.createElement('strong');
  title.textContent = file.name;
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.textContent = '关闭预览';
  header.append(title, closeButton);
  const viewer = document.createElement(file.type === 'application/pdf' ? 'iframe' : 'img');
  viewer.setAttribute('src', url);
  viewer.setAttribute('title', file.name);
  panel.append(header, viewer);
  overlay.append(panel);
  const close = () => { document.removeEventListener('keydown', onKey); overlay.remove(); URL.revokeObjectURL(url); };
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
  closeButton.addEventListener('click', close);
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  closeButton.focus();
  return true;
}
function Field({ label, required = false, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="r2-kyb-field"><span>{label}{required && <b> *</b>}</span>{children}</label>;
}
export function Kyb() {
  const state = usePreview();
  const draft = state.draft;
  const supplement = state.kyb === 'supplement';
  const groups = supplement ? [...(state.supplementGroups?.length ? state.supplementGroups : [3]), 4] : [0, 1, 2, 3, 4];
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const activeStep = groups.includes(step) ? step : groups[0];
  const submitted = ['submitted', 'reviewing', 'approved', 'rejected'].includes(state.kyb);
  const edit = (changes: Partial<KybDraft>) => { saveKybDraft({ ...draft, ...changes }); setError(''); setFeedback(''); };
  const ownerEdit = (index: number, changes: Partial<Owner>) => edit({ owners: draft.owners.map((owner, i) => i === index ? { ...owner, ...changes } : owner) });
  const repEdit = (index: number, changes: Partial<Representative>) => edit({ representatives: draft.representatives.map((person, i) => i === index ? { ...person, ...changes } : person) });
  const managerEdit = (index: number, changes: Partial<Manager>) => edit({ managers: draft.managers.map((person, i) => i === index ? { ...person, ...changes } : person) });
  useEffect(() => {
    const fill = (event: Event) => {
      const overwrite = (event as CustomEvent<{ overwrite: boolean }>).detail.overwrite;
      const add = (current: string, value: string) => overwrite || !current ? value : current;
      if (submitted) return;
      if (activeStep === 0) edit({ legalName: add(draft.legalName, '示例资产管理有限公司'), entityType: add(draft.entityType, '有限责任公司'), country: add(draft.country, 'CN'), registrationNumber: add(draft.registrationNumber, 'DEMO-2026-001'), address: add(draft.address, '示例市发展大道 88 号'), website: add(draft.website, 'https://example.com') });
      if (activeStep === 1) edit({ industry: add(draft.industry, '金融与投资管理'), businessSummary: add(draft.businessSummary, '提供资产管理与咨询服务。'), regulated: overwrite || !draft.regulated ? 'no' : draft.regulated });
      if (activeStep === 2) edit({ representatives: draft.representatives.map(person => ({ ...person, name: add(person.name, '王示例'), title: add(person.title, '执行董事'), authority: overwrite || !person.authority ? 'registry' : person.authority })), uboPath: overwrite || !draft.uboPath ? 'shareholding' : draft.uboPath, owners: draft.owners.map(owner => ({ ...owner, name: add(owner.name, '王示例'), relation: add(owner.relation, draft.uboPath === 'other' ? '其他控制' : '直接持股'), share: draft.uboPath === 'other' ? '' : add(owner.share, '60'), note: draft.uboPath === 'other' ? add(owner.note, '通过协议控制经营决策。') : owner.note })), uboReason: draft.uboPath === 'unidentified' ? add(draft.uboReason, '无法根据现有控制资料识别自然人受益所有人。') : draft.uboReason, managers: draft.uboPath === 'unidentified' ? draft.managers.map(person => ({ name: add(person.name, '王示例'), title: add(person.title, '总经理') })) : draft.managers, contactName: add(draft.contactName, '王示例'), contactEmail: add(draft.contactEmail, state.session || 'demo@example.com') });
      if (activeStep === 3) setFeedback('请选择本地证明文件；文件内容须由上传操作提供。');
      if (activeStep === 4) edit({ declaration: overwrite || draft.declaration, authorizedDeclaration: overwrite || draft.authorizedDeclaration });
    };
    window.addEventListener('r2-fill-form', fill);
    return () => window.removeEventListener('r2-fill-form', fill);
  });
  const upload = async (event: ChangeEvent<HTMLInputElement>, category: KybFile['category']) => {
    const files = Array.from(event.target.files || []);
    for (const file of files) {
      if (!fileType.has(file.type) || !file.size || file.size > 20 * 1024 * 1024) { setError('仅支持非空 PDF、JPG、PNG 文件，单个文件不超过 20MB。'); continue; }
      const id = crypto.randomUUID();
      try {
        await storeFile(id, file);
        const latest = readPreview();
        const next: KybFile = { id, category, name: file.name, size: file.size, type: file.type, uploadedAt: new Date().toISOString(), scan: latest.fileScan, version: latest.submissions.length + 1 };
        const current = category === 'other' ? latest.draft.files : latest.draft.files.filter(item => item.category !== category || item.version <= latest.submissions.length);
        saveKybDraft({ ...latest.draft, files: [...current, next] });
        if (next.scan === 'failed') setError('文件安全扫描未通过，请替换后重试。'); else setFeedback('文件已上传。');
      } catch { setError('文件保存失败，请重试。'); }
    }
    event.target.value = '';
  };
  const filesView = <div className="r2-file-list">{(['registration', 'control', 'authorization', 'regulatory', 'other', 'license'] as const).filter(category => category !== 'license' || draft.files.some(file => file.category === 'license')).map(category => <div className="r2-file-group" key={category}><div><strong>{fileLabels[category]}</strong><small>{category === 'registration' ? '常规必填' : category === 'license' ? '历史资料，请核对用途' : '按适用情况提供'} · PDF/JPG/PNG · 单文件≤20MB</small></div>{category !== 'license' && <label className="r2-upload">{draft.files.some(file => file.category === category && category !== 'other') ? '替换文件' : '上传文件'}<input type="file" accept=".pdf,.jpg,.jpeg,.png" multiple={category === 'other'} onChange={event => void upload(event, category)} /></label>}{draft.files.filter(file => file.category === category).map(file => <div className="r2-file-item" key={file.id}><span>{file.name} <small>· {(file.size / 1024).toFixed(0)} KB · {file.type} · {file.scan === 'passed' ? '安全扫描通过' : '安全扫描未通过'} · 版本 {file.version} · {new Date(file.uploadedAt).toLocaleString('zh-CN')}</small></span><div><button type="button" onClick={() => void openFile(file.id).then(ok => { if (!ok) setError('文件预览不可用，请重新上传。'); })}>预览</button>{file.version > state.submissions.length && <button type="button" onClick={() => edit({ files: draft.files.filter(item => item.id !== file.id) })}>删除</button>}</div></div>)}</div>)}</div>;
  const go = (target: number) => { setStep(target); setError(''); setFeedback(''); window.scrollTo(0, 0); };
  const next = () => { const message = validate(draft, activeStep); if (message) { setError(message); return; } go(groups[groups.indexOf(activeStep) + 1]); };
  const submit = () => {
    for (const index of groups.filter(item => item !== 4)) { const message = validate(draft, index); if (message) { go(index); setError(message); return; } }
    const declarationError = validate(draft, 4);
    if (declarationError) { go(4); setError(declarationError); return; }
    if (duplicateTenant(draft)) { go(0); setError('该注册地和企业注册编号已有认证记录，请核对后再提交。'); return; }
    if (!submitKyb(draft)) setError('申请状态已变化，请刷新后查看。');
  };
  if (submitted) {
    const latest = state.submissions.at(-1);
    return <section className="r2-kyb-card"><span className="r2-kicker">企业认证</span><h2>{state.kyb === 'approved' ? '认证已通过' : state.kyb === 'rejected' ? '认证未通过' : state.kyb === 'reviewing' ? '资料审核中' : '资料已提交'}</h2><p>{state.kyb === 'approved' ? '企业已开通 Free，可使用已开放的业务功能。' : state.kyb === 'rejected' ? '请查看审核意见或联系支持。' : '我们已收到企业资料，请在此查看进度及提交记录。'}</p>{state.reviewNote && <p className="r2-review-note">审核意见：{state.reviewNote}</p>}<div className="r2-summary-grid"><div><small>企业名称</small><strong>{latest?.snapshot.legalName}</strong></div><div><small>申请编号</small><strong>{latest?.id}</strong></div><div><small>提交版本</small><strong>第 {latest?.version} 版</strong></div><div><small>提交时间</small><strong>{latest?.submittedAt && new Date(latest.submittedAt).toLocaleString('zh-CN')}</strong></div></div><details className="r2-submitted-details"><summary>查看已提交资料与历史版本</summary>{state.submissions.map(item => <div className="r2-kyb-history" key={item.version}><h3>第 {item.version} 版 · {new Date(item.submittedAt).toLocaleString('zh-CN')}</h3><p>{item.snapshot.legalName} · {item.snapshot.registrationNumber} · {item.snapshot.address}</p><p>企业联系人：{item.snapshot.contactName} · {item.snapshot.contactEmail}</p>{item.snapshot.files.map(file => <div className="r2-file-item" key={file.id}><span>{fileLabels[file.category] || '证明材料'} · {file.name} · {file.scan === 'passed' ? '扫描通过' : '扫描未通过'}</span><button type="button" onClick={() => void openFile(file.id).then(ok => { if (!ok) setError('历史文件预览不可用，请联系支持。'); })}>预览</button></div>)}{state.reviewHistory?.filter(event => event.version === item.version).map((event, index) => <p key={index}>审核状态：{event.status === 'supplement' ? '待补件' : event.status === 'approved' ? '已通过' : event.status === 'rejected' ? '未通过' : event.status === 'reviewing' ? '审核中' : '已提交'}{event.note ? ' · ' + event.note : ''}{event.at ? ' · ' + new Date(event.at).toLocaleString('zh-CN') : ''}</p>)}</div>)}{error && <p className="r2-error" role="alert">{error}</p>}</details>{state.kyb === 'rejected' && <button className="r2-primary" type="button" onClick={() => { if (reopenKyb()) location.href = '/issuer-r2/settings/kyb'; }}>重新申请</button>}<a className="r2-secondary" href="/issuer-r2">返回工作台</a></section>;
  }
  const previous = groups[groups.indexOf(activeStep) - 1];
  const following = groups[groups.indexOf(activeStep) + 1];
  return <section className="r2-kyb-card"><div className="r2-kyb-intro"><span className="r2-kicker">企业入驻</span><h2>{supplement ? '补充企业资料' : state.kyb === 'draft' ? '继续企业认证' : '创建并认证企业'}</h2><p>{supplement ? state.reviewNote || '请按审核意见补充资料。' : '请准备企业注册证明、主体和关联人员信息，按情况提供控制、授权与许可材料。审核通过后可使用 Free 的正式资料准备功能。'}</p>{draft.schemaVersion === 3 && state.kyb === 'draft' && !draft.industry && Boolean(draft.legalName) && <p className="r2-notice">已有草稿已保留，请补充企业业务、授权及其他新增信息。</p>}</div><div className="r2-steps" aria-label="认证步骤">{steps.map((title, index) => <button key={title} type="button" className={index === activeStep ? 'active' : index < activeStep ? 'done' : ''} disabled={!groups.includes(index) && !(supplement && index === 4)} onClick={() => { if (groups.includes(index) || (supplement && index === 4)) go(index); }}><b>{index + 1}</b><span>{title}</span></button>)}</div>
    <div className="r2-kyb-body"><div className="r2-kyb-section-head"><span>第 {activeStep + 1} 步 / 共 5 步</span><h3>{steps[activeStep]}</h3></div>
    {activeStep === 0 && <div className="r2-fields"><Field label="企业法定名称" required><input value={draft.legalName} onChange={event => edit({ legalName: event.target.value })} /></Field><Field label="企业类型" required><select value={draft.entityType} onChange={event => edit({ entityType: event.target.value })}><option value="">请选择</option>{types.map(type => <option key={type}>{type}</option>)}</select></Field>{draft.entityType === '其他' && <Field label="企业类型说明" required><input value={draft.entityTypeOther} onChange={event => edit({ entityTypeOther: event.target.value })} /></Field>}<Field label="注册国家或地区" required><select value={draft.country} onChange={event => edit({ country: event.target.value })}><option value="">请选择</option>{countries.map(([code, name]) => <option value={code} key={code}>{name}</option>)}</select></Field><Field label="企业注册编号" required><input value={draft.registrationNumber} onChange={event => edit({ registrationNumber: event.target.value })} /></Field><Field label="注册地址" required><textarea value={draft.address} onChange={event => edit({ address: event.target.value })} /></Field><Field label="企业官网"><input value={draft.website} onChange={event => edit({ website: event.target.value })} placeholder="https://" /></Field></div>}
    {activeStep === 1 && <div className="r2-fields"><Field label="所属行业" required><select value={draft.industry} onChange={event => edit({ industry: event.target.value })}><option value="">请选择</option>{industries.map(industry => <option key={industry}>{industry}</option>)}</select></Field>{draft.industry === '其他' && <Field label="行业说明" required><input value={draft.industryOther} onChange={event => edit({ industryOther: event.target.value })} /></Field>}<Field label="主营业务简介" required><textarea value={draft.businessSummary} onChange={event => edit({ businessSummary: event.target.value })} /></Field><Field label="是否从事受监管金融业务" required><select value={draft.regulated} onChange={event => edit({ regulated: event.target.value as KybDraft['regulated'] })}><option value="">请选择</option><option value="yes">是</option><option value="no">否</option><option value="uncertain">不确定</option></select></Field>{draft.regulated === 'uncertain' && <p className="r2-notice">此项将由审核人员进一步核验。</p>}{draft.regulated === 'yes' && <Field label="监管许可情况" required><select value={draft.licenseStatus} onChange={event => edit({ licenseStatus: event.target.value })}><option value="">请选择</option><option value="licensed">已持牌</option><option value="exempt">豁免</option><option value="applied">申请中</option><option value="not-obtained">尚未取得</option><option value="uncertain">不确定</option></select></Field>}{draft.regulated === 'yes' && draft.licenseStatus === 'licensed' && <><Field label="监管机构" required><input value={draft.regulator} onChange={event => edit({ regulator: event.target.value })} /></Field><Field label="许可证编号" required><input value={draft.licenseNumber} onChange={event => edit({ licenseNumber: event.target.value })} /></Field></>}</div>}
    {activeStep === 2 && <div className="r2-people"><h4>企业授权代表</h4>{draft.representatives.map((person, index) => <div className="r2-owner-card" key={index}><div className="r2-owner-head"><strong>授权代表 {index + 1}</strong>{draft.representatives.length > 1 && <button type="button" onClick={() => edit({ representatives: draft.representatives.filter((_, i) => i !== index) })}>移除</button>}</div><div className="r2-fields"><Field label="姓名" required><input value={person.name} onChange={event => repEdit(index, { name: event.target.value })} /></Field><Field label="职务" required><input value={person.title} onChange={event => repEdit(index, { title: event.target.value })} /></Field><Field label="授权依据" required><select value={person.authority} onChange={event => repEdit(index, { authority: event.target.value as Representative['authority'] })}><option value="">请选择</option><option value="registry">登记／法定代表权限</option><option value="special">专项授权</option></select></Field>{person.authority === 'special' && <Field label="可通过现有资料或登记核验"><select value={person.registryVerifiable ? 'yes' : 'no'} onChange={event => repEdit(index, { registryVerifiable: event.target.value === 'yes' })}><option value="yes">可以</option><option value="no">无法直接核验，需提供证明</option></select></Field>}</div></div>)}<button className="r2-secondary" type="button" onClick={() => edit({ representatives: [...draft.representatives, { name: '', title: '', authority: '', registryVerifiable: true }] })}>添加授权代表</button><h4>受益所有人／实际控制人</h4><Field label="识别路径" required><select value={draft.uboPath} onChange={event => edit({ uboPath: event.target.value as KybDraft['uboPath'] })}><option value="">请选择</option><option value="shareholding">可通过持股识别</option><option value="other">通过其他方式控制</option><option value="unidentified">无法识别自然人受益所有人</option></select></Field>{draft.uboPath === 'unidentified' ? <><Field label="无法识别原因" required><textarea value={draft.uboReason} onChange={event => edit({ uboReason: event.target.value })} /></Field><h4>高级管理人员替代识别</h4>{draft.managers.map((person, index) => <div className="r2-owner-card" key={index}><div className="r2-owner-head"><strong>高级管理人员 {index + 1}</strong>{draft.managers.length > 1 && <button type="button" onClick={() => edit({ managers: draft.managers.filter((_, i) => i !== index) })}>移除</button>}</div><div className="r2-fields"><Field label="姓名" required><input value={person.name} onChange={event => managerEdit(index, { name: event.target.value })} /></Field><Field label="职务" required><input value={person.title} onChange={event => managerEdit(index, { title: event.target.value })} /></Field></div></div>)}<button className="r2-secondary" type="button" onClick={() => edit({ managers: [...draft.managers, { name: '', title: '' }] })}>添加高级管理人员</button></> : draft.uboPath && <>{draft.owners.map((owner, index) => <div className="r2-owner-card" key={index}><div className="r2-owner-head"><strong>{draft.uboPath === 'shareholding' ? '持股人' : '控制人'} {index + 1}</strong>{draft.owners.length > 1 && <button type="button" onClick={() => edit({ owners: draft.owners.filter((_, i) => i !== index) })}>移除</button>}</div><div className="r2-fields"><Field label="姓名" required><input value={owner.name} onChange={event => ownerEdit(index, { name: event.target.value })} /></Field>{draft.uboPath === 'shareholding' ? <><Field label="控制方式" required><select value={owner.relation} onChange={event => ownerEdit(index, { relation: event.target.value })}><option value="">请选择</option><option value="直接持股">直接持股</option><option value="间接持股">间接持股</option></select></Field><Field label="持股比例（%）" required><input type="number" min="0.01" max="100" value={owner.share} onChange={event => ownerEdit(index, { share: event.target.value })} /></Field></> : <Field label="其他控制关系说明" required><textarea value={owner.note} onChange={event => ownerEdit(index, { relation: '其他控制', note: event.target.value })} /></Field>}</div></div>)}<button className="r2-secondary" type="button" onClick={() => edit({ owners: [...draft.owners, emptyOwner()] })}>添加人员</button></>}<h4>业务联系人</h4><Field label="复用关联人员"><select value={draft.contactReuse} onChange={event => { const value = event.target.value; const [kind, index] = value.split(':'); const name = kind === 'representative' ? draft.representatives[Number(index)]?.name : kind === 'owner' ? draft.owners[Number(index)]?.name : kind === 'manager' ? draft.managers[Number(index)]?.name : ''; edit({ contactReuse: value, contactName: name || draft.contactName }); }}><option value="">单独填写</option>{draft.representatives.map((person, index) => <option value={'representative:' + index} key={'r' + index}>授权代表：{person.name || index + 1}</option>)}{draft.uboPath !== 'unidentified' && draft.owners.map((person, index) => <option value={'owner:' + index} key={'o' + index}>控制人：{person.name || index + 1}</option>)}{draft.uboPath === 'unidentified' && draft.managers.map((person, index) => <option value={'manager:' + index} key={'m' + index}>高级管理人员：{person.name || index + 1}</option>)}</select></Field><div className="r2-fields"><Field label="联系人姓名" required><input value={draft.contactName} onChange={event => edit({ contactName: event.target.value, contactReuse: '' })} /></Field><Field label="联系邮箱" required><input type="email" value={draft.contactEmail} onChange={event => edit({ contactEmail: event.target.value })} /></Field><Field label="联系电话"><input value={draft.contactPhone} onChange={event => edit({ contactPhone: event.target.value })} /></Field></div></div>}
    {activeStep === 3 && <><p className="r2-hint">常规企业须提供注册证明。其他材料根据控制、授权及监管许可的核验情况提交。</p><Field label="控制关系核验方式"><select value={draft.controlEvidence} onChange={event => edit({ controlEvidence: event.target.value as KybDraft['controlEvidence'] })}><option value="">现有资料足以核验，暂不需要补充</option><option value="registry">可信登记可核验</option><option value="file">需补充证明文件</option></select></Field>{draft.regulated === 'yes' && draft.licenseStatus === 'licensed' && <Field label="行业许可核验方式" required><select value={draft.licenseEvidence} onChange={event => edit({ licenseEvidence: event.target.value as KybDraft['licenseEvidence'] })}><option value="">提供下方许可文件</option><option value="registry">可通过官方登记核验</option><option value="file">提交许可文件</option></select></Field>}{filesView}</>}
    {activeStep === 4 && <><div className="r2-review">{[0, 1, 2, 3].map(index => <div key={index}><div><strong>{steps[index]}</strong>{groups.includes(index) && <button type="button" onClick={() => go(index)}>修改</button>}</div><p>{index === 0 ? [draft.legalName, draft.entityType, draft.registrationNumber, draft.address].filter(Boolean).join(' · ') : index === 1 ? [draft.industry, draft.businessSummary, draft.regulated === 'uncertain' ? '受监管情况待核验' : draft.regulated === 'yes' ? '从事受监管业务' : '不从事受监管业务'].filter(Boolean).join(' · ') : index === 2 ? ['授权代表：' + draft.representatives.map(item => item.name).join('、'), draft.uboPath === 'unidentified' ? '高级管理人员替代识别：' + draft.managers.map(item => item.name).join('、') : '受益所有人／控制人：' + draft.owners.map(item => item.name).join('、'), '联系人：' + draft.contactName].join(' · ') : draft.files.map(file => file.name + '（' + (file.scan === 'passed' ? '扫描通过' : '扫描未通过') + '）').join('、')}</p></div>)}</div><label className="r2-declaration"><input type="checkbox" checked={draft.declaration} onChange={event => edit({ declaration: event.target.checked })} />我确认提交的资料真实、准确。</label><label className="r2-declaration"><input type="checkbox" checked={draft.authorizedDeclaration} onChange={event => edit({ authorizedDeclaration: event.target.checked })} />我确认已获得企业授权提交本次认证申请。</label>{supplement && <Field label="补充说明"><textarea value={draft.supplement} onChange={event => edit({ supplement: event.target.value })} /></Field>}</>}
    {error && <p className="r2-error" role="alert">{error}</p>}{feedback && <p className="r2-notice" role="status">{feedback}</p>}
    <div className="r2-kyb-actions">{previous !== undefined && <button className="r2-secondary" type="button" onClick={() => go(previous)}>上一步</button>}<button className="r2-secondary" type="button" onClick={() => { saveKybDraft(draft); setFeedback('草稿已保存。'); }}>保存草稿</button>{activeStep === 4 ? <button className="r2-primary" type="button" onClick={submit}>确认提交申请 <span>→</span></button> : <button className="r2-primary" type="button" onClick={following === undefined ? () => { const message = validate(draft, activeStep); if (message) setError(message); else go(4); } : next}>下一步 <span>→</span></button>}</div>
    </div></section>;
}
