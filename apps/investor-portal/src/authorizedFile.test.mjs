import test from 'node:test';
import assert from 'node:assert/strict';
import { FILE_UNAVAILABLE, loadAuthorizedFile } from './authorizedFile.ts';

const offering = { sourcePublicationId: 'PUB-1', documents: [] };
const file = { id: 'FILE-1', name: 'Authorized-Rights.pdf', version: 'v2', status: '可引用', visibility: '公开' };
const channel = { kind: 'v', issuerSlug: 'issuer' };
const expiresAt = '2030-01-01T00:00:00Z';
const metadata = (overrides = {}) => ({ file: { id: file.id, name: file.name, version: 2, status: '可引用', visibility: '公开', ...overrides }, accessUrl: 'https://files.example.test/authorized.pdf', expiresAt });
const permission = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const pdf = () => new Response(new Blob(['%PDF-1.7\nreal-authorized-fixture'], { type: 'application/pdf' }), { status: 200, headers: { 'content-type': 'application/pdf' } });
const now = Date.parse('2026-12-02T00:00:00Z');

test('authorized snapshot file is fetched through the exact publication, ID and version before offering view/download bytes', async () => {
  const calls = [];
  const fetcher = async (url, options) => { calls.push([url, options]); return calls.length === 1 ? permission(metadata()) : pdf(); };
  const result = await loadAuthorizedFile(offering, file, channel, fetcher, now);
  assert.equal(result.name, 'Authorized-Rights.pdf');
  assert.ok(result.blob.size > 0);
  assert.deepEqual(calls.map(([url]) => url), ['/api/v1/public-disclosures/PUB-1/files/FILE-1?version=2&channel=V', 'https://files.example.test/authorized.pdf']);
  assert.equal(calls[0][1].credentials, 'same-origin');
});

test('missing file or publication produces no retrieval request', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return permission(metadata()); };
  assert.deepEqual(await loadAuthorizedFile({ ...offering, sourcePublicationId: undefined }, file, channel, fetcher, now), { error: FILE_UNAVAILABLE });
  assert.deepEqual(await loadAuthorizedFile(offering, { ...file, id: undefined }, channel, fetcher, now), { error: FILE_UNAVAILABLE });
  assert.equal(calls, 0);
});

test('unpublished or unauthorized file cannot be downloaded', async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return permission(metadata()); };
  assert.deepEqual(await loadAuthorizedFile(offering, { ...file, visibility: '内部' }, channel, fetcher, now), { error: FILE_UNAVAILABLE });
  assert.deepEqual(await loadAuthorizedFile(offering, { ...file, status: '待扫描' }, channel, fetcher, now), { error: FILE_UNAVAILABLE });
  assert.deepEqual(await loadAuthorizedFile(offering, file, channel, async () => permission({}, 403), now), { error: FILE_UNAVAILABLE });
  assert.equal(calls, 0);
});

test('wrong file version and stale historic file cannot be substituted', async () => {
  const wrongVersion = await loadAuthorizedFile(offering, file, channel, async () => permission(metadata({ version: 1 })), now);
  assert.deepEqual(wrongVersion, { error: FILE_UNAVAILABLE });
  const wrongFile = await loadAuthorizedFile(offering, file, channel, async () => permission(metadata({ id: 'HISTORIC-FILE' })), now);
  assert.deepEqual(wrongFile, { error: FILE_UNAVAILABLE });
  const wrongName = await loadAuthorizedFile(offering, file, channel, async () => permission(metadata({ name: 'Other.pdf' })), now);
  assert.deepEqual(wrongName, { error: FILE_UNAVAILABLE });
});

test('expired or failed authorized link reports an unavailable file', async () => {
  const expired = await loadAuthorizedFile(offering, file, channel, async () => permission({ ...metadata(), expiresAt: '2025-01-01T00:00:00Z' }), now);
  assert.deepEqual(expired, { error: FILE_UNAVAILABLE });
  const broken = await loadAuthorizedFile(offering, file, channel, async (url) => url.startsWith('/api/') ? permission(metadata()) : new Response('', { status: 404 }), now);
  assert.deepEqual(broken, { error: FILE_UNAVAILABLE });
  const html = await loadAuthorizedFile(offering, file, channel, async (url) => url.startsWith('/api/') ? permission(metadata()) : new Response('<html>fallback</html>', { headers: { 'content-type': 'text/html' } }), now);
  assert.deepEqual(html, { error: FILE_UNAVAILABLE });
});
