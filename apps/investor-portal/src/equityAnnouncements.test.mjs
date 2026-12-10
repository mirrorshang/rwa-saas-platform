import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleEquityAnnouncements } from './equityAnnouncements.ts';
const channel = { kind: 'm' }, account = { id: 'ACC-1' };
const offering = { id: 'cedar--OFF-1', sourcePublicationId: 'PUB-1', issuerSlug: 'cedar', listing: 'active' };
const notice = { id: 'ANN-1', assetId: 'AST-1', issuerSlug: 'cedar', offeringIds: [offering.id], publicationIds: ['PUB-1'], status: 'published', publishedAt: '2026-12-09T10:00:00Z', audience: 'registered', type: '股东会议通知', title: '会议', body: '议案', version: 1 };
const order = { id: 'ORD-1', accountId: account.id, channelPath: '/m', offeringId: offering.id, sourcePublicationId: 'PUB-1', registration: 'confirmed' };
test('registered notices require a matched registered order on the current channel', () => {
  assert.equal(visibleEquityAnnouncements([notice], [offering], channel, account, [order], true).length, 1);
  assert.equal(visibleEquityAnnouncements([notice], [offering], channel, { id: 'OTHER' }, [order], false).length, 0);
  assert.equal(visibleEquityAnnouncements([notice], [offering], { kind: 'v', issuerSlug: 'cedar' }, account, [order], false).length, 0);
  assert.equal(visibleEquityAnnouncements([notice], [offering], channel, account, [{ ...order, registration: 'pending' }], false).length, 0);
  assert.equal(visibleEquityAnnouncements([notice], [{ ...offering, sourcePublicationId: 'OTHER' }], channel, account, [order], false).length, 0);
});
test('public notices follow the listing while old M shareholders retain registered notices', () => {
  const publicNotice = { ...notice, id: 'ANN-2', audience: 'public' };
  assert.equal(visibleEquityAnnouncements([publicNotice], [offering], channel, null, [], false).length, 1);
  assert.equal(visibleEquityAnnouncements([publicNotice], [{ ...offering, listing: 'pending' }], channel, null, [], true).length, 0);
  assert.equal(visibleEquityAnnouncements([notice], [{ ...offering, listing: 'pending' }], channel, account, [order], true).length, 1);
});
