import { basePath, visibleOfferings, type Channel, type Offering } from './domain.ts';
import type { AccountRecord } from './account.ts';
import { jointTestEnabled } from './jointTestState.ts';
import type { MockOrder } from './subscription.ts';

export const JOINT_TEST_EQUITY_ANNOUNCEMENTS = 'rwa-v11-joint-equity-announcements';
export type EquityAnnouncement = {
  id: string; assetId: string; issuerSlug: string; offeringIds: string[]; publicationIds: string[];
  type: string; title: string; body: string; audience: 'public' | 'registered';
  status: 'published'; publishedAt: string; version: number;
  meetingAt?: string; meetingTimezone?: string; meetingAccess?: string; agenda?: string; votingGuidance?: string;
  attachment?: { name: string; version?: number; status?: string; visibility?: string };
};

export function readEquityAnnouncements(storage: Pick<Storage, 'getItem'>, hostname: string): EquityAnnouncement[] {
  if (!jointTestEnabled(storage, hostname)) return [];
  try {
    const rows: unknown = JSON.parse(storage.getItem(JOINT_TEST_EQUITY_ANNOUNCEMENTS) || '[]');
    if (!Array.isArray(rows)) return [];
    return rows.filter((row): row is EquityAnnouncement => row && typeof row.id === 'string'
      && typeof row.issuerSlug === 'string' && Array.isArray(row.offeringIds) && Array.isArray(row.publicationIds)
      && row.offeringIds.length === row.publicationIds.length && row.offeringIds.length > 0
      && row.offeringIds.every((id: unknown) => typeof id === 'string') && row.publicationIds.every((id: unknown) => typeof id === 'string')
      && typeof row.title === 'string' && typeof row.body === 'string' && typeof row.type === 'string'
      && (row.audience === 'public' || row.audience === 'registered') && row.status === 'published'
      && typeof row.publishedAt === 'string' && Number.isFinite(Date.parse(row.publishedAt)));
  } catch { return []; }
}

export function visibleEquityAnnouncements(
  notices: readonly EquityAnnouncement[], all: readonly Offering[], channel: Channel,
  account: AccountRecord | null, orders: readonly MockOrder[], noListings = false,
): EquityAnnouncement[] {
  const publicIds = new Set(visibleOfferings([...all], channel, noListings).map(row => row.id));
  return notices.filter(notice => notice.issuerSlug && notice.offeringIds.some((id, index) => {
    const offering = all.find(row => row.id === id && row.issuerSlug === notice.issuerSlug
      && row.sourcePublicationId === notice.publicationIds[index]);
    if (!offering) return false;
    if (notice.audience === 'public') return publicIds.has(id);
    return !!account && orders.some(order => order.accountId === account.id && order.channelPath === basePath(channel)
      && order.offeringId === id && order.sourcePublicationId === notice.publicationIds[index]
      && order.registration === 'confirmed');
  }));
}
