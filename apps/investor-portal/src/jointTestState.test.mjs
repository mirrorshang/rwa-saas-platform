import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visibleOfferings } from './domain.ts';
import { JOINT_TEST_APPLICATIONS, JOINT_TEST_LISTINGS, JOINT_TEST_PUBLICATIONS, jointTestEnabled, loadJointOfferings, marketCatalog } from './jointTestState.ts';

const source = JSON.parse(fs.readFileSync(new URL('./generated/published-offerings.json', import.meta.url), 'utf8'))[0];
const id = `${source.issuer.slug}--${source.source.offeringId}`;
const application = { offeringId: id, publicationId: source.source.publicationId, requestedAt: '2026-11-30T10:00:00Z' };
const storage = (sale, decisions = [], applications = []) => ({ getItem(key) {
  if (key === JOINT_TEST_PUBLICATIONS) return JSON.stringify([{ dto: source, sale }]);
  if (key === JOINT_TEST_LISTINGS) return JSON.stringify(decisions);
  if (key === JOINT_TEST_APPLICATIONS) return JSON.stringify(applications);
  return key === 'rwa-v11-joint-enabled' ? '1' : null;
} });
const images = { residence: 'residence.svg', debt: 'debt.svg' };

test('joint state is restricted to an explicit local browser session', () => {
  assert.equal(jointTestEnabled(storage({ status: '未开放', capacity: 100 }), '127.0.0.1', true), true);
  assert.equal(jointTestEnabled(storage({ status: '未开放', capacity: 100 }), 'example.com'), false);
});

test('Issuer sale opens V and one independent approved/listed decision opens M with the same capacity', () => {
  const sale = { status: 'Sandbox 认购中', capacity: 250 };
  const [pending] = loadJointOfferings(storage(sale), images);
  assert.equal(pending.id, id);
  assert.equal(pending.status, '认购中');
  assert.equal(pending.availableUnits, 250);
  assert.equal(pending.priceCents, Math.round(source.offering.unitPriceU * 100));
  assert.equal(visibleOfferings([pending], { kind: 'v', issuerSlug: source.issuer.slug }).length, 1);
  assert.equal(visibleOfferings([pending], { kind: 'm' }).length, 0);
  const decision = { offeringId: id, publicationId: source.source.publicationId, channel: 'M', review: '已批准', publication: '已上架' };
  assert.equal(visibleOfferings(loadJointOfferings(storage(sale, [decision]), images), { kind: 'm' }).length, 0);
  const [listed] = loadJointOfferings(storage(sale, [decision], [application]), images);
  assert.equal(visibleOfferings([listed], { kind: 'm' }).length, 1);
  assert.equal(listed.availableUnits, pending.availableUnits);
  for (const publication of ['未上架', '已暂停', '已下架', '上架失败']) {
    const [hidden] = loadJointOfferings(storage(sale, [{ ...decision, publication }], [application]), images);
    assert.equal(visibleOfferings([hidden], { kind: 'm' }).length, 0, publication);
  }
  assert.equal(visibleOfferings(loadJointOfferings(storage(sale, [decision, decision], [application]), images), { kind: 'm' }).length, 0);
  assert.equal(visibleOfferings(loadJointOfferings(storage(sale, [decision], [{ ...application, publicationId: 'older-version' }]), images), { kind: 'm' }).length, 0);
  assert.equal(visibleOfferings(loadJointOfferings(storage(sale, [{ ...decision, publicationId: 'older-version' }], [application]), images), { kind: 'm' }).length, 0);
});

test('closed or malformed Issuer sale never becomes subscribable', () => {
  for (const status of ['未开放', '已结束']) {
    const [row] = loadJointOfferings(storage({ status, capacity: 250 }), images);
    assert.equal(row.maxUnits, 0);
    assert.notEqual(row.status, '认购中');
  }
  const [soldOut] = loadJointOfferings(storage({ status: 'Sandbox 认购中', capacity: 0 }), images);
  assert.equal(soldOut.status, '已售罄');
  assert.equal(soldOut.maxUnits, 0);
});

test('local fixtures do not become Issuer publication projections',()=>{
 const local={getItem:key=>['rwa-v11-joint-enabled','rwa-v11-joint-fixture-mode'].includes(key)?'1':null};
 assert.equal(jointTestEnabled(local,'127.0.0.1',true),false);
 assert.equal(jointTestEnabled(storage({status:'未开放',capacity:100}),'127.0.0.1',false),false);
});

test('M demo uses its own catalog over old Issuer data without replacing existing M decisions', () => {
  const rows = new Map([
    [JOINT_TEST_PUBLICATIONS, JSON.stringify([{ dto: source, sale: { status: '已结束', capacity: 0 } }])],
    ['rwa-v11-demo-business-date', '2000-01-01'],
  ]);
  const original = new Map(rows);
  const saved = { getItem: key => rows.get(key) ?? null };
  const demo = {
    [JOINT_TEST_PUBLICATIONS]: JSON.stringify([{ dto: source, sale: { status: 'Sandbox 认购中', capacity: 250 } }]),
    [JOINT_TEST_APPLICATIONS]: JSON.stringify([application]),
    [JOINT_TEST_LISTINGS]: JSON.stringify([{ ...application, channel: 'M', review: '已批准', publication: '已上架' }]),
  };
  const catalog = marketCatalog(saved, demo);
  const projects = visibleOfferings(loadJointOfferings(catalog, images), { kind: 'm' });
  assert.equal(projects.length, 1);
  assert.equal(projects[0].availableUnits, 250);
  assert.equal(catalog.getItem('rwa-v11-demo-business-date'), null);
  assert.deepEqual(rows, original);
  assert.equal(marketCatalog(saved, undefined), saved);
  rows.set(JOINT_TEST_LISTINGS, '[]');
  assert.equal(marketCatalog(saved, demo), saved);
  rows.delete(JOINT_TEST_LISTINGS);
  rows.set(JOINT_TEST_APPLICATIONS, JSON.stringify([application]));
  assert.equal(marketCatalog(saved, demo), saved);
});
