import { useEffect, useState, type ReactNode } from 'react';
import { DocumentRow } from './DocumentWidgets';
import { canEditRecords, currentDocument, getAsset, type Asset, type DocumentRecord, type Issue } from './data/assets';
import { affectedAssetReferences, getInstrument, instrumentIssues, instrumentReadyForNextStep } from './data/instruments';
import { affectedOfferingReferences, createOffering, eligibleWallets, getOffering, inheritedRights, minimumPurchase, moneyProduct, offeringIssues, reviewOfferingReferences, saveOffering, useOfferings, type Offering } from './data/offerings';

const assetPath = '/issuer-r2/assets/';
const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) => <label className="r2-kyb-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
const sectionIds = ['offering-information', 'offering-investors', 'offering-readiness'];
const typeName: Record<string, string> = { equity: '股权', debt: '债权', income: '收益参与权' };

export function OfferingTab({ tenant, asset, kyb, plan }: { tenant: string; asset: Asset; kyb: string; plan: string }) {
  const all = useOfferings(tenant).filter(item => item.assetId === asset.id);
  const instrument = getInstrument(tenant, asset.id);
  const ready = Boolean(instrument && instrumentReadyForNextStep(instrument));
  const editable = canEditRecords(kyb, plan);
  const [error, setError] = useState('');
  const create = () => {
    const result = createOffering(tenant, asset.id, kyb, plan);
    if (result.item) location.href = assetPath + asset.id + '/offerings/' + result.item.id;
    else setError(result.error || '创建发行方案失败，请重试。');
  };
  const next = !instrument ? '请先完成这项资产的权益结构，再创建发行方案。' : instrument.status === 'draft' ? '权益结构尚未完成。请补齐资料并完成检查后，再创建发行方案。' : '权益结构或关联文件需要重新检查，当前无法新建发行方案。';
  const issues = instrument ? instrumentIssues(instrument, true) : [];
  const affected = instrument ? affectedAssetReferences(instrument) : [];
  return <div className="r2-asset-panel r2-offering-tab"><div className="r2-asset-heading"><div><h3>发行管理</h3><p>按期准备发行方案。资料检查与真实发行准入分别进行。</p></div>{ready && editable && <button type="button" className="r2-primary" onClick={create}>新建发行方案 →</button>}</div>
    {!ready && <div className="r2-info-banner"><strong>{next}</strong>{issues.slice(0, 4).map(item => <p key={item.field + item.message}>{item.field}：{item.message}</p>)}{affected.map(item => <p key={item.fileId}>{item.label}：原引用第 {item.referencedVersion ?? '未知'} 版，资产当前第 {item.currentVersion ?? '未知'} 版，需重新检查。</p>)}<a className="r2-secondary" href={assetPath + asset.id + (instrument ? '/instrument' : '?tab=instrument')}>{instrument ? '继续编辑权益结构' : '创建权益结构'}</a></div>}
    {ready && instrument && <div className="r2-summary-grid"><div><small>当前权益结构</small><strong>{instrument.name} · 第 {instrument.version} 版</strong></div><div><small>可用于计划的 Token 份数</small><strong>{instrument.tokenCount}</strong></div></div>}
    {!editable && <p className="r2-info-banner">当前业务状态仅可查看已有发行方案。</p>}
    {error && <p className="r2-error" role="alert">{error}</p>}
    {all.length ? <div className="r2-asset-list">{all.map(item => <article className="r2-asset-list-item" key={item.id}><div><small>第 {item.instrumentVersion} 版权益结构 · 资料草稿</small><h4>{item.name}</h4><p>计划 {item.tokenCount || '待填写'} Token · 每份 {item.priceU || '待填写'} U · 更新于 {new Date(item.updatedAt).toLocaleString('zh-CN')}</p></div><a className="r2-secondary" href={assetPath + asset.id + '/offerings/' + item.id}>{editable ? '继续完善' : '查看方案'}</a></article>)}</div> : <div className="r2-asset-empty"><h4>暂无发行方案</h4><p>{ready ? '可根据当前权益结构准备第一期发行方案。' : '完成权益结构的资料检查后，可开始准备发行方案。'}</p></div>}
  </div>;
}

export function OfferingRoute({ tenant, assetId, offeringId, kyb, plan }: { tenant: string; assetId: string; offeringId: string; kyb: string; plan: string }) {
  const asset = getAsset(tenant, assetId);
  const item = getOffering(tenant, offeringId);
  if (!asset || !item || item.assetId !== asset.id || item.tenant !== tenant) return <section className="r2-kyb-card"><h2>发行方案不可访问</h2><p>记录不存在或不属于当前企业。</p><a className="r2-secondary" href={assetPath + assetId + '?tab=offerings'}>返回发行管理</a></section>;
  return <OfferingEditor key={item.id} tenant={tenant} asset={asset} saved={item} editable={canEditRecords(kyb, plan)} kyb={kyb} plan={plan} />;
}

function OfferingEditor({ tenant, asset, saved, editable, kyb, plan }: { tenant: string; asset: Asset; saved: Offering; editable: boolean; kyb: string; plan: string }) {
  const offerings = useOfferings(tenant);
  const current = offerings.find(item => item.id === saved.id) || saved;
  const [draft, setDraft] = useState<Offering>(() => structuredClone(current));
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [preview, setPreview] = useState<'working' | 'final' | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => { if (!dirty) setDraft(structuredClone(current)); }, [current, dirty]);
  useEffect(() => { const guard = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } }; window.addEventListener('beforeunload', guard); return () => window.removeEventListener('beforeunload', guard); }, [dirty]);
  useEffect(() => {
    const fill = (event: Event) => {
      if (!editable) return;
      const overwrite = Boolean((event as CustomEvent<{ overwrite: boolean }>).detail?.overwrite);
      const date = (days: number) => { const value = new Date(Date.now() + days * 86400000); return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
      const choose = (value: string, sample: string) => overwrite || !value ? sample : value;
      setDraft(value => ({ ...value,
        investorSummary: choose(value.investorSummary, asset.fields.description || '资产及相关权益信息以正式披露文件为准。'),
        tokenCount: choose(value.tokenCount, '100'), priceU: choose(value.priceU, '120'), minimumU: choose(value.minimumU, '200'),
        startAt: choose(value.startAt, date(1)), endAt: choose(value.endAt, date(31)),
        investorTypes: overwrite || !value.investorTypes.length ? ['institution'] : value.investorTypes,
        regions: choose(value.regions, '待适用法域核定'), kycRequirement: choose(value.kycRequirement, '投资者须完成适用身份与资格核验'),
        beneficiaryWalletId: choose(value.beneficiaryWalletId, eligibleWallets(tenant)[0]?.id || ''),
      }));
      setDirty(true); setMessage('表单字段已填充。请核对并自行上传正式文件。');
    };
    window.addEventListener('r2-fill-form', fill);
    return () => window.removeEventListener('r2-fill-form', fill);
  }, [asset.fields.description, editable, tenant]);
  const update = (changes: Partial<Offering>) => { setDraft(value => ({ ...value, ...changes })); setDirty(true); setMessage(''); setIssues([]); setConfirmed(false); };
  const setDocuments = (documents: DocumentRecord[]) => update({ documents });
  const save = () => { const result = saveOffering(tenant, draft, kyb, plan); if (!result.item) { setMessage(result.error || '保存失败，当前输入仍在本页面。'); return; } setDraft(result.item); setDirty(false); setMessage('发行方案草稿已保存。'); };
  const check = () => { const problems = offeringIssues(draft); setIssues(problems); setMessage(problems.length ? '发行资料尚有待补项，请按提示完善。' : '业务资料已完备；真实生产准入仍未完成。'); document.getElementById(problems.length ? sectionIds[problems[0].step] : 'offering-readiness')?.scrollIntoView({ behavior: 'smooth' }); };
  const wallet = eligibleWallets(tenant).find(item => item.id === draft.beneficiaryWalletId);
  const instrument = getInstrument(tenant, asset.id);
  const inherited = inheritedRights(draft);
  const max = moneyProduct(draft.tokenCount, draft.priceU);
  const minimum = minimumPurchase(draft.minimumU, draft.priceU);
  const businessIssues = offeringIssues(draft);
  const affectedRefs = affectedOfferingReferences(draft);
  const reviewRefs = () => {
    if (!window.confirm('源文件已有新版本。确认当前固定引用版本及本次复核结果吗？取消后仍保持待复核。')) return;
    if (dirty) { const result = saveOffering(tenant, draft, kyb, plan); if (!result.item) { setMessage(result.error || '保存失败，请重试。'); return; } }
    const error = reviewOfferingReferences(tenant, draft.id, kyb, plan);
    if (error) { setMessage(error); return; }
    const next = getOffering(tenant, draft.id); if (next) setDraft(structuredClone(next));
    setDirty(false); setIssues([]); setMessage('固定文件版本已复核。请再次检查发行准备。');
  };
  const productionReasons = [plan !== 'standard' ? '当前套餐未取得真实发行权限。' : '', kyb !== 'approved' ? '企业认证尚未通过。' : '', '法律、投资者资格、Provider、Signer、合约、支付与资金准入尚未完成。'].filter(Boolean);
  const referenceRows = (kind: 'asset' | 'instrument') => {
    const source = kind === 'asset' ? asset.documents : instrument?.documents || [];
    const refs = kind === 'asset' ? draft.assetReferences : draft.instrumentReferences;
    const title = kind === 'asset' ? '资产文件' : '权益文件';
    return <div className="r2-reference-list"><h4>{title}固定版本引用</h4><p className="r2-hint">已引用版本不会随源文件更换而自动改变。选择新版本后请保存草稿并重新检查。</p>{refs.map(ref => { const record = source.find(doc => doc.id === ref.fileId); const fixed = record?.versions.find(version => version.id === ref.versionId); const latest = record && currentDocument(record); return <div className="r2-reference-row" key={ref.fileId}><span><strong>{ref.label}</strong><small>固定第 {fixed?.version ?? '未知'} 版 · {fixed?.scan === 'passed' ? '可引用' : '需重新核对'}{latest && latest.id !== ref.versionId ? '；当前第 ' + latest.version + ' 版' : ''}</small></span>{editable && latest?.scan === 'passed' && latest.id !== ref.versionId && <button type="button" className="r2-secondary" onClick={() => update({ [kind === 'asset' ? 'assetReferences' : 'instrumentReferences']: refs.map(value => value.fileId === ref.fileId ? { ...value, versionId: latest.id } : value) })}>改用当前版本</button>}</div>; })}{!refs.length && <p>暂无固定引用文件。</p>}</div>;
  };
  return <section className="r2-kyb-card r2-asset-page r2-offering-page"><a className="r2-back" href={assetPath + asset.id + '?tab=offerings'}>← 返回发行管理</a><div className="r2-asset-heading"><div><span className="r2-kicker">{asset.number} · {asset.name}</span><h2>{draft.name || '发行方案'}</h2><p>当前状态：资料草稿 · {businessIssues.length} 项待核对。下一步：完善资料并检查发行准备。</p></div><span className="r2-status">草稿</span></div>
    {!editable && <p className="r2-info-banner">当前套餐或企业状态仅允许查看历史方案。</p>}
    <div className="r2-summary-grid"><div><small>关联资产</small><strong>{asset.name}</strong></div><div><small>权益结构确定版本</small><strong>{inherited?.name || '不可用'} · 第 {draft.instrumentVersion} 版</strong></div><div><small>每 Token 对应权利</small><strong>{inherited?.perToken || '待核对'} · {typeName[inherited?.type || ''] || '权益'}</strong></div><div><small>权益总份数</small><strong>{inherited?.totalTokens || '待核对'} Token</strong></div></div>
    <fieldset disabled={!editable} className="r2-instrument-fieldset"><section id="offering-information" className="r2-asset-step"><span className="r2-kicker">A</span><h3>发行信息</h3><p className="r2-hint">本期参数与资产事实、权益结构分开维护。保存草稿不会占用 Token 份数。</p><div className="r2-fields"><Field label="发行名称"><input value={draft.name} onChange={event => update({ name: event.target.value })} /></Field><Field label="投资者展示简介"><textarea value={draft.investorSummary} onChange={event => update({ investorSummary: event.target.value })} /></Field><Field label="本期发行 Token 份数"><input inputMode="numeric" value={draft.tokenCount} onChange={event => update({ tokenCount: event.target.value })} /></Field><Field label="每 Token 认购价格（U）"><input inputMode="decimal" value={draft.priceU} onChange={event => update({ priceU: event.target.value })} /></Field><Field label="单笔最低认购金额（U）"><input inputMode="decimal" value={draft.minimumU} onChange={event => update({ minimumU: event.target.value })} /></Field><Field label="计划最高募集金额（U）"><input value={max === null ? '待计算' : max} readOnly /></Field><Field label="认购开始时间"><input type="datetime-local" value={draft.startAt} onChange={event => update({ startAt: event.target.value })} /></Field><Field label="认购结束时间"><input type="datetime-local" value={draft.endAt} onChange={event => update({ endAt: event.target.value })} /></Field><Field label="显示时区"><input value={draft.timeZone} readOnly /></Field></div>{minimum && <p className="r2-notice">按整份 Token 计算，最低需购买 {minimum.tokens} 份，实际支付 {minimum.payable} U。</p>}{draft.tokenCount && (!/^\d+$/.test(draft.tokenCount) || draft.tokenCount === '0') && <p className="r2-error">请输入大于 0 的整数 Token 份数。</p>}</section>
    <section id="offering-investors" className="r2-asset-step"><span className="r2-kicker">B</span><h3>投资者认购条件</h3><div className="r2-fields"><div className="r2-kyb-field"><span>投资者类型</span><div className="r2-type-switch">{([['individual', '个人'], ['institution', '机构']] as const).map(([value, label]) => <label key={value}><input type="checkbox" checked={draft.investorTypes.includes(value)} onChange={event => update({ investorTypes: event.target.checked ? [...draft.investorTypes, value] : draft.investorTypes.filter(item => item !== value) })} />{label}</label>)}</div></div><Field label="适用地区" hint="请填写拟适用的地区；是否可面向该地区发行须另行确认。"><input value={draft.regions} onChange={event => update({ regions: event.target.value })} /></Field><Field label="投资者身份核验要求"><textarea value={draft.kycRequirement} onChange={event => update({ kycRequirement: event.target.value })} /></Field><Field label="锁仓安排"><select value={draft.lockMode} onChange={event => update({ lockMode: event.target.value as Offering['lockMode'], lockDays: '' })}><option value="none">不锁仓</option><option value="fixed">固定天数</option></select></Field>{draft.lockMode === 'fixed' && <Field label="锁仓天数"><input inputMode="numeric" value={draft.lockDays} onChange={event => update({ lockDays: event.target.value })} /></Field>}<Field label="投资者支付范围"><input value="OP Mainnet · USDT" readOnly /></Field></div><p className="r2-hint">不锁仓不代表免除法律上的转让限制；实际投资者资格与支付服务另行审核。</p></section>
    <section id="offering-readiness" className="r2-asset-step"><span className="r2-kicker">C</span><h3>发行准备</h3><div className="r2-fields"><Field label="企业最终结算收款钱包" hint="该钱包不是投资者直接付款地址。"><select value={draft.beneficiaryWalletId} onChange={event => update({ beneficiaryWalletId: event.target.value })}><option value="">请选择已验证的企业钱包</option>{eligibleWallets(tenant).map(item => <option key={item.id} value={item.id}>{item.name} · {item.address.slice(0, 8)}…{item.address.slice(-6)}</option>)}</select></Field><Field label="支付网络与币种"><input value="OP Mainnet · USDT" readOnly /></Field></div>{draft.beneficiaryWalletId && !wallet && <p className="r2-error">此前选定的钱包已不可用。请重新验证或选择其他企业钱包。</p>}<DocumentRow records={draft.documents} onChange={setDocuments} category="agreement" label="认购协议" tenant={tenant} readOnly={!editable} required /><DocumentRow records={draft.documents} onChange={setDocuments} category="risk" label="风险披露" tenant={tenant} readOnly={!editable} required />{referenceRows('asset')}{referenceRows('instrument')}
      {affectedRefs.length > 0 && <div className="r2-info-banner"><strong>引用文件版本已变化，发行方案需复核</strong>{affectedRefs.map(ref => <p key={ref.kind + ref.fileId}>{ref.label}：固定引用第 {ref.fixedVersion ?? '未知'} 版；当前第 {ref.currentVersion ?? '未知'} 版{ref.currentScan !== 'passed' ? '，当前版本不可引用' : ''}。</p>)}{editable && <button type="button" className="r2-secondary" onClick={reviewRefs}>确认固定版本并复核</button>}</div>}
      <div className="r2-readiness-grid"><div><h4>业务资料完整性</h4>{businessIssues.length ? <p>{businessIssues.length} 项待补充</p> : <p>资料已完备；仍需独立生产准入。</p>}{businessIssues.map((item, index) => <button type="button" key={item.field + index} onClick={() => document.getElementById(sectionIds[item.step])?.scrollIntoView({ behavior: 'smooth' })}>{item.field}：{item.message} →</button>)}</div><div><h4>真实生产准入</h4><p>尚未取得真实发行许可。</p>{productionReasons.map(reason => <p key={reason}>{reason}</p>)}</div></div>
    </section></fieldset>
    {issues.length > 0 && <p className="r2-error" role="alert">资料检查发现 {issues.length} 项待补充。</p>}{message && <p className={message.includes('失败') || message.includes('不允许') ? 'r2-error' : 'r2-notice'} role="status">{message}</p>}
    <div className="r2-kyb-actions">{editable && <><button type="button" className="r2-secondary" onClick={save}>保存草稿</button><button type="button" className="r2-secondary" onClick={check}>检查准备情况</button></>}<button type="button" className="r2-secondary" onClick={() => setPreview('working')}>预览投资者端</button><button type="button" className="r2-primary" onClick={() => setPreview('final')}>最终预览与确认 →</button></div>
    {preview && <div className="r2-file-preview-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setPreview(null); }}><section className="r2-file-preview-panel r2-offering-preview" role="dialog" aria-modal="true" aria-label="投资者端内部预览"><header><strong>{preview === 'final' ? '发行前最终预览' : '投资者端内部预览'}</strong><button type="button" onClick={() => setPreview(null)}>关闭预览</button></header><div className="r2-offering-preview-body"><p className="r2-info-banner">仅供企业内部核对，当前方案未公开，不能认购。{dirty ? '此预览包含尚未保存的输入。' : ''}</p><div className="r2-offering-investor-card"><small>{asset.category} / {asset.subtype}</small><h2>{asset.name}</h2><p>{asset.fields.description || '资产说明待完善'}</p><small>{asset.fields.city || '地区待完善'} · {asset.fields.buildingArea ? asset.fields.buildingArea + ' m²' : '面积待完善'}</small></div><h4>资产详情</h4><div className="r2-summary-grid"><div><small>资产位置</small><strong>{asset.fields.address || '待完善'}</strong></div><div><small>当前用途</small><strong>{asset.fields.usage || '待完善'}</strong></div><div><small>登记权利人</small><strong>{asset.fields.registeredOwner || '待完善'}</strong></div><div><small>参考估值</small><strong>{asset.fields.valuation ? asset.fields.valuation + ' U' : '待完善'}</strong></div></div><h3>{draft.name || '发行名称待完善'}</h3><p>{draft.investorSummary || '投资者展示简介待完善'}</p><div className="r2-summary-grid"><div><small>权益类型</small><strong>{typeName[inherited?.type || ''] || '待核对'}</strong></div><div><small>每 Token 对应权益</small><strong>{inherited?.perToken || '待核对'}</strong></div><div><small>本期发行份数</small><strong>{draft.tokenCount || '待填写'} Token</strong></div><div><small>每份认购价格</small><strong>{draft.priceU || '待填写'} U</strong></div><div><small>计划最高募集额</small><strong>{max || '待计算'} U</strong></div><div><small>认购期间</small><strong>{draft.startAt || '待填写'} 至 {draft.endAt || '待填写'} · {draft.timeZone}</strong></div></div><h4>投资者取得的权利</h4><p>{inherited?.rights || '权益说明待完善'}</p><h4>认购条件</h4><p>{draft.investorTypes.map(type => type === 'individual' ? '个人' : '机构').join('、') || '投资者类型待选择'} · {draft.regions || '适用地区待填写'} · {draft.kycRequirement || '身份核验要求待填写'}</p><p>最低认购 {minimum ? minimum.tokens + ' Token / ' + minimum.payable + ' U' : '待计算'} · {draft.lockMode === 'fixed' ? draft.lockDays + ' 天锁仓' : '不设置固定锁仓'}</p><p>支付范围：OP Mainnet · USDT。企业结算收款钱包：{wallet?.name || '待选择'}。</p><h4>法律文件与风险披露</h4>{draft.documents.map(record => <DocumentRow key={record.id} records={draft.documents} onChange={() => {}} category={record.category} label={record.label} tenant={tenant} readOnly />)}{!draft.documents.length && <p>认购协议及风险披露待上传。</p>}<p>资产文件 {draft.assetReferences.length} 项、权益文件 {draft.instrumentReferences.length} 项固定版本引用。</p>{preview === 'final' && <><label className="r2-check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />我已核对本次投资者展示信息及固定文件版本。</label><button type="button" className="r2-primary" disabled={!confirmed} onClick={() => { setPreview(null); setMessage(plan === 'standard' ? '真实发行尚未获准：法律、技术、支付及资金准入需独立完成。当前方案保持草稿。' : 'Free 可保存正式发行方案并内部预览；真实发行需 Standard 及全部生产准入。当前方案保持草稿。'); }}>确认并检查发布资格</button></>}</div></section></div>}
  </section>;
}
