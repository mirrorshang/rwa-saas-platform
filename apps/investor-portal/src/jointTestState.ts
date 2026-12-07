import { demoHostEnabled, testHostEnabled } from './testHost.ts';
import type { Offering } from './domain.ts';
import { loadPublishedDisclosures } from './publishedDisclosure.ts';
import type { LocalListingDecision } from './localListing.ts';

export const JOINT_TEST_ENABLED = 'rwa-v11-joint-enabled';
export const JOINT_TEST_PUBLICATIONS = 'rwa-v11-joint-publications';
export const JOINT_TEST_LISTINGS = 'rwa-v11-joint-listings';
export const JOINT_TEST_APPLICATIONS = 'rwa-v11-joint-applications';

export const isLoopbackHost = (hostname: string) => hostname === '127.0.0.1' || hostname === 'localhost';

export const testSessionEnabled = (storage: Pick<Storage, 'getItem'>, hostname: string, capability = testHostEnabled()) =>
  demoHostEnabled() || (capability && isLoopbackHost(hostname) && storage.getItem(JOINT_TEST_ENABLED) === '1');

export const jointTestEnabled = (storage: Pick<Storage, 'getItem'>, hostname: string, capability = testHostEnabled()) =>
  testSessionEnabled(storage,hostname,capability) && (demoHostEnabled() || storage.getItem('rwa-v11-joint-fixture-mode') !== '1');

type Envelope = { dto: unknown; sale: { status?: string; capacity?: number; businessDate?: string } };

/** Only the local joint console can supply sale and M Listing state; DTO financial terms stay Issuer sourced. */
export function loadJointOfferings(storage: Pick<Storage, 'getItem'>, images: { residence: string; debt: string }): Offering[] {
  const raw = JSON.parse(storage.getItem(JOINT_TEST_PUBLICATIONS) || '[]') as unknown;
  const decisions = JSON.parse(storage.getItem(JOINT_TEST_LISTINGS) || '[]') as unknown;
  const applications = JSON.parse(storage.getItem(JOINT_TEST_APPLICATIONS) || '[]') as unknown;
  if (!Array.isArray(raw) || !Array.isArray(decisions) || !Array.isArray(applications)) throw new Error('联合测试状态结构无效');
  const envelopes = raw as Envelope[];
  const eligibleDecisions = (decisions as LocalListingDecision[]).filter(decision =>
    envelopes.some(row => {
      const dto = row.dto as { issuer?: { slug?: string }; source?: { offeringId?: string; publicationId?: string } };
      return `${dto.issuer?.slug}--${dto.source?.offeringId}` === decision.offeringId &&
        decision.publicationId === dto.source?.publicationId &&
        applications.some(application => application?.offeringId === decision.offeringId && application?.publicationId === dto.source?.publicationId);
    }));
  const rows = loadPublishedDisclosures(envelopes.map(row => row.dto), images, [], eligibleDecisions);
  const businessDate = storage.getItem('rwa-v11-demo-business-date');
  return rows.map((row, index) => {
    const sale = envelopes[index]?.sale;
    if (!sale || !Number.isSafeInteger(sale.capacity) || (sale.capacity as number) < 0 || !['未开放', 'Sandbox 认购中', '已结束'].includes(sale.status || '')) throw new Error('联合测试销售状态无效');
    const status = businessDate && row.opensAt && row.closesAt ? businessDate < row.opensAt ? '未开放' : businessDate > row.closesAt ? '已结束' : 'Sandbox 认购中' : sale.status;
    const open = status === 'Sandbox 认购中' && sale.capacity! > 0;
    return { ...row, status: open ? '认购中' : status === '已结束' ? '已结束' : sale.capacity === 0 ? '已售罄' : '即将开放', maxUnits: open ? sale.capacity! : 0, availableUnits: open ? sale.capacity! : 0 };
  });
}
