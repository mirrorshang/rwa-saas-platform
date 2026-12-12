import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { equityAssetMissing, equityCapital, equityOfferingMissing, equityRegistrationMissing, calculateEquityDividend, recordExternalEquityCapital, equityDisclosureFilesForTransaction } from './directEquity.ts';

test('switching equity transaction removes documents for the other transaction', () => {
  const files = [resolution, subscription, transfer, sellerProof, sellerAuthorization, { ...resolution, id: 'FILE-8', category: '发行披露' }];
  assert.deepEqual(equityDisclosureFilesForTransaction(files, 'existing_share_transfer').map(file => file.id), ['FILE-3', 'FILE-6', 'FILE-7', 'FILE-8']);
  assert.deepEqual(equityDisclosureFilesForTransaction(files, 'new_issue').map(file => file.id), ['FILE-2', 'FILE-5', 'FILE-8']);
});
import { checkIssuanceReadiness, refreshSandboxSale } from './issuerModule02.ts';

const proof = { id: 'FILE-1', name: 'share-register.pdf', category: '股东名册及股本证明', status: '可引用', version: 1, visibility: '内部' };
const charter = { id: 'FILE-4', name: 'charter.pdf', category: '章程及股份权利依据', status: '可引用', version: 1 };
const resolution = { id: 'FILE-2', name: 'resolution.pdf', category: '增发决议及授权', status: '可引用', version: 1 };
const transfer = { id: 'FILE-3', name: 'transfer.pdf', category: '股份转让协议', status: '可引用', version: 1 };
const subscription = { id: 'FILE-5', name: 'subscription.pdf', category: '股份认购协议', status: '可引用', version: 1 };
const sellerProof = { id: 'FILE-6', name: 'seller.pdf', category: '出售方持股证明', status: '可引用', version: 1 };
const sellerAuthorization = { id: 'FILE-7', name: 'authorization.pdf', category: '转让授权', status: '可引用', version: 1 };

function fixture(transaction = 'new_issue') {
  const asset = { id: 'AST-E', name: '杉衡科技普通股', code: 'EQ', category: '企业股权', subtype: '非上市企业普通股权', value: 0, status: 'Ready', updated: '2026-12-07', version: 1, details: { equityMode: '直接持股', investee: '杉衡科技', business: '企业软件', industry: '软件服务', issuedShares: '1000000', shareRegisterDate: '2026-12-01', restrictions: '无额外限制' }, files: [proof, charter] };
  const instrument = { id: 'INS-E', assetId: asset.id, name: '普通股', type: '股权', version: '1', totalRights: 100000, tokenCap: 100000, used: 0, status: 'Ready', updated: '2026-12-07', spvMode: '不涉及' };
  const equity = { transaction, authorizedShares: 100000, capitalVersion: 1, recipient: transaction === 'new_issue' ? '杉衡科技' : '出售股东', collectionBasis: '已核收款授权', seller: transaction === 'existing_share_transfer' ? { name: '出售股东', identityRef: 'SELLER-1', verifiedShares: 400000, transferableShares: 100000, checkedAt: '2026-12-01', sourceRef: 'FILE-SELLER' } : undefined };
  const offering = { id: 'OFF-E', assetId: asset.id, instrumentId: instrument.id, name: '普通股发行', round: '1', tokens: 100000, price: 10, start: '2026-12-07', end: '2026-12-31', status: '认购中', walletId: 'WAL-1', equity, disclosureFiles: [resolution, subscription, transfer, sellerProof, sellerAuthorization] };
  return { ...emptyState, company: { name: '杉衡科技', registration: 'REG-1', country: '中国', type: '企业', address: '', website: '', industry: '', description: '', representative: '', contact: '', email: '' }, sandboxClock: '2026-12-07', assets: [asset], instruments: [instrument], offerings: [offering] };
}

test('direct equity asset only requires aggregate capital and private evidence', () => {
  const state = fixture();
  assert.deepEqual(equityAssetMissing(state.assets[0], state.company, state.sandboxClock), []);
  assert.match(equityAssetMissing({ ...state.assets[0], files: [] }, state.company, state.sandboxClock).join(' '), /股东名册/);
});

test('ordinary shares use the fixed corporate wallet without seller collection requirements', () => {
  for (const transaction of ['new_issue', 'existing_share_transfer']) {
    const state = fixture(transaction);
    delete state.offerings[0].equity.recipient;
    delete state.offerings[0].equity.collectionBasis;
    assert.deepEqual(equityOfferingMissing(state, state.offerings[0]), []);
    if (transaction === 'existing_share_transfer') {
      state.offerings[0].equity.seller.transferableShares = 1;
      assert.match(equityOfferingMissing(state,state.offerings[0]).join(' '), /授权/);
    }
  }
});

test('new issue changes total shares only after effective registration', () => {
  const state = fixture();
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 60000, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  assert.equal(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-07').issued, 1000000);
  assert.deepEqual(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-08'), { issued: 1060000, registered: 60000, external: 1000000, checkedAt: '2026-12-01', evidence: proof, version: 2 });
});

test('closing a partly registered new issue releases only unsold capacity once', () => {
  const state = fixture();
  state.offerings[0] = { ...state.offerings[0], confirmed: true, publicationStatus: 'Sandbox 已发布', subscriptionStatus: 'Sandbox 认购中' };
  state.instruments[0].used = 100000;
  state.holders = [{ id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 150, tokens: 150, registration: '登记有效', effectiveAt: '2026-12-08T12:00:00+08:00' }];
  const closed = refreshSandboxSale(state, '2027-01-01');
  assert.equal(closed.offerings[0].subscriptionStatus, '已结束');
  assert.equal(closed.instruments[0].used, 150);
  assert.deepEqual(equityCapital(closed, 'AST-E', '2027-01-01')?.issued, 1000150);
  assert.equal(refreshSandboxSale(closed, '2027-01-01').instruments[0].used, 150);
  assert.equal(refreshSandboxSale(closed, '2026-12-15').offerings[0].subscriptionStatus, '已结束');
});

test('existing share transfer keeps total shares and reduces external shares', () => {
  const state = fixture('existing_share_transfer');
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 60000, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  assert.deepEqual(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-08'), { issued: 1000000, registered: 60000, external: 940000, checkedAt: '2026-12-01', evidence: proof, version: 2 });
  assert.deepEqual(equityOfferingMissing(state, state.offerings[0]), []);
});

test('old share transfer after a partly sold new issue keeps total capital and seller limits', () => {
  const state = fixture();
  state.sandboxClock = '2027-03-09';
  state.offerings[0].status = '已结束';
  state.holders = [{ id: 'HOL-NEW', investorId: 'INV-NEW', orderId: 'ORD-NEW', offeringId: 'OFF-E', rights: 150,
    registration: '登记有效', effectiveAt: '2026-12-09T12:00:00+08:00' }];
  const old = { ...fixture('existing_share_transfer').offerings[0], id: 'OFF-OLD', name: '老股转让', tokens: 200,
    start: '2027-03-09', end: '2027-05-31', equity: { ...fixture('existing_share_transfer').offerings[0].equity,
      authorizedShares: 200, capitalVersion: 2, seller: { ...fixture('existing_share_transfer').offerings[0].equity.seller,
        transferableShares: 200, checkedAt: '2027-03-09' } } };
  state.offerings.push(old);
  state.orders = [{ id: 'ORD-OLD', offeringId: 'OFF-OLD' }];
  state.allocations = [{ orderId: 'ORD-OLD', rights: 70 }];
  assert.deepEqual(equityRegistrationMissing(state, 'ORD-OLD', '2027-03-09'), []);
  state.holders.push({ id: 'HOL-OLD', investorId: 'INV-OLD', orderId: 'ORD-OLD', offeringId: 'OFF-OLD', rights: 70,
    registration: '登记有效', effectiveAt: '2027-03-09T12:00:00+08:00' });
  const capital = equityCapital(state, 'AST-E', '2027-03-09');
  assert.deepEqual({ issued: capital?.issued, registered: capital?.registered, external: capital?.external },
    { issued: 1000150, registered: 220, external: 999930 });
  state.orders.push({ id: 'ORD-OVER', offeringId: 'OFF-OLD' });
  state.allocations.push({ orderId: 'ORD-OVER', rights: 131 });
  assert.match(equityRegistrationMissing(state, 'ORD-OVER', '2027-03-09').join(' '), /授权|持股/);
});

test('the actual registration status updates the company capital', () => {
  const state = fixture('new_issue');
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 1000, tokens: 0, registration: '登记有效', effectiveAt: '2026-12-08T08:00:00Z' };
  const { issued, registered, external } = equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-08');
  assert.deepEqual({ issued, registered, external }, { issued: 1001000, registered: 1000, external: 1000000 });
  const afterMidnightShanghai = { ...holder, effectiveAt: '2026-12-07T17:00:00Z' };
  assert.equal(equityCapital({ ...state, holders: [afterMidnightShanghai] }, 'AST-E', '2026-12-07').registered, 0);
  assert.equal(equityCapital({ ...state, holders: [afterMidnightShanghai] }, 'AST-E', '2026-12-08').registered, 1000);
  assert.equal(equityCapital({ ...state, holders: [{ ...holder, effectiveAt: undefined }] }, 'AST-E', '2026-12-08'), undefined);
});

test('publication readiness rejects missing equity terms and changed confirmed equity terms', () => {
  const state = fixture();
  const missing = checkIssuanceReadiness({ ...state, offerings: [{ ...state.offerings[0], equity: undefined }] }, 'OFF-E', '2026-12-07T08:00:00Z');
  assert.match(missing.groups[3].reasons.join(' '), /交易方式/);
  const snapshot = { asset: state.assets[0], instrument: state.instruments[0], project: { id: 'PRJ-E' }, walletId: 'WAL-1', walletAddress: '0x1111111111111111111111111111111111111111', disclosureFiles: state.offerings[0].disclosureFiles, offeringTerms: { equity: { ...state.offerings[0].equity, authorizedShares: 10 } } };
  const changed = checkIssuanceReadiness({ ...state, offerings: [{ ...state.offerings[0], confirmationSnapshot: snapshot }] }, 'OFF-E', '2026-12-07T08:00:00Z');
  assert.match(changed.groups[3].reasons.join(' '), /固定版本/);
});

test('offering rejects over-authorized shares and registration without capital proof', () => {
  const state = fixture('existing_share_transfer');
  const over = { ...state.offerings[0], tokens: 100001 };
  assert.match(equityOfferingMissing(state, over).join(' '), /超过/);
  const order = { id: 'ORD-E', offeringId: 'OFF-E' };
  const allocation = { orderId: 'ORD-E', rights: 1000 };
  const missingProof = { ...state, assets: [{ ...state.assets[0], files: [] }], orders: [order], allocations: [allocation] };
  assert.match(equityRegistrationMissing(missingProof, 'ORD-E', '2026-12-08').join(' '), /股本/);
});

test('old shares cannot reuse a confirmed source or exceed seller remaining authorization', () => {
  const state = fixture('existing_share_transfer');
  const previous = { ...state.offerings[0], id: 'OFF-PREV', confirmed: true, status: '已结束' };
  assert.match(equityOfferingMissing({ ...state, offerings: [previous, state.offerings[0]] }, state.offerings[0]).join(' '), /重复使用/);
  const partial = { ...state, holders: [{ id: 'HOL-1', offeringId: 'OFF-E', investorId: 'INV-1', orderId: 'ORD-1', rights: 99000, registration: '登记有效', effectiveAt: '2026-12-08' }], orders: [{ id: 'ORD-2', offeringId: 'OFF-E' }], allocations: [{ orderId: 'ORD-2', rights: 2000 }] };
  assert.match(equityRegistrationMissing(partial, 'ORD-2', '2026-12-09').join(' '), /授权/);
});

test('a second registration in the same offering keeps its original capital authorization', () => {
  const state = fixture();
  const holder = { id: 'HOL-1', offeringId: 'OFF-E', investorId: 'INV-1', orderId: 'ORD-1', rights: 1000, registration: '登记有效', effectiveAt: '2026-12-08' };
  const partial = { ...state, holders: [holder], orders: [{ id: 'ORD-2', offeringId: 'OFF-E' }], allocations: [{ orderId: 'ORD-2', rights: 1000 }] };
  assert.deepEqual(equityRegistrationMissing(partial, 'ORD-2', '2026-12-09'), []);
  assert.equal(equityCapital(partial, 'AST-E', '2026-12-09').version, 2);
});

test('an evidenced external capital update preserves historic shares and counts later new registrations once', () => {
  const original = fixture();
  const first = { id: 'HOL-1', offeringId: 'OFF-E', investorId: 'INV-1', orderId: 'ORD-1', rights: 60000, registration: '登记有效', effectiveAt: '2026-12-08' };
  const beforeUpdate = { ...original, sandboxClock: '2026-12-10', offerings: [{ ...original.offerings[0], status: '已结束' }], holders: [first] };
  const updatedProof = { ...proof, id: 'FILE-8', name: 'updated-register.pdf', version: 2 };
  const update = recordExternalEquityCapital(beforeUpdate, 'AST-E', { issuedShares: 1200000, checkedAt: '2026-12-10', evidence: updatedProof });
  assert.equal(update.changed, true);
  assert.deepEqual(equityCapital(update.state, 'AST-E', '2026-12-08'), { issued: 1060000, registered: 60000, external: 1000000, checkedAt: '2026-12-01', evidence: proof, version: 2 });
  assert.deepEqual(equityCapital(update.state, 'AST-E', '2026-12-10'), { issued: 1200000, registered: 60000, external: 1140000, checkedAt: '2026-12-10', evidence: updatedProof, version: 3 });
  const later = { ...first, id: 'HOL-2', orderId: 'ORD-2', rights: 20000, effectiveAt: '2026-12-11' };
  assert.deepEqual(equityCapital({ ...update.state, holders: [first, later] }, 'AST-E', '2026-12-11'), { issued: 1220000, registered: 80000, external: 1140000, checkedAt: '2026-12-10', evidence: updatedProof, version: 4 });
});

test('a capital version with missing captured registrations cannot inflate issued shares', () => {
  const original = fixture();
  const holder = { id: 'HOL-1', offeringId: 'OFF-E', investorId: 'INV-1', orderId: 'ORD-1', rights: 60000, registration: '登记有效', effectiveAt: '2026-12-08' };
  const state = { ...original, sandboxClock: '2026-12-10', offerings: [{ ...original.offerings[0], status: '已结束' }], holders: [holder] };
  const update = recordExternalEquityCapital(state, 'AST-E', { issuedShares: 1200000, checkedAt: '2026-12-10',
    evidence: { ...proof, id: 'FILE-8', version: 2 } });
  assert.equal(update.changed, true);
  const corrupted = structuredClone(update.state);
  corrupted.assets[0].capitalVersions[1].registrationIds = [];
  assert.equal(equityCapital(corrupted, 'AST-E', '2026-12-10'), undefined);
});

test('dividend uses all eligible shares, not just RWA shares', () => {
  const state = fixture();
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 100000, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  const result = calculateEquityDividend({ ...state, holders: [holder] }, 'AST-E', '2026-12-09', 1100000, '110000', { 'INV-E': 1000000n });
  assert.equal(result.issuedShares, 1100000);
  assert.equal(result.platformShares, 100000);
  assert.equal(result.lines[0].grossMicroU, 10000000000n);
  assert.equal(result.lines[0].netMicroU, 9999000000n);
  assert.equal(result.externalGrossMicroU, 100000000000n);
  assert.equal(result.platformNetMicroU + result.externalGrossMicroU + result.lines[0].deductionMicroU, 110000000000n);
  assert.throws(() => calculateEquityDividend({ ...state, holders: [holder] }, 'AST-E', '2026-12-07', 1100000, '110000'), /合资格股份数/);
});

test('dividend allocates six-decimal remainder deterministically', () => {
  const state = fixture('existing_share_transfer');
  state.assets[0].details.issuedShares = '3';
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 1, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  const result = calculateEquityDividend({ ...state, holders: [holder] }, 'AST-E', '2026-12-09', 3, '1');
  assert.equal(result.lines[0].grossMicroU, 333333n);
  assert.equal(result.externalGrossMicroU, 666667n);
});

test('dividend keeps separate registered sources even for one investor account', () => {
  const state = fixture('existing_share_transfer');
  state.assets[0].details.issuedShares = '10';
  const first = { id: 'HOL-A', investorId: 'INV-E', orderId: 'ORD-A', offeringId: 'OFF-E', rights: 1, registration: '登记有效', effectiveAt: '2026-12-08' };
  const second = { ...first, id: 'HOL-B', orderId: 'ORD-B' };
  const result = calculateEquityDividend({ ...state, holders: [first, second] }, 'AST-E', '2026-12-09', 10, '10', { 'HOL-A': 500000n });
  assert.equal(result.lines.length, 2);
  assert.equal(result.lines.find(line => line.holderIds[0] === 'HOL-A').netMicroU, 500000n);
  assert.equal(result.lines.find(line => line.holderIds[0] === 'HOL-B').netMicroU, 1000000n);
  assert.equal(result.externalGrossMicroU, 8000000n);
});
