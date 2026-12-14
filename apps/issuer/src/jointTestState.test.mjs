import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { JOINT_TEST_APPLICATIONS, JOINT_TEST_PUBLICATIONS, JOINT_TEST_INCOME, JOINT_TEST_CLAIM_EVENTS, JOINT_TEST_CLAIM_OUTCOMES, JOINT_TEST_ISSUER_OUTCOMES, jointClaimEvents, jointPaidIncomes, jointPublications, jointTestEnabled, publishJointState, submitJointListingApplication, syncJointClaimRequests, syncJointIssuerOutcomes } from './jointTestState.ts';
import { syncJointOrders } from './jointOrderSync.ts';
import { readinessFingerprint } from './issuerModule02.ts';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {ensureProjects} from './issuerModule01.ts';
import {confirmAndLaunchSandboxOffering} from './issuerOfferingLaunch.ts';

const file = (id, category) => ({ id, name: `${category}.pdf`, category, status: '可引用', version: 1, visibility: '公开' });
const asset = { id: 'AST', name: '迪拜住宅', category: '房地产', subtype: '住宅物业', version: 2, status: 'Ready', location: 'Dubai, UAE', moneySchemaVersion: 1, details: { address: 'Dubai Marina, UAE', agreedPriceAmount: '2000000', agreedPriceCurrency: 'AED', appraisalAmount: '1900000', appraisalCurrency: 'AED', monthlyRentAmount: '10000', monthlyRentCurrency: 'AED', netRentAmount: '8500', netRentCurrency: 'AED' }, publicFields: ['address', 'netRentAmount'], files: [] };
const instrument = { id: 'INS', type: '收益参与权', status: 'Ready', version: 'v2', totalRights: 100, tokenCap: 100, termsSchemaVersion: 2, mappingSchemaVersion: 2, legalUnitsPerToken: 1, mappingBasisFileId: 'FI', mappingBasisFileVersion: 1, mappingConfirmedAt: '2026-11-30T08:00:00Z', files: [file('FI', '核心协议')], terms: { responsibleParty: 'Dubai Issuer Ltd', rightsDescription: '租金收益参与', startDate: '2026-12-01', maturityDate: '2027-12-01', tokenLegalMapping: '每 Token 对应 1 份收益参与权益单位', revenueSource: '核实租金', distributableBasis: '核实净租金', participationRate: '50', frequency: '每月', expiryArrangement: '到期终止' }, spvMode: '不涉及' };
const publication = { id: 'PUB', offeringId: 'OFF', environment: 'Sandbox', publishedAt: '2026-11-30T10:00:00Z', confirmedOffering: { confirmedAt: '2026-11-30T09:00:00Z', disclosureSchemaVersion: 2, asset, instrument, issuer: { legalName: 'Dubai Issuer Ltd', jurisdiction: 'UAE', slug: 'dubai-issuer' }, disclosureFiles: [file('FO', '发行披露')], offeringTerms: { name: '迪拜住宅首期', round: '第 1 期', tokens: 100, price: 100, minimum: 100, start: '2026-12-01', end: '2027-01-01', summary: '核实净租金参与', riskDisclosure: '空置风险' }, returnDisclosure: { kind: '未提供' } } };

test('only an explicit loopback session enables joint state', () => {
  const enabled = { getItem: key => key === 'rwa-v11-joint-enabled' ? '1' : null };
  assert.equal(jointTestEnabled(enabled, 'localhost', true), true);
  assert.equal(jointTestEnabled(enabled, 'example.com'), false);
});

test('independent Issuer results follow the original KYB application, plan and wallet requests', () => {
  const state = structuredClone(emptyState);
  state.company = { name: 'Dubai Property A LLC', registration: 'TEST-DXB-A', type: '有限公司', country: '阿联酋迪拜', address: 'Dubai, UAE', website: '', industry: '房地产', description: '', representative: '', contact: '', email: '' };
  state.kybStatus = '审核中';
  state.kybApplication = 'KYB-ORIGINAL-1';
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null };
  const setRows = rows => values.set(JOINT_TEST_ISSUER_OUTCOMES, JSON.stringify(rows.map((row, index) => ({ id: `OUTCOME-${index}`, expectedPlan: 'Free', ...row }))));
  const at = '2026-12-01T08:00:00.000Z';
  setRows([{ action: 'kyb', targetId: 'KYB-OTHER', result: 'approved', at }]);
  assert.equal(syncJointIssuerOutcomes(state, storage), state, 'unrelated application is ignored');
  setRows([{ action: 'kyb', targetId: state.kybApplication, result: 'approved', at }]);
  const approved = syncJointIssuerOutcomes(state, storage);
  assert.equal(approved.kybStatus, '已通过');
  assert.equal(approved.plan, 'Free');
  assert.equal(approved.wallets[0].status, '生成中');
  assert.equal(syncJointIssuerOutcomes(approved, storage), approved, 'same outcome is not replayed');
  setRows([
    { action: 'kyb', targetId: state.kybApplication, result: 'approved', at },
    { action: 'plan', targetId: state.company.registration, result: 'standard', at },
    { action: 'wallet', targetId: approved.wallets[0].id, result: 'ready', at },
  ]);
  const settled = syncJointIssuerOutcomes(approved, storage);
  assert.equal(settled.plan, 'Standard');
  assert.equal(settled.planEnd, '2027-12-01');
  assert.equal(settled.wallets[0].status, '已验证');
  assert.equal(syncJointIssuerOutcomes(settled, storage), settled);
  const appliedRows = JSON.parse(values.get(JOINT_TEST_ISSUER_OUTCOMES));
  setRows([...appliedRows, { id: 'EXPIRED-OUTCOME', action: 'plan', targetId: state.company.registration, result: 'expired', expectedPlan: 'Standard', at }]);
  const expired = syncJointIssuerOutcomes(settled, storage);
  assert.equal(expired.plan, '已到期');
  setRows([...JSON.parse(values.get(JOINT_TEST_ISSUER_OUTCOMES)), { id: 'FREE-OUTCOME', action: 'plan', targetId: state.company.registration, result: 'free', expectedPlan: '已到期', at }]);
  const free = syncJointIssuerOutcomes(expired, storage);
  assert.equal(free.plan, 'Free');
  assert.equal(syncJointIssuerOutcomes(free, storage), free, 'old Free to Standard result cannot replay after downgrade');
  const stale = structuredClone(state);
  stale.kybApplication = 'KYB-ORIGINAL-2';
  assert.equal(syncJointIssuerOutcomes(stale, storage).kybStatus, '审核中', 'old application cannot approve a new one');
});

test('Issuer adverse outcomes do not forge approvals or completed wallets', () => {
  const state = structuredClone(emptyState);
  state.company = { name: 'Dubai Debt B LLC', registration: 'TEST-DXB-B' };
  state.kybStatus = '审核中';
  state.kybApplication = 'KYB-ORIGINAL-B';
  const at = '2026-12-01T08:00:00.000Z';
  const rows = [{ id: 'KYB-OUTCOME', action: 'kyb', targetId: state.kybApplication, result: 'needsMore', at }, { id: 'PLAN-OUTCOME', action: 'plan', targetId: state.company.registration, result: 'standard', expectedPlan: 'Free', at }];
  const storage = { getItem: () => JSON.stringify(rows) };
  const result = syncJointIssuerOutcomes(state, storage);
  assert.equal(result.kybStatus, '待补件');
  assert.equal(result.plan, 'Free');
  assert.equal(result.wallets.length, 0);
  rows[0].result = 'rejected';
  assert.equal(syncJointIssuerOutcomes(state, storage).kybStatus, '未通过');
  rows[0].result = 'unknown';
  assert.equal(syncJointIssuerOutcomes(state, storage), state);
});

test('independent scan changes only the original pending file, retaining the asset draft', () => {
  const state = structuredClone(emptyState);
  state.assets = [{ id: 'AST-1', status: 'Draft', files: [
    { id: 'FILE-1', name: 'sample.pdf', category: '权属证明', status: '待扫描' },
    { id: 'FILE-2', name: 'other.pdf', category: '租赁合同', status: '待扫描' },
  ], missing: ['权属文件待核验'] }];
  const rows = [{ id: 'SCAN-1', action: 'file', targetId: 'FILE-1', result: 'ready', at: '2026-12-01T08:00:00Z' }];
  const storage = { getItem: key => key === JOINT_TEST_ISSUER_OUTCOMES ? JSON.stringify(rows) : null };
  const result = syncJointIssuerOutcomes(state, storage);
  assert.equal(result.assets[0].status, 'Draft');
  assert.equal(result.assets[0].files[0].status, '可引用');
  assert.equal(result.assets[0].files[1].status, '待扫描');
  assert.equal(syncJointIssuerOutcomes(result, storage), result);
  const forged = { ...state, assets: [{ ...state.assets[0], files: state.assets[0].files.map(file => ({ ...file, id: 'FILE-1' })) }] };
  assert.equal(syncJointIssuerOutcomes(forged, storage), forged, 'duplicate file identifiers cannot be scanned');
});

test('original issuance task accepts processing, Unknown query and one published result', () => {
  const base=acceptanceSandbox(),draft=structuredClone(base.offerings.find(o=>o.id==='SBO-RE-NEXT'));
  draft.id='OFF-1';draft.projectId=undefined;
  const prepared=ensureProjects({...structuredClone(emptyState),company:base.company,kybStatus:base.kybStatus,plan:base.plan,planEnd:base.planEnd,portal:base.portal,sandboxClock:base.sandboxClock,assets:[base.assets.find(a=>a.id===draft.assetId)],instruments:[{...base.instruments.find(i=>i.id===draft.instrumentId),status:'Ready',used:0}],wallets:base.wallets,offerings:[draft]});
  const launched=confirmAndLaunchSandboxOffering(prepared,'OFF-1',1,true,'2026-12-01T08:00:00Z');
  assert.equal(launched.error,undefined);
  const state=launched.state;
  const fingerprint = readinessFingerprint(state, 'OFF-1');
  const rows = [];
  const storage = { getItem: key => key === JOINT_TEST_ISSUER_OUTCOMES ? JSON.stringify(rows) : null };
  const record = (id, action, result, expectedFingerprint = fingerprint) =>
    rows.push({ id, action, result, targetId: 'ISS-OFF-1', expectedFingerprint, at: '2026-12-01T08:00:00Z' });
  record('WRONG', 'issuance-execute', 'processing', 'stale');
  assert.equal(syncJointIssuerOutcomes(state, storage), state);
  record('EXECUTE', 'issuance-execute', 'processing');
  const processing = syncJointIssuerOutcomes(state, storage);
  assert.equal(processing.issuanceTasks[0].status, '执行中');
  record('UNKNOWN', 'issuance-result', 'unknown');
  const unknown = syncJointIssuerOutcomes(processing, storage);
  assert.equal(unknown.issuanceTasks[0].status, 'Unknown');
  assert.equal(unknown.publications.length, 0);
  record('RESOLVE', 'issuance-result', 'success');
  const resolved = syncJointIssuerOutcomes(unknown, storage);
  assert.equal(resolved.issuanceTasks[0].id, 'ISS-OFF-1');
  assert.equal(resolved.issuanceTasks[0].status, '已核验');
  assert.equal(resolved.publications.length, 1);
  assert.equal(syncJointIssuerOutcomes(resolved, storage), resolved, 'result cannot create a second publication');
});

test('published DTO and sale capacity are exported from Issuer state, not fixture values', () => {
  const state = structuredClone(emptyState);
  state.publications = [publication];
  state.offerings = [{ id: 'OFF', publicationStatus: 'Sandbox 已发布', subscriptionStatus: 'Sandbox 认购中', tokens: 100 }];
  state.sandboxClock = '2026-12-01';
  const [row] = jointPublications(state);
  assert.equal(row.dto.asset.facts.find(fact => fact.key === 'netRentAmount').value, 'AED 8500');
  assert.equal(row.sale.capacity, 100);
  assert.equal(row.sale.status, 'Sandbox 认购中');
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  publishJointState(storage, state);
  assert.equal(JSON.parse(values.get(JOINT_TEST_PUBLICATIONS))[0].dto.source.publicationId, 'PUB');
  state.offerings[0].subscriptionStatus = '已结束';
  publishJointState(storage, state);
  assert.equal(JSON.parse(values.get(JOINT_TEST_PUBLICATIONS))[0].sale.status, '已结束');
  state.offerings[0].publicationStatus = '未发布';
  assert.deepEqual(jointPublications(state), []);
});

test('M application is idempotent and bound to an immutable publication ID', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  assert.equal(submitJointListingApplication(storage, 'PUB', 'OFF', 'dubai-issuer', '2026-11-30T10:00:00Z'), true);
  assert.equal(submitJointListingApplication(storage, 'PUB', 'OFF', 'dubai-issuer', '2026-11-30T10:00:01Z'), false);
  assert.deepEqual(JSON.parse(values.get(JOINT_TEST_APPLICATIONS)).map(row => row.publicationId), ['PUB']);
});

test('V order enters Issuer only through guarded investor, order, payment and holder transitions', () => {
  const state = structuredClone(emptyState);
  state.assets = [asset]; state.instruments = [instrument]; state.publications = [publication];
  state.offerings = [{ ...publication.confirmedOffering.offeringTerms, id: 'OFF', assetId: 'AST', instrumentId: 'INS', confirmed: true, publicationStatus: 'Sandbox 已发布', subscriptionStatus: 'Sandbox 认购中', contractStatus: '模拟已部署', confirmationSnapshot: publication.confirmedOffering, assetVersion: 2, instrumentVersion: 'v2', revision: 1 }];
  state.sandboxClock = '2026-12-01';
  const channelPath = '/v/dubai-issuer', email = 'alice@example.test', accountId = `${channelPath}:${email}`;
  const order = { id: 'mock-request-1', requestId: 'request-1', accountId, channelPath, offeringId: 'dubai-issuer--OFF', sourcePublicationId: 'PUB', units: 2, priceCents: 10000, amountCents: 20000, createdAt: '2026-12-01T09:00:00Z', payment: 'not-started', allocation: 'pending', registration: 'pending', delivery: 'pending' };
  const values = new Map([
    [`rwa-mock-account:${encodeURIComponent(channelPath)}:${encodeURIComponent(email)}`, JSON.stringify({ id: accountId, email, kyc: 'approved' })],
    [`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify(order)],
  ]);
  const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null };
  const created = syncJointOrders(state, storage);
  assert.equal(created.orders.length, 1);
  assert.equal(created.orders[0].requested, 2);
  assert.equal(created.investors[0].kyc, '有效通过');
  assert.equal(syncJointOrders(created, storage).orders.length, 1);
  values.set(`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify({ ...order, payment: 'matched', paymentReference: 'Mock-TX-request-1', allocation: 'confirmed', registration: 'confirmed', registeredAt: '2026-12-03T12:00:00+08:00', delivery: 'confirmed' }));
  const complete = syncJointOrders(created, storage);
  assert.equal(complete.payments.length, 1);
  assert.equal(complete.allocations.length, 1);
  assert.equal(complete.holders[0].tokens, 2);
  assert.equal(complete.holders[0].effectiveAt, '2026-12-03T12:00:00+08:00');
  assert.equal(complete.orders[0].status, '已完成');
  assert.equal(syncJointOrders(complete, storage).holders.length, 1);
  const claimState = { ...complete,
    rentReports: [{ id: 'RPT-CLAIM', offeringId: 'OFF', period: '2026-12', recordDate: '2026-12-31',
      status: '已确认', environment: 'Sandbox', sourceAmount: 10, sourceCurrency: 'AED', exchangeRate: 1, deductionsU: 0, netU: 10,
      proofFile: file('RENT', '收益依据') }],
    holderSnapshots: [{ id: 'HSP-CLAIM', offeringId: 'OFF', recordDate: '2026-12-31', instrumentVersion: 'v2', snapshotVersion: 2, environment: 'Sandbox',
      eventEvidence: [complete.allocations[0].id, `${complete.holders[0].id}@${complete.holders[0].effectiveAt}`, complete.tokens.find(row => row.orderId === complete.orders[0].id).id],
      lines: [
        { holderId: complete.holders[0].id, investorId: complete.investors[0].id, orderId: complete.orders[0].id, rights: complete.holders[0].rights, tokens: complete.holders[0].tokens },
      ] }],
    distributions: [{ id: 'DST-CLAIM', offeringId: 'OFF', eventType: '租金收益', period: '2026-12', recordDate: '2026-12-31',
      instrumentId: 'INS', reportId: 'RPT-CLAIM', sourceAmount: 10, sourceCurrency: 'AED', exchangeRate: 1,
      status: '已确认', paymentMethod: 'claim', fundingStatus: '已备付', fundedAt: '2027-01-01T00:00:00Z', holderSnapshotId: 'HSP-CLAIM',
      items: [{ holderId: complete.holders[0].id, investorId: complete.investors[0].id, basis: complete.holders[0].rights, amount: 10, status: '待支付' }] }] };
  assert.equal(jointClaimEvents({ ...claimState, distributions: claimState.distributions.map(row => ({ ...row, fundingStatus: '未备付' })) }).length, 0);
  claimState.distributions[0].gross = 10;
  assert.equal(jointClaimEvents(claimState).length, 1);
  const pendingOpen=structuredClone(claimState),controlled=pendingOpen.distributions[0];controlled.claimProvision={source:'sandbox-original-batch',scope:controlled.id,fundedMicro:10000000,eligibleHolderIds:[]};
  assert.equal(jointClaimEvents(pendingOpen).length,0,'足额备付但未开放不能发布投资者领取权限');
  controlled.claimProvision.openedAt='2027-01-01T01:00:00Z';controlled.claimProvision.eligibleHolderIds=controlled.items.map(l=>l.holderId);assert.equal(jointClaimEvents(pendingOpen).length,1,'原合法开放后发布同一领取事件');
  controlled.claimProvision.fundedMicro=5000000;assert.equal(jointClaimEvents(pendingOpen).length,0,'部分备付不能开放领取');
  publishJointState({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, claimState);
  assert.equal(JSON.parse(values.get(JOINT_TEST_CLAIM_EVENTS))[0].publicationId, 'PUB');
  const source = jointClaimEvents(claimState)[0];
  const claimKey = `rwa-mock-distribution:${encodeURIComponent(source.id)}`;
  const originalClaim = { id: source.id, method: 'claim', state: 'processing', requestId: 'original-claim-1',
    accountId: source.accountId, channelPath: source.channelPath, orderId: source.orderId, offeringId: source.offeringId,
    sourceBatchId: source.batchId, sourceHolderId: source.holderId, sourcePublicationId: source.publicationId,
    sourceAmountMicroU: Math.round(source.amountU * 1e6), kind: source.kind, grossCents: source.amountCents,
    updatedAt: '2027-01-02T00:00:00Z' };
  values.set(claimKey, JSON.stringify({ ...originalClaim, sourceAmountMicroU: 1 }));
  assert.equal(syncJointClaimRequests(claimState, storage).distributionPayments.length, 0, 'tampered amount cannot enter Issuer');
  values.set(claimKey, JSON.stringify(originalClaim));
  const processing = syncJointClaimRequests(claimState, storage);
  assert.equal(jointClaimEvents(processing)[0].state, 'processing');
  assert.equal(jointClaimEvents(processing)[0].claimRequestId, 'original-claim-1');
  values.set(JOINT_TEST_CLAIM_OUTCOMES, JSON.stringify([{ eventId: source.id, requestId: 'original-claim-1', action: 'unknown', at: '2027-01-03T00:00:00Z' }]));
  const unknown = syncJointClaimRequests(processing, storage);
  assert.equal(jointClaimEvents(unknown)[0].state, 'unknown');
  assert.equal(unknown.distributionPayments.length, 1);
  assert.equal(syncJointClaimRequests(unknown, storage).distributionPayments.length, 1);
  values.set(JOINT_TEST_CLAIM_OUTCOMES, JSON.stringify([{ eventId: source.id, requestId: 'original-claim-1', action: 'paid', at: '2027-01-04T00:00:00Z' }]));
  const resolved = syncJointClaimRequests(unknown, storage);
  assert.equal(jointClaimEvents(resolved)[0].state, 'paid');
  assert.equal(resolved.distributionPayments.length, 1);
  assert.equal(resolved.investorIncomes.length, 1);
  assert.equal(syncJointClaimRequests(resolved, storage).investorIncomes.length, 1);
  const closed = { ...created, offerings: created.offerings.map(row => ({ ...row, subscriptionStatus: '已结束' })) };
  assert.equal(syncJointOrders(closed, storage).orders[0].status, '已完成');
  const paid = { ...complete,
    distributions: [{ id: 'DST-1', offeringId: 'OFF', eventType: '租金收益', period: '2026-12', recordDate: '2026-12-31' }],
    distributionPayments: [{ id: 'DPA-1', batchId: 'DST-1', holderId: complete.holders[0].id, status: '已支付' }],
    investorIncomes: [{ id: 'INC-1', batchId: 'DST-1', holderId: complete.holders[0].id, investorId: complete.investors[0].id, paymentId: 'DPA-1', amount: 1000, at: '2027-01-01T00:00:00Z' }] };
  assert.deepEqual(jointPaidIncomes(paid).map(row => [row.orderId, row.accountId, row.amountCents]), [['mock-request-1', accountId, 100000]]);
  publishJointState({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }, paid);
  assert.equal(JSON.parse(values.get(JOINT_TEST_INCOME))[0].publicationId, 'PUB');
  const principal = { ...paid,
    debtSchedules: [{ id: 'DSC-1', offeringId: 'OFF', principal: 2000, instrumentVersion: 'v2' }],
    holderSnapshots: [{ id: 'HSP-1', offeringId: 'OFF', recordDate: '2027-12-01', instrumentVersion: 'v2', lines: [
      { holderId: complete.holders[0].id, investorId: complete.investors[0].id, orderId: complete.orders[0].id, rights: 2000 },
    ] }],
    distributions: [...paid.distributions, { id: 'DST-2', offeringId: 'OFF', eventType: '债权本金', debtScheduleId: 'DSC-1', holderSnapshotId: 'HSP-1',
      period: '2027-12', recordDate: '2027-12-01', status: '支付完成', items: [{ holderId: complete.holders[0].id, investorId: complete.investors[0].id, basis: 2000, amount: 2000, status: '支付完成' }] }],
    distributionPayments: [...paid.distributionPayments, { id: 'DPA-2', batchId: 'DST-2', holderId: complete.holders[0].id, amount: 2000, status: '已支付', at: '2027-12-02T00:00:00Z' }],
  };
  const projected = jointPaidIncomes(principal);
  assert.equal(projected.length, 2);
  assert.deepEqual(projected[1], { id: 'joint-principal:DPA-2', paymentId: 'DPA-2', batchId: 'DST-2', principalBasisId: 'DSC-1',
    holderSnapshotId: 'HSP-1', principalBasisU: 2000, publicationId: 'PUB', accountId, channelPath,
    requestId: 'request-1', orderId: 'mock-request-1', offeringId: 'dubai-issuer--OFF', issuerId: 'dubai-issuer',
    kind: 'principal', period: '2027-12', recordDate: '2027-12-01', amountCents: 200000, amountU: 2000, paidAt: '2027-12-02T00:00:00Z' });
  assert.equal(jointPaidIncomes({ ...principal, holderSnapshots: [] }).length, 1);
  assert.equal(jointPaidIncomes({ ...principal, distributions: principal.distributions.map(row => row.id === 'DST-2' ? { ...row, status: '已确认' } : row) }).length, 1);
  values.set(`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify({ ...order, requestId: 'bad-price', priceCents: 1 }));
  assert.equal(syncJointOrders(state, storage).orders.length, 0);
  values.set(`rwa-mock-order:${encodeURIComponent(order.id)}`, JSON.stringify({ ...order, sourcePublicationId: 'STALE' }));
  assert.equal(syncJointOrders(state, storage).orders.length, 0);
});
