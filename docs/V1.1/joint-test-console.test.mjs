import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('./joint-test-console.html', import.meta.url), 'utf8');
const script = html.split('<script>')[1]?.split('</script>')[0];
assert.ok(script, 'console script exists');

function consoleSession(item, enabled = true) {
  const key = 'rwa-mock-distribution:' + encodeURIComponent(item.id);
  const data = new Map([[key, JSON.stringify(item)]]);
  if (enabled) data.set('rwa-v11-joint-enabled', '1');
  const element = () => ({ append() {}, replaceChildren() {}, children: [], textContent: '', href: '', disabled: false });
  const context = vm.createContext({
    localStorage: { get length() { return data.size; }, key(index) { return [...data.keys()][index] ?? null; }, getItem(name) { return data.get(name) ?? null; }, setItem(name, value) { data.set(name, value); }, removeItem(name) { data.delete(name); } },
    document: { getElementById: element, createElement: element },
    window: { addEventListener() {} },
    Date, JSON, String, Set, Array, encodeURIComponent,
  });
  vm.runInContext(script, context);
  return { data, key, context, current: () => JSON.parse(data.get(key)) };
}

const request = { id: 'claim-1', method: 'claim', kind: 'interest', state: 'processing', requestId: 'original-1', accountId: 'investor-1', channelPath: '/m', offeringId: 'offer-1' };

test('existing claim gets one external result while retaining the original request', () => {
  for (const outcome of ['paid', 'failed', 'unknown']) {
    const run = consoleSession(request);
    run.context.setClaimOutcome(run.key, outcome);
    assert.equal(run.current().state, outcome);
    assert.equal(run.current().requestId, 'original-1');
    assert.equal(run.data.size, 2, 'no new request or distribution is created');
    run.context.setClaimOutcome(run.key, 'paid');
    assert.equal(run.current().state, outcome, 'terminal result cannot be overwritten');
  }
});

test('disabled session and ineligible claim cannot inject an outcome', () => {
  for (const [item, enabled] of [[request, false], [{ ...request, state: 'claimable' }, true], [{ ...request, requestId: '' }, true], [{ ...request, kind: 'principal' }, true]]) {
    const run = consoleSession(item, enabled);
    run.context.setClaimOutcome(run.key, 'paid');
    assert.deepEqual(run.current(), item);
  }
});
