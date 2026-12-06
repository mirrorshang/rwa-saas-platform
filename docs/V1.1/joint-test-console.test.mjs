import { testOrderOutcome, testMpcOutcome } from '../../../s02-s03-vm/apps/investor-portal/src/testConsoleAdapter.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { createJointScenario } from './joint-test-scenarios.mjs';
import { samplePdf } from './joint-test-pdf.mjs';
import { emptyState } from '../../apps/issuer/src/data.ts';
import { parseIssuerState, validateIssuerState } from '../../apps/issuer/src/issuerModule01.ts';

const html = fs.readFileSync(new URL('./joint-test-console.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1]?.split('</script>')[0];
assert.ok(script, 'console script exists');

function consoleSession(item, enabled = true) {
  const key = 'rwa-mock-distribution:' + encodeURIComponent(item.id);
  const data = new Map([[key, JSON.stringify(item)], ['unrelated-app-state', 'keep']]);
  data.set('rwa-v11-joint-claim-events', JSON.stringify([{ id: item.id, batchId: 'batch-1', holderId: 'holder-1', publicationId: 'pub-1',
    accountId: item.accountId, channelPath: item.channelPath, orderId: 'order-1', kind: 'interest', amountCents: 100,
    amountU: 1, state: 'processing', claimRequestId: item.requestId }]));
  const session = new Map([['rwa-mock-active:%2Fm', 'investor@example.test']]);
  if (enabled) data.set('rwa-v11-joint-enabled', '1');
  const storage = values => ({ get length() { return values.size; }, key(index) { return [...values.keys()][index] ?? null; }, getItem(name) { return values.get(name) ?? null; }, setItem(name, value) { values.set(name, value); }, removeItem(name) { values.delete(name); } });
  const element = () => ({ append() {}, replaceChildren() {}, children: [], dataset: {}, textContent: '', href: '', disabled: false });
  const context = vm.createContext({
    localStorage: storage(data), sessionStorage: storage(session),
    document: { getElementById: element, createElement: element },
    window: { RwaTestAdapter: { testOrderOutcome, testMpcOutcome }, addEventListener() {}, confirm() { return true; } },
    Date, JSON, String, Set, Array, encodeURIComponent,
  });
  vm.runInContext(script, context);
  return { data, session, key, context, current: () => JSON.parse(data.get(key)) };
}

const request = { id: 'claim-1', method: 'claim', kind: 'interest', state: 'processing', requestId: 'original-1', accountId: 'investor-1', channelPath: '/m', offeringId: 'offer-1', orderId: 'order-1', grossCents: 100, sourceAmountMicroU: 1000000, sourceBatchId: 'batch-1', sourceHolderId: 'holder-1', sourcePublicationId: 'pub-1' };

test('existing claim gets one external result while retaining the original request', () => {
  for (const outcome of ['paid', 'failed', 'unknown']) {
    const run = consoleSession(request);
    run.context.setClaimOutcome(run.key, outcome);
    assert.equal(run.current().state, 'processing');
    assert.equal(run.current().requestId, 'original-1');
    assert.equal(JSON.parse(run.data.get('rwa-v11-joint-claim-outcomes'))[0].action, outcome);
    assert.equal(run.data.size, 5, 'only the external result key is added');
    run.context.setClaimOutcome(run.key, 'paid');
    assert.equal(JSON.parse(run.data.get('rwa-v11-joint-claim-outcomes'))[0].action, outcome, 'terminal result cannot be overwritten');
  }
});

test('backup restore and reset affect only managed test keys and never re-enable the session', () => {
  const run = consoleSession(request);
  const backup = run.context.snapshot();
  assert.equal(backup.local.length, 2);
  assert.equal(backup.session.length, 1);
  run.context.clearManaged();
  assert.equal(run.data.get('unrelated-app-state'), 'keep');
  assert.equal(run.data.has(run.key), false);
  assert.equal(run.session.size, 0);
  assert.equal(run.context.applySnapshot(backup), 3);
  assert.deepEqual(run.current(), request);
  assert.equal(run.data.has('rwa-v11-joint-enabled'), false, 'import requires explicit enable');
  assert.throws(() => run.context.applySnapshot({ version: 1, local: [['unrelated-app-state', 'overwrite']], session: [] }));
  assert.equal(run.data.get('unrelated-app-state'), 'keep');
});

test('disabled session and ineligible claim cannot inject an outcome', () => {
  for (const [item, enabled] of [[request, false], [{ ...request, state: 'claimable' }, true], [{ ...request, requestId: '' }, true], [{ ...request, sourceBatchId: 'wrong-batch' }, true]]) {
    const run = consoleSession(item, enabled);
    run.context.setClaimOutcome(run.key, 'paid');
    assert.deepEqual(run.current(), item);
    assert.equal(run.data.has('rwa-v11-joint-claim-outcomes'), false);
  }
});

test('scenario drafts match the application schema without approving or completing business actions', () => {
  for (const kind of ['residential', 'debt']) {
    const scenario = createJointScenario(kind);
    assert.deepEqual(createJointScenario(kind), scenario, 'scenario identifiers and inputs are deterministic');
    assert.deepEqual(validateIssuerState(scenario.issuer), []);
    const loaded = parseIssuerState(JSON.stringify(scenario.issuer), 'v4', emptyState);
    assert.equal(loaded.issue, undefined);
    assert.equal(loaded.state.kybStatus, '草稿');
    assert.equal(loaded.state.plan, 'Free');
    assert.equal(loaded.state.assets[0].status, 'Draft');
    assert.deepEqual(loaded.state.assets[0].publicFields, []);
    assert.ok(loaded.state.assets[0].files.every(file => file.status === '待扫描'));
    assert.equal(loaded.state.assets[0].details[ kind === 'residential' ? 'owner' : 'creditor'], loaded.state.company.name);
    assert.equal(scenario.manifest.documents.length, new Set(scenario.manifest.documents.map(file => file.name)).size);
    assert.ok(scenario.manifest.documents.every(file => file.content.includes(scenario.id) && file.content.includes(scenario.issuer.company.name)));
    const run = consoleSession(request);
    run.context.clearManaged();
    run.data.set('rwa-v11-joint-enabled', '1');
    run.context.installScenario(scenario);
    assert.equal(run.data.get('unrelated-app-state'), 'keep');
    assert.equal(run.data.size, 4, 'only scenario metadata and issuer drafts are created');
    assert.equal(run.session.size, 0, 'no investor sign-in or account is fabricated');
    assert.deepEqual(JSON.parse(run.data.get('rwa-issuer-state-v4')), scenario.issuer);
    const before = [...run.data];
    assert.throws(() => run.context.installScenario(createJointScenario(kind === 'debt' ? 'residential' : 'debt')), /已有联测记录/);
    assert.deepEqual([...run.data], before, 'other scenarios and existing history cannot be overwritten');
  }
  const residential = createJointScenario('residential').issuer.assets[0];
  assert.equal(residential.details.monthlyRentCurrency, 'AED');
  assert.equal(residential.details.netRentCurrency, 'AED');
  assert.equal(residential.details.netRentAmount, '8500');
  assert.equal(residential.details.monthlyRentCny, undefined);
  assert.throws(() => createJointScenario('__proto__'), /未知测试场景/);
});

test('sample PDFs are genuine PDF files and remain visibly invalid evidence', () => {
  for (const kind of ['residential', 'debt']) {
    const scenario = createJointScenario(kind);
    for (const document of scenario.manifest.documents) {
      assert.match(document.name, /\.pdf$/);
      const bytes = samplePdf(scenario.manifest, document);
      assert.equal(bytes.subarray(0, 8).toString(), '%PDF-1.4');
      assert.match(bytes.toString(), /NO LEGAL EFFECT/);
      assert.match(bytes.toString(), new RegExp(scenario.id));
    }
    assert.deepEqual(scenario.issuer.kybFiles, [], 'KYB evidence must be selected by the user');
  }
});

test('scenario preparation rejects disabled sessions and completed records before writing', () => {
  const run = consoleSession(request, false);
  run.context.clearManaged();
  const valid = createJointScenario('debt');
  assert.throws(() => run.context.installScenario(valid), /请先启用/);
  run.data.set('rwa-v11-joint-enabled', '1');
  for (const change of [
    scenario => { scenario.issuer.kybStatus = '已通过'; },
    scenario => { scenario.issuer.assets[0].status = 'Ready'; },
    scenario => { scenario.issuer.assets[0].files[0].status = '可引用'; },
    scenario => { scenario.issuer.offerings.push({ id: 'fake-completed-offering' }); },
    scenario => { scenario.issuer.orders.push({ id: 'fake-completed-order' }); },
    scenario => { scenario.issuer.distributionPayments.push({ id: 'fake-payment' }); },
  ]) {
    const scenario = structuredClone(valid);change(scenario);
    assert.throws(() => run.context.installScenario(scenario));
    assert.equal(run.data.has('rwa-issuer-state-v4'), false);
    assert.equal(run.data.has('rwa-v11-joint-scenario'), false);
  }
});

test('independent Issuer outcome controls require an original request and cannot overwrite a result', () => {
  const run = consoleSession(request);
  const issuer = createJointScenario('residential').issuer;
  run.data.set('rwa-issuer-state-v4', JSON.stringify(issuer));
  run.context.setIssuerOutcome('kyb', 'invented-application', 'approved');
  assert.equal(run.data.has('rwa-v11-joint-issuer-outcomes'), false);
  issuer.kybStatus = '审核中';
  issuer.kybApplication = 'KYB-ORIGINAL-1';
  run.data.set('rwa-issuer-state-v4', JSON.stringify(issuer));
  run.context.setIssuerOutcome('kyb', issuer.kybApplication, 'approved');
  const outcomes = JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes'));
  assert.deepEqual(outcomes.map(row => [row.action, row.targetId, row.result]), [['kyb', 'KYB-ORIGINAL-1', 'approved']]);
  run.context.setIssuerOutcome('kyb', issuer.kybApplication, 'rejected');
  assert.deepEqual(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')), outcomes);
  run.context.setIssuerOutcome('plan', issuer.company.registration, 'standard');
  assert.equal(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')).length, 1, 'plan waits for approved issuer state');
  issuer.kybStatus = '已通过';
  issuer.wallets = [{ id: 'WAL-ORIGINAL-1', name: '企业钱包', status: '生成中' }];
  run.data.set('rwa-issuer-state-v4', JSON.stringify(issuer));
  run.context.setIssuerOutcome('plan', issuer.company.registration, 'standard');
  run.context.setIssuerOutcome('wallet', issuer.wallets[0].id, 'ready');
  assert.deepEqual(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')).map(row => row.action), ['kyb', 'plan', 'wallet']);
});

test('file and issuance controls require unique original objects and preserve business actions', () => {
  const run = consoleSession(request);
  const issuer = createJointScenario('residential').issuer;
  issuer.issuanceTasks = [{ id: 'ISS-OFF-1', offeringId: 'OFF-1', status: '已提交', readinessFingerprint: 'fixed-original' }];
  run.data.set('rwa-issuer-state-v4', JSON.stringify(issuer));
  run.context.setIssuerOutcome('file', 'missing-file', 'ready');
  run.context.setIssuerOutcome('issuance-result', 'ISS-OFF-1', 'success');
  assert.equal(run.data.has('rwa-v11-joint-issuer-outcomes'), false);
  const fileId = issuer.assets[0].files[0].id;
  run.context.setIssuerOutcome('file', fileId, 'ready');
  run.context.setIssuerOutcome('issuance-execute', 'ISS-OFF-1', 'processing');
  assert.deepEqual(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')).map(row => [row.action, row.targetId]),
    [['file', fileId], ['issuance-execute', 'ISS-OFF-1']]);
  assert.equal(JSON.parse(run.data.get('rwa-issuer-state-v4')).issuanceTasks[0].status, '已提交', 'console never executes the task itself');
  run.context.setIssuerOutcome('file', fileId, 'failed');
  assert.equal(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')).length, 2);
  issuer.issuanceTasks[0].status = '执行中';
  run.data.set('rwa-issuer-state-v4', JSON.stringify(issuer));
  run.context.setIssuerOutcome('issuance-result', 'ISS-OFF-1', 'unknown');
  assert.equal(JSON.parse(run.data.get('rwa-v11-joint-issuer-outcomes')).at(-1).result, 'unknown');
});

test('Unknown payment query settles the same original request and cannot overwrite a terminal result', () => {
  const run = consoleSession(request);
  const order = { id: 'mock-original-payment', requestId: 'original-payment', paymentReference: 'Mock-TX-original-payment',
    payment: 'broadcast', allocation: 'pending', registration: 'pending', delivery: 'pending' };
  const key = 'rwa-mock-order:' + encodeURIComponent(order.id);
  run.data.set(key, JSON.stringify(order));
  run.context.setOrderOutcome(key, 'unknown');
  assert.equal(JSON.parse(run.data.get(key)).payment, 'unknown');
  run.context.setOrderOutcome(key, 'matched');
  const settled = JSON.parse(run.data.get(key));
  assert.equal(settled.payment, 'matched');
  assert.equal(settled.requestId, order.requestId);
  assert.equal(settled.paymentReference, order.paymentReference);
  run.context.setOrderOutcome(key, 'failed');
  assert.deepEqual(JSON.parse(run.data.get(key)), settled);
  run.data.set(key, JSON.stringify({ ...order, paymentReference: '' }));
  run.context.setOrderOutcome(key, 'matched');
  assert.equal(JSON.parse(run.data.get(key)).payment, 'broadcast', 'missing original intent cannot be settled');
  run.data.set(key, JSON.stringify(order));
  run.context.setOrderOutcome(key, 'insufficient');
  const insufficient = JSON.parse(run.data.get(key));
  assert.equal(insufficient.payment, 'failed');
  assert.equal(insufficient.paymentFailureReason, '余额不足');
  assert.equal(insufficient.requestId, order.requestId);
  run.context.setOrderOutcome(key, 'matched');
  assert.deepEqual(JSON.parse(run.data.get(key)), insufficient);
});
