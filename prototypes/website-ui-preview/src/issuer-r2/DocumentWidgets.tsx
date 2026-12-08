import { useEffect, useState, type ChangeEvent } from 'react';
import { appendDocument, currentDocument, readDocument, storeDocument, type DocumentRecord } from './data/assets';

export function DocumentRow({ records, onChange, category, label, tenant, readOnly = false, required = false, formats = 'proof' }: { records: DocumentRecord[]; onChange: (next: DocumentRecord[]) => void; category: string; label: string; tenant: string; readOnly?: boolean; required?: boolean; formats?: 'proof' | 'image' | 'video' }) {
  const record = category === 'other' ? records.find(item => item.category === 'other' && item.label === label) : records.find(item => item.category === category);
  const current = record && currentDocument(record);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ url: string; mime: string; name: string } | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    setError(''); setBusy(true);
    try { const version = await storeDocument(file, tenant, formats); onChange(appendDocument(records, category, label, version)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : '上传失败，请重试。'); }
    finally { setBusy(false); }
  };
  const show = async (id: string) => {
    setError(''); try { const file = await readDocument(id); if (!file) { setError('文件内容不可用，请联系支持。'); return; } setPreview({ url: URL.createObjectURL(file), mime: file.type, name: file.name }); }
    catch { setError('文件预览失败，请重试。'); }
  };
  const status = busy ? '上传中' : !current ? '未上传' : current.scan === 'passed' ? '可引用' : current.scan === 'failed' ? '扫描失败，请更换' : '待安全扫描';
  return <div className="r2-doc-row"><div><strong>{label}{required && <b> *</b>}</strong><span className={current?.scan === 'failed' ? 'r2-doc-state bad' : 'r2-doc-state'}>{status}</span>{current && <small>{current.name} · 第 {current.version} 版 · {new Date(current.uploadedAt).toLocaleString('zh-CN')} · {(current.size / 1024).toFixed(0)} KB</small>}</div><div className="r2-doc-actions">{current && <button type="button" onClick={() => void show(current.id)}>查看</button>}{!readOnly && <label className="r2-secondary">{current ? '更换' : '上传文件'}<input aria-label={'上传' + label} type="file" accept={formats === 'image' ? '.jpg,.jpeg,.png' : formats === 'video' ? '.mp4' : '.pdf,.jpg,.jpeg,.png'} onChange={event => void upload(event)} hidden /></label>}</div>{error && <p role="alert" className="r2-error">{error}</p>}{record && record.versions.length > 1 && <details><summary>历史版本（{record.versions.length - 1}）</summary>{record.versions.filter(item => item.id !== record.currentVersionId).map(item => <p key={item.id}>第 {item.version} 版 · {item.name} · {item.scan === 'passed' ? '扫描通过' : '不可引用'} <button type="button" onClick={() => void show(item.id)}>查看</button></p>)}</details>}
    {preview && <div className="r2-file-preview-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setPreview(null); }}><section className="r2-file-preview-panel" role="dialog" aria-modal="true" aria-label={preview.name}><header><strong>{preview.name}</strong><button type="button" onClick={() => setPreview(null)}>关闭预览</button></header>{preview.mime === 'application/pdf' ? <iframe title={preview.name} src={preview.url} /> : preview.mime === 'video/mp4' ? <video controls src={preview.url} /> : <img alt={preview.name} src={preview.url} />}</section></div>}
  </div>;
}
