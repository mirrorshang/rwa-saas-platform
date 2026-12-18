import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { loadAuthorizedFile } from './authorizedFile';
import { DemoDocumentPreview } from './DemoDocumentPreview';
import type { Channel, Offering } from './domain';
import { documentLabel } from './formalCopy';
import { demoHostEnabled } from './testHost';

type Props = { offering: Offering; channel: Channel };
type ProjectDocument = Offering['documents'][number];
export const fileTitle = (file: ProjectDocument) => documentLabel(file.category || file.name);
const version = (file: ProjectDocument) => file.version.replace(/^Mock\s*/i, '');

export function DocumentList({ offering, open }: { offering: Offering; open: (index: number) => void }) {
  if (!offering.documents.length) return <p>暂无可阅读的文件。</p>;
  return <div className="project-files">
    {offering.documents.map((file, index) =>
      <button type="button" key={file.id || file.name} onClick={() => open(index)} aria-haspopup="dialog">
        <strong>《{fileTitle(file)}》</strong><small>{version(file)}</small><span>查看文件 ↗</span>
      </button>)}
  </div>;
}

function FileContent({ offering, channel, file }: Props & { file: ProjectDocument }) {
  const [original, setOriginal] = useState<{ url: string; type: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(100);
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    loadAuthorizedFile(offering, file, channel).then(result => {
      if (!active) return;
      if ('blob' in result) {
        url = URL.createObjectURL(result.blob);
        setOriginal({ url, type: result.blob.type.split(';')[0], name: result.name });
      }
      setLoading(false);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [offering, file, channel]);

  const pdf = original?.type === 'application/pdf';
  const image = original && ['image/png', 'image/jpeg', 'image/webp'].includes(original.type);
  const preview = !loading && !original && demoHostEnabled();
  return <>
    <div className="reader-tools">
      <span>{version(file)} · {loading ? '正在核验原件' : original ? '已核验原件' : '原件暂不可用'}</span>
      {(preview || image) && <div>
        <button type="button" aria-label="缩小" disabled={zoom <= 75} onClick={() => setZoom(zoom - 25)}>−</button>
        <output>{zoom}%</output>
        <button type="button" aria-label="放大" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>＋</button>
      </div>}
      {original && <a className="text-link" href={original.url} download={/^Sandbox-/i.test(original.name) ? fileTitle(file) + '-' + version(file) + (original.name.match(/\.[a-z0-9]+$/i)?.[0] || '') : original.name}>下载原件</a>}
    </div>
    <div className="reader-body" tabIndex={0}>
      {original && pdf ? <iframe title={fileTitle(file)} src={original.url} /> :
        original && image ? <img alt={fileTitle(file)} src={original.url} style={{width: zoom + '%'}} /> :
        preview ? <article style={{ fontSize: zoom / 100 * 16 }}>
          <DemoDocumentPreview offering={offering} document={file} />
        </article> : !loading && <p>{original ? '请下载原件阅读。' : '原件暂不可用，请联系发行企业。'}</p>}
    </div>
  </>;
}

export function DocumentReader({ offering, channel, initialIndex, close }: Props & {
  initialIndex: number; close: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const file = offering.documents[index];
  return <dialog className="file-reader" ref={dialog} aria-labelledby="reader-heading"
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="reader-header">
      <div><small>{offering.title}</small><h2 id="reader-heading">{fileTitle(file)}</h2></div>
      <button type="button" aria-label="关闭文件" onClick={close}>×</button>
    </div>
    <FileContent key={index} offering={offering} channel={channel} file={file} />
    <div className="reader-footer">
      <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)}>← 上一份</button>
      <span>{index + 1} / {offering.documents.length}</span>
      <button type="button" disabled={index === offering.documents.length - 1} onClick={() => setIndex(index + 1)}>下一份 →</button>
      <button type="button" className="reader-done" onClick={close}>关闭</button>
    </div>
  </dialog>;
}
