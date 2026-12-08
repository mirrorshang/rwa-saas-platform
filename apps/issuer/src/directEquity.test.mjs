import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { equityAssetMissing, equityCapital, equityOfferingMissing, equityRegistrationMissing, calculateEquityDividend } from './directEquity.ts';
import { checkIssuanceReadiness } from './issuerModule02.ts';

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

test('new issue changes total shares only after effective registration', () => {
  const state = fixture();
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 60000, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  assert.equal(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-07').issued, 1000000);
  assert.deepEqual(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-08'), { issued: 1060000, registered: 60000, external: 1000000, checkedAt: '2026-12-01', evidence: proof, version: 2 });
});

test('existing share transfer keeps total shares and reduces external shares', () => {
  const state = fixture('existing_share_transfer');
  const holder = { id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E', rights: 60000, tokens: 0, registration: '登记生效', lock: '', lockUntil: '', reconciliation: '', effectiveAt: '2026-12-08' };
  assert.deepEqual(equityCapital({ ...state, holders: [holder] }, 'AST-E', '2026-12-08'), { issued: 1000000, registered: 60000, external: 940000, checkedAt: '2026-12-01', evidence: proof, version: 2 });
  assert.deepEqual(equityOfferingMissing(state, state.offerings[0]), []);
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
