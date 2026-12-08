import type { Channel, Offering } from './domain.ts';

type PublicFile = Offering['documents'][number];
type FileFetcher = typeof fetch;
export type AuthorizedFileResult = { blob: Blob; name: string } | { error: string };
export const FILE_UNAVAILABLE = '文件暂不可查看';

/** An advertised file reference is not a document. Only the authenticated file API may supply its bytes. */
export async function loadAuthorizedFile(
  offering: Offering, document: PublicFile, channel: Channel, fetcher: FileFetcher = fetch, now = Date.now(),
): Promise<AuthorizedFileResult> {
  const version = /^v([1-9]\d*)$/.exec(document.version);
  if (!offering.sourcePublicationId || !document.id || !version || document.status !== '可引用' || document.visibility !== '公开')
    return { error: FILE_UNAVAILABLE };
  const endpoint = `/api/v1/public-disclosures/${encodeURIComponent(offering.sourcePublicationId)}/files/${encodeURIComponent(document.id)}?version=${version[1]}&channel=${channel.kind === 'm' ? 'M' : 'V'}`;
  try {
    const permission = await fetcher(endpoint, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    if (!permission.ok || !permission.headers.get('content-type')?.toLowerCase().includes('application/json')) return { error: FILE_UNAVAILABLE };
    const result = await permission.json();
    const file = result?.file;
    if (file?.id !== document.id || file?.version !== Number(version[1]) || file?.name !== document.name
      || file?.visibility !== '公开' || file?.status !== '可引用'
      || !Number.isFinite(Date.parse(result?.expiresAt)) || Date.parse(result.expiresAt) <= now)
      return { error: FILE_UNAVAILABLE };
    const url = new URL(result?.accessUrl);
    const localOrigin = typeof location === 'undefined' ? '' : location.origin;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.origin === localOrigin && /^(localhost|127\.0\.0\.1)$/.test(url.hostname)))
      return { error: FILE_UNAVAILABLE };
    const response = await fetcher(url.toString(), { credentials: 'omit' });
    const contentType = response.headers.get('content-type')?.toLowerCase() || '';
    if (!response.ok || !contentType || /(?:text\/html|application\/json|text\/plain)/.test(contentType)) return { error: FILE_UNAVAILABLE };
    const blob = await response.blob();
    if (!blob.size) return { error: FILE_UNAVAILABLE };
    return { blob, name: file.name };
  } catch {
    return { error: FILE_UNAVAILABLE };
  }
}
