import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { createEquityDividend, confirmEquityDividend, equityDividendSafetyError, saveEquityDividendDraft, deleteEquityDividendDraft } from './equityDividend.ts';
import { fundClaimBatch, recordClaimOutcome, recordClaimRequest } from './issuerModule04.ts';
import { jointClaimEvents } from './jointTestState.ts';

const proof = { id: 'SHARES-1', name: 'capital.pdf', category: '股东名册及股本证明', status: '可引用', version: 1 };
const resolution = { id: 'RES-1', name: 'dividend.pdf', category: '分红决议', status: '可引用', version: 1 };
function fixture() {
  const state = structuredClone(emptyState);
  state.sandboxClock = '2026-12-10';
  state.company = { name: '测试企业' };
  state.assets = [{ id: 'AST-E', subtype: '非上市企业普通股权', version: 1,
    details: { issuedShares: '1000000', shareRegisterDate: '2026-12-01' }, files: [proof] }];
  state.instruments = [{ id: 'INS-E', type: '股权', version: 'v1', totalRights: 100000,
    tokenCap: 100000, spvMode: '不涉及' }];
  state.offerings = [{ id: 'OFF-E', assetId: 'AST-E', instrumentId: 'INS-E', instrumentVersion: 'v1',
    equity: { transaction: 'new_issue' }, confirmed: true, publicationStatus: 'Sandbox 已发布',
    confirmationSnapshot: { instrument: state.instruments[0], offeringTerms: { tokens: 100000 } } }];
  state.publications = [{ id: 'PUB-E', offeringId: 'OFF-E', confirmedOffering: { issuer: { slug: 'cedar' } } }];
  state.investors = [{ id: 'INV-E', requestKey: 'joint:/v/cedar:investor-1' }];
  state.orders = [{ id: 'ORD-E', investorId: 'INV-E', offeringId: 'OFF-E', status: '已完成',
    requestKey: 'order-e', confirmed: 100000, payment: '最终匹配', amount: 1000000 }];
  state.payments = [{ id: 'PAY-E', orderId: 'ORD-E', status: '最终匹配', expected: 1000000, received: 1000000 }];
  state.allocations = [{ id: 'ALL-E', investorId: 'INV-E', offeringId: 'OFF-E', orderId: 'ORD-E',
    quantity: 100000, rights: 100000, environment: 'Sandbox', createdAt: '2026-12-07T08:00:00Z' }];
  state.holders = [{ id: 'HOL-E', investorId: 'INV-E', orderId: 'ORD-E', offeringId: 'OFF-E',
    allocationId: 'ALL-E', rights: 100000, tokens: 100000, registration: '登记有效',
    environment: 'Sandbox', effectiveAt: '2026-12-08T08:00:00Z' }];
  state.tokens = [{ id: 'TOK-E', holderId: 'HOL-E', offeringId: 'OFF-E', orderId: 'ORD-E',
    operation: 'Mint / 交付', amount: 100000, status: '模拟确认', tx: '0xabc', time: '2026-12-08T09:00:00Z' }];
  return state;
}
const input = { assetId: 'AST-E', eventKey: '2026-ANNUAL', title: '2026 年度分红', period: '2026 年度',
  resolutionDate: '2026-12-09', recordDate: '2026-12-10', paymentDate: '2026-12-12',
  eligibleShares: 1100000, approvedAmountU: '110000', resolutionFile: resolution, at: '2026-12-10T10:00:00Z' };

test('future record date keeps an editable draft without freezing shareholders', () => {
  const state = fixture();
  const future = { ...input, recordDate: '2026-12-12', paymentDate: '2026-12-14' };
  const saved = saveEquityDividendDraft(state, future);
  assert.equal(saved.changed, true, saved.error);
  assert.equal(saved.state.holderSnapshots.length, 0);
  assert.equal(createEquityDividend(state, future).changed, false);
  const id = saved.state.equityDividendDrafts[0].id;
  const edited = saveEquityDividendDraft(saved.state, { ...future, title: 'Updated dividend' }, id);
  assert.equal(edited.state.equityDividendDrafts[0].title, 'Updated dividend');
  assert.equal(deleteEquityDividendDraft(edited.state, id).state.equityDividendDrafts.length, 0);
  edited.state.sandboxClock = '2026-12-12';
  assert.equal(createEquityDividend(edited.state, future).changed, true);
});

test('corporate dividend freezes all eligible shares, splits external aggregate and prevents duplicate event', () => {
  const result = createEquityDividend(fixture(), input);
  assert.equal(result.changed, true, result.error);
  const batch = result.state.distributions[0];
  assert.equal(batch.eventType, '股息分配');
  assert.equal(batch.gross, 10000);
  assert.equal(batch.equityDividend.externalGrossMicroU, 100000000000);
  assert.equal(batch.equityDividend.platformShares, 100000);
  assert.equal(batch.items[0].amount, 10000);
  assert.equal(result.state.holderSnapshots[0].lines[0].rights, 100000);
  assert.equal(createEquityDividend(result.state, input).changed, false);
  assert.equal(equityDividendSafetyError(result.state, batch), undefined);
});

test('confirmed, funded dividend becomes claimable only on payment date; original request is idempotent', () => {
  let state = createEquityDividend(fixture(), input).state;
  const id = state.distributions[0].id;
  state = confirmEquityDividend(state, id).state;
  assert.equal(confirmEquityDividend(state, id).changed, false);
  state = fundClaimBatch(state, id, '2026-12-10T11:00:00Z').state;
  assert.equal(state.distributions[0].fundingStatus, '已备付');
  assert.equal(jointClaimEvents(state).length, 0);
  assert.equal(recordClaimRequest(state, id, 'HOL-E', 'REQ-E', '2026-12-10T12:00:00Z').changed, false);
  state.sandboxClock = '2026-12-12';
  const rows = jointClaimEvents(state);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].kind, 'dividend');
  assert.equal(rows[0].offeringId, 'cedar--OFF-E');
  assert.equal(rows[0].amountU, 10000);
  state = recordClaimRequest(state, id, 'HOL-E', 'REQ-E', '2026-12-12T02:00:00Z').state;
  assert.equal(recordClaimRequest(state, id, 'HOL-E', 'REQ-E', '2026-12-12T02:00:00Z').changed, false);
  state = recordClaimOutcome(state, id, 'HOL-E', 'REQ-E', 'unknown', '2026-12-12T02:01:00Z').state;
  assert.equal(recordClaimRequest(state, id, 'HOL-E', 'REQ-NEW', '2026-12-12T02:02:00Z').changed, false);
  state = recordClaimOutcome(state, id, 'HOL-E', 'REQ-E', 'paid', '2026-12-12T02:03:00Z').state;
  assert.equal(state.distributionPayments.length, 1);
  assert.equal(state.investorIncomes.length, 1);
  assert.equal(state.holders[0].rights, 100000);
  assert.equal(recordClaimOutcome(state, id, 'HOL-E', 'REQ-E', 'paid', '2026-12-12T02:04:00Z').changed, false);
});

test('missing historic source and changed amount block dividend money transitions', () => {
  let state = createEquityDividend(fixture(), input).state;
  const id = state.distributions[0].id;
  const damaged = structuredClone(state);
  damaged.allocations = [];
  assert.equal(confirmEquityDividend(damaged, id).changed, false);
  const changed = structuredClone(state);
  changed.distributions[0].items[0].amount = 9999;
  assert.equal(confirmEquityDividend(changed, id).changed, false);
  assert.equal(createEquityDividend(fixture(), { ...input, eligibleShares: 99999 }).changed, false);
});

test('an evidenced resolution after the record date but before payment is allowed once it has occurred', () => {
  const state = fixture();
  state.sandboxClock = '2026-12-11';
  const result = createEquityDividend(state, { ...input, resolutionDate: '2026-12-11' });
  assert.equal(result.changed, true, result.error);
});

test('non-U dividend freezes the supplied rate and rejects an invented U conversion', () => {
  const fx = { id: 'FX-1', name: 'aed-rate.pdf', category: '汇率依据', status: '可引用', version: 1 };
  const foreign = { ...input, currency: 'AED', originalAmount: '100000', rateUPerUnit: '1.1',
    rateCheckedAt: '2026-12-10', fxEvidence: fx, approvedAmountU: '110000' };
  const result = createEquityDividend(fixture(), foreign);
  assert.equal(result.changed, true, result.error);
  assert.equal(result.state.distributions[0].equityDividend.originalCurrency, 'AED');
  assert.equal(result.state.distributions[0].equityDividend.rateUPerUnit, '1.1');
  assert.equal(createEquityDividend(fixture(), { ...foreign, approvedAmountU: '110001' }).changed, false);
  assert.equal(createEquityDividend(fixture(), { ...foreign, fxEvidence: undefined }).changed, false);
  const altered = structuredClone(result.state);
  altered.distributions[0].equityDividend.rateUPerUnit = '2';
  assert.match(equityDividendSafetyError(altered, altered.distributions[0]), /汇率|金额/);
  altered.distributions[0].equityDividend.approvedMicroU = undefined;
  assert.match(equityDividendSafetyError(altered, altered.distributions[0]), /汇率|金额/);
});
