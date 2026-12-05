import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHolderSnapshot } from "./issuerModule03.ts";
import { createRentReport, confirmRentReport, createRentBatch, confirmRentBatch, fundClaimBatch, recordClaimRequest, recordClaimOutcome, payMockDistributionLine } from "./issuerModule04.ts";

const source = JSON.parse(fs.readFileSync(new URL("../../../docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json", import.meta.url))).issuer;

function fixture() {
  const state = structuredClone(source);
  for (const key of ["holderSnapshots", "distributions", "distributionPayments", "investorIncomes", "rentReports", "debtSchedules", "debtInterestEvents", "debtCompletions"]) state[key] = [];
  const offering = state.offerings.find(row => row.id === "OFF-3001");
  const instrument = state.instruments.find(row => row.id === offering.instrumentId);
  instrument.type = "收益参与权";
  offering.confirmationSnapshot.instrument.type = "收益参与权";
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
  result = createRentReport(state, { offeringId: "OFF-3001", period: "2027-12", recordDate: "2027-12-01", sourceAmount: 2000, sourceCurrency: "USD", exchangeRate: 1, deductionsU: 0, proofFile: { id: "AUD-C", name: "rent.pdf", category: "收益依据", status: "可引用" }, at: "2027-12-02T00:00:00+08:00" });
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
