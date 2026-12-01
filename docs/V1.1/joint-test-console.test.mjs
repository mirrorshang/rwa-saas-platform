import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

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
  const element = () => ({ append() {}, replaceChildren() {}, children: [], textContent: '', href: '', disabled: false });
  const context = vm.createContext({
    localStorage: storage(data), sessionStorage: storage(session),
    document: { getElementById: element, createElement: element },
    window: { addEventListener() {}, confirm() { return true; } },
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
