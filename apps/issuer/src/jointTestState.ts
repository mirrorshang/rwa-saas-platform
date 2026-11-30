import type { AppState } from './data.ts';
import { buildPublishedOfferingDisclosure } from './v11PublishedDisclosure.ts';

export const JOINT_TEST_ENABLED = 'rwa-v11-joint-enabled';
export const JOINT_TEST_PUBLICATIONS = 'rwa-v11-joint-publications';
export const JOINT_TEST_APPLICATIONS = 'rwa-v11-joint-applications';

export function jointTestEnabled(storage: Pick<Storage, 'getItem'>, hostname: string): boolean {
  return (hostname === '127.0.0.1' || hostname === 'localhost') && storage.getItem(JOINT_TEST_ENABLED) === '1';
}

/** Local browser test only: the fixed Issuer publication is authoritative; the sale status remains dynamic. */
export function jointPublications(state: AppState) {
  return state.publications.flatMap(publication => {
    const offering = state.offerings.find(row => row.id === publication.offeringId);
    if (!offering || offering.publicationStatus !== 'Sandbox 已发布') return [];
    try {
      return [{ dto: buildPublishedOfferingDisclosure(publication), sale: {
        status: offering.subscriptionStatus,
        capacity: offering.tokens,
        businessDate: state.sandboxClock,
      } }];
    } catch {
      return [];
    }
  });
}

export function publishJointState(storage: Pick<Storage, 'getItem' | 'setItem'>, state: AppState): void {
  const raw = JSON.stringify(jointPublications(state));
  if (storage.getItem(JOINT_TEST_PUBLICATIONS) !== raw) storage.setItem(JOINT_TEST_PUBLICATIONS, raw);
}

export function submitJointListingApplication(storage: Pick<Storage, 'getItem' | 'setItem'>, publicationId: string, offeringId: string, issuerSlug: string, at: string): boolean {
  const id = `${issuerSlug}--${offeringId}`;
  const raw = JSON.parse(storage.getItem(JOINT_TEST_APPLICATIONS) || '[]') as unknown;
  if (!Array.isArray(raw) || !publicationId || !offeringId || !issuerSlug) return false;
  if (raw.some(row => row?.offeringId === id && row?.publicationId === publicationId)) return false;
  storage.setItem(JOINT_TEST_APPLICATIONS, JSON.stringify([...raw, { offeringId: id, publicationId, requestedAt: at }]));
  return true;
}
