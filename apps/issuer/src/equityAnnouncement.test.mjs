import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { saveEquityAnnouncement, publishEquityAnnouncement, jointEquityAnnouncements } from './equityAnnouncement.ts';
import { DIRECT_EQUITY_SUBTYPE } from './directEquity.ts';

const state = () => ({ ...emptyState, sandboxClock: '2026-12-09', portal: { ...emptyState.portal, slug: 'cedar' }, assets: [{ id: 'AST-E', subtype: DIRECT_EQUITY_SUBTYPE, name: '普通股' }], offerings: [{ id: 'OFF-E', assetId: 'AST-E', equity: { transaction: 'new_issue' }, publicationStatus: 'Sandbox 已发布' }], publications: [{ id: 'PUB-E', offeringId: 'OFF-E', confirmedOffering: { issuer: { slug: 'cedar' } } }] });
test('announcements need content, evidence for resolutions and meeting guidance', () => {
  const input = { assetId: 'AST-E', type: '会议决议', title: '决议', body: '同意分红', audience: 'registered' };
  assert.match(saveEquityAnnouncement(state(), input).error, /依据/);
  const meeting = { ...input, type: '股东会议通知' };
  assert.match(saveEquityAnnouncement(state(), meeting).error, /会议/);
});
test('draft cannot be published without a source; published version stays immutable', () => {
  const input = { assetId: 'AST-E', type: '经营/财务信息', title: '经营公告', body: '季度经营进展', audience: 'registered' };
  const draft = saveEquityAnnouncement(state(), input);
  assert.equal(draft.error, undefined);
  const published = publishEquityAnnouncement(draft.state, draft.announcement.id, '2026-12-09T10:00:00Z');
  assert.equal(published.error, undefined);
  assert.equal(jointEquityAnnouncements(published.state)[0].publicationIds[0], 'PUB-E');
  assert.match(saveEquityAnnouncement(published.state, { ...input, id: draft.announcement.id, title: '更改' }).error, /已发布/);
  assert.equal(publishEquityAnnouncement(published.state, draft.announcement.id, '2026-12-09T10:00:00Z').changed, false);
});
