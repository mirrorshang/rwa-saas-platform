import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHolderSnapshot } from "./issuerModule03.ts";
import { createRentReport, confirmRentReport, createRentBatch, confirmRentBatch, fundClaimBatch, recordClaimRequest, recordClaimOutcome, payMockDistributionLine } from "./issuerModule04.ts";
import { createDebtSchedule, createDebtInterestBatch, createDebtPrincipalBatch, confirmDebtBatch } from "./issuerModule05.ts";
import { parseIssuerState } from "./issuerModule01.ts";
import { emptyState } from "./data.ts";
import { jointClaimEvents } from "./jointTestState.ts";

const source = JSON.parse(fs.readFileSync(new URL("../../../docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json", import.meta.url))).issuer;

function fixture() {
  const state = structuredClone(source);
  for (const key of ["holderSnapshots", "distributions", "distributionPayments", "investorIncomes", "rentReports", "debtSchedules", "debtInterestEvents", "debtCompletions"]) state[key] = [];
  const offering = state.offerings.find(row => row.id === "OFF-3001");
  const asset = state.assets.find(row => row.id === offering.assetId);
  asset.details = { ...asset.details, netRentCurrency: "USDT", monthlyRentCurrency: "USDT" };
  const instrument = state.instruments.find(row => row.id === offering.instrumentId);
  instrument.type = "收益参与权";
  offering.confirmationSnapshot.instrument.type = "收益参与权";
  // This synthetic post-migration scenario needs an explicit verified whole-property mapping.
  for (const ins of [instrument,offering.confirmationSnapshot.instrument]) Object.assign(ins,{terms:{...ins.terms,participationRate:100},mappingSchemaVersion:2,legalUnitsPerToken:ins.totalRights/ins.tokenCap,mappingBasisFileId:'AUD-CORE',mappingBasisFileVersion:1,mappingConfirmedAt:'2026-11-01',files:[{id:'AUD-CORE',name:'contract.pdf',category:'核心协议',status:'可引用',version:1}]});
  state.tokens = state.tokens.filter(token => token.operation === "Mint / 交付");
  state.holders = state.holders.map(holder => {
    const allocation = state.allocations.find(row => row.id === holder.allocationId);
    return { ...holder, rights: allocation.rights, tokens: allocation.quantity, registration: "登记有效", settledAt: undefined };
  });
  return state;
}

function reportAndBatch(state, method = "claim") {
  let result = createHolderSnapshot(state, "OFF-3001", "2027-12-01", "2027-12-02T00:00:00+08:00");
  assert.equal(result.changed, true, result.error);
  state = result.state;
  result = createRentReport(state, { offeringId: "OFF-3001", period: "2027-12", recordDate: "2027-12-01", sourceAmount: 2000, sourceCurrency: "USDT", deductionsU: 0, proofFile: { id: "AUD-C", name: "rent.pdf", category: "收益依据", status: "可引用" }, at: "2027-12-02T00:00:00+08:00" });
  assert.equal(result.changed, true, result.error);
  state = confirmRentReport(result.state, "RPT-3001", "2027-12-02T00:00:00+08:00").state;
  result = createRentBatch(state, "RPT-3001", "2027-12-02T00:00:00+08:00", method);
  assert.equal(result.changed, true, result.error);
  return result.state;
}

function corruptHistory(state, kind) {
  const next = structuredClone(state);
  if (kind === "missing-mint") next.tokens = next.tokens.filter(token => token.operation !== "Mint / 交付");
  else next.holderSnapshots[0].lines[0].rights += 1;
  return next;
}

for (const kind of ["missing-mint", "tampered-snapshot"]) {
  test(`S06-C ${kind} blocks every distribution mutation`, () => {
    let state = reportAndBatch(fixture(), "claim");
    state = corruptHistory(state, kind);
    assert.equal(confirmRentBatch(state, "DST-1001").changed, false);

    state = reportAndBatch(fixture(), "claim");
    state = confirmRentBatch(state, "DST-1001").state;
    state = corruptHistory(state, kind);
    assert.equal(fundClaimBatch(state, "DST-1001", "2027-12-02T00:00:00+08:00").changed, false);

    state = reportAndBatch(fixture(), "claim");
    state = confirmRentBatch(state, "DST-1001").state;
    state = fundClaimBatch(state, "DST-1001", "2027-12-02T00:00:00+08:00").state;
    state = recordClaimRequest(state, "DST-1001", "HOL-3001", "AUD-CLAIM", "2027-12-02T00:00:00+08:00").state;
    state = corruptHistory(state, kind);
    assert.equal(recordClaimOutcome(state, "DST-1001", "HOL-3001", "AUD-CLAIM", "paid", "2027-12-02T00:00:00+08:00").changed, false);

    state = reportAndBatch(fixture(), "push");
    state = confirmRentBatch(state, "DST-1001").state;
    state = corruptHistory(state, kind);
    assert.equal(payMockDistributionLine(state, "DST-1001", "HOL-3001", "AUD-PUSH", "success", "2027-12-02T00:00:00+08:00").changed, false);
  });
}

test("S06-C valid residential distribution remains payable once", () => {
  let state = reportAndBatch(fixture(), "claim");
  state = confirmRentBatch(state, "DST-1001").state;
  state = fundClaimBatch(state, "DST-1001", "2027-12-02T00:00:00+08:00").state;
  state = recordClaimRequest(state, "DST-1001", "HOL-3001", "AUD-VALID", "2027-12-02T00:00:00+08:00").state;
  state = recordClaimOutcome(state, "DST-1001", "HOL-3001", "AUD-VALID", "paid", "2027-12-02T00:00:00+08:00").state;
  assert.equal(state.distributionPayments.length, 1);
  assert.equal(recordClaimOutcome(state, "DST-1001", "HOL-3001", "AUD-VALID", "paid", "2027-12-02T00:00:00+08:00").changed, false);
});

const at = "2027-12-02T00:00:00+08:00";
function prepared(kind, phase, method = "claim") {
  let state;
  if (kind === "rent") state = reportAndBatch(fixture(), method);
  else {
    state = fixture();
    const original = source.offerings.find(row => row.id === "OFF-3001");
    state.offerings = structuredClone(source.offerings);
    state.instruments = structuredClone(source.instruments);
    state.sandboxClock = "2027-12-01";
    state = createDebtSchedule(state, original.id, at).state;
    const date = kind === "principal" ? "2027-12-01" : state.debtInterestEvents[0].recordDate;
    state = createHolderSnapshot(state, original.id, date, at).state;
    const made = kind === "principal" ? createDebtPrincipalBatch(state, original.id, method)
      : createDebtInterestBatch(state, state.debtInterestEvents[0].id, method);
    assert.equal(made.changed, true, made.error);
    state = made.state;
  }
  const confirm = s => kind === "rent" ? confirmRentBatch(s, "DST-1001") : confirmDebtBatch(s, "DST-1001");
  if (phase !== "draft") { const r = confirm(state); assert.equal(r.changed, true, r.error); state = r.state; }
  if (["funded", "processing", "unknown", "paid"].includes(phase)) {
    const r = fundClaimBatch(state, "DST-1001", at); assert.equal(r.changed, true, r.error); state = r.state;
  }
  if (["processing", "unknown", "paid"].includes(phase)) {
    const r = recordClaimRequest(state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", at);
    assert.equal(r.changed, true, r.error); state = r.state;
  }
  if (["unknown", "paid"].includes(phase)) {
    const r = recordClaimOutcome(state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", phase, at);
    assert.equal(r.changed, true, r.error); state = r.state;
  }
  return state;
}
const corruptions = {
  "missing-mint": state => { state.tokens = []; },
  "all-history-missing": state => { state.tokens=[]; state.holders=[]; state.orders=[]; state.allocations=[]; },
  "wrong-snapshot": state => { state.holderSnapshots[0].offeringId = "OTHER"; },
  "tampered-rights": state => { state.holderSnapshots[0].lines[0].rights += 1; },
  "tampered-evidence": state => { state.holderSnapshots[0].eventEvidence = []; },
  "wrong-version": state => { state.holderSnapshots[0].instrumentVersion = "wrong"; },
  "duplicate-event": state => { state.tokens.push(structuredClone(state.tokens[0])); },
  "equal-total-wrong-split": state => { state.distributions[0].items[0].amount += 1; state.distributions[0].items[1].amount -= 1; },
  "wrong-gross": state => { state.distributions[0].gross += 1; },
  "duplicate-obligation": state => { state.distributions.push({ ...structuredClone(state.distributions[0]), id: "DUPLICATE" }); },
};
for (const kind of ["rent", "interest", "principal"]) for (const [name, corrupt] of Object.entries(corruptions)) {
  test(`S06 final ${kind}/${name}: all money entries fail without changing original facts`, () => {
    const operations = [
      ["draft", "claim", state => kind === "rent" ? confirmRentBatch(state, "DST-1001") : confirmDebtBatch(state, "DST-1001")],
      ["confirmed", "claim", state => fundClaimBatch(state, "DST-1001", at)],
      ["funded", "claim", state => recordClaimRequest(state, "DST-1001", "HOL-3001", "NEW", at)],
      ["processing", "claim", state => recordClaimOutcome(state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", "unknown", at)],
      ["unknown", "claim", state => recordClaimOutcome(state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", "paid", at)],
      ["confirmed", "push", state => payMockDistributionLine(state, "DST-1001", "HOL-3001", "PUSH", "success", at)],
    ];
    for (const [phase, method, operation] of operations) {
      const state = prepared(kind, phase, method); corrupt(state);
      const before = structuredClone(state), result = operation(state);
      assert.equal(result.changed, false, `${kind}/${name}/${phase}`);
      assert.ok(result.error, `${kind}/${name}/${phase} must explain rejection`);
      assert.deepEqual(result.state, before);
      assert.deepEqual(state, before);
    }
  });
}
for (const kind of ["rent", "interest", "principal"]) {
  test(`S06 final ${kind}: Unknown resolves only original request, reload retains money facts after missing Mint`, () => {
    let state = prepared(kind, "unknown");
    const originalId = state.distributionPayments[0].id;
    assert.equal(recordClaimRequest(state, "DST-1001", "HOL-3001", "REPLACEMENT", at).changed, false);
    const paid = recordClaimOutcome(state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", "paid", at);
    assert.equal(paid.changed, true, paid.error);
    assert.equal(paid.state.distributionPayments[0].id, originalId);
    assert.equal(paid.state.distributionPayments.length, 1);
    assert.equal(recordClaimOutcome(paid.state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", "paid", at).changed, false);
    for (const phase of ["processing", "unknown", "paid"]) {
      const current = prepared(kind, phase); current.tokens = [];
      const loaded = parseIssuerState(JSON.stringify(current), "v4", emptyState);
      assert.equal(loaded.source, "v4", loaded.issue?.reasons?.join(";"));
      assert.deepEqual(loaded.state.distributionPayments, current.distributionPayments);
      assert.deepEqual(loaded.state.distributions, JSON.parse(JSON.stringify(current.distributions)));
      assert.equal(jointClaimEvents(current).some(row => row.state === "claimable"), false);
      for (const collection of ["holderSnapshots", "rentReports", "debtSchedules", "debtInterestEvents"]) {
        const missing = structuredClone(current); missing[collection] = [];
        const recovered = parseIssuerState(JSON.stringify(missing), "v4", emptyState);
        assert.equal(recovered.source, "v4", `${collection}: ${recovered.issue?.reasons?.join(";")}`);
        assert.deepEqual(recovered.state.distributionPayments, missing.distributionPayments);
        assert.deepEqual(recovered.state.distributions, JSON.parse(JSON.stringify(missing.distributions)));
        assert.equal(recordClaimOutcome(recovered.state, "DST-1001", "HOL-3001", "FINAL-ORIGINAL", "paid", at).changed, false);
      }
    }
  });
}
