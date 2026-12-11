import test from "node:test";
import assert from "node:assert/strict";
import { emptyState } from "./data.ts";
import { canEditInstrument, ensureProjects, parseIssuerState, serializeIssuerState } from "./issuerModule01.ts";
import { deleteUnreferencedInstrument, instrumentDeleteIssue, saveInstrumentVersion } from "./instrumentLifecycle.ts";

const asset = { id: "AST-1", name: "住宅", code: "AST-1", category: "房地产", subtype: "住宅物业", value: 0, status: "Ready", updated: "today", version: 1 };
const instrument = { id: "INS-1", assetId: asset.id, name: "收益权", type: "收益参与权", version: "v1", totalRights: 100, unit: "%", tokenCap: 100, used: 20, status: "Ready", updated: "today" };

test("Ready instrument creates a prior version and leaves a draft Offering on its old reference", () => {
  const state = structuredClone(emptyState);
  state.assets = [asset];
  state.instruments = [instrument];
  state.offerings = [{ id: "OFF-1", assetId: asset.id, instrumentId: instrument.id, name: "首期", round: "第 1 期", tokens: 10, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", status: "草稿", walletId: "W-1", assetVersion: 1, instrumentVersion: "v1" }];
  assert.equal(canEditInstrument(state, instrument.id), true);
  const result = saveInstrumentVersion(state, { ...instrument, version: "v2", name: "新收益权" }, "v1");
  assert.equal(result.error, undefined);
  assert.equal(result.state.instruments[0].status, "Preparing");
  assert.equal(result.state.instruments[0].used, 20);
  assert.equal(result.state.instrumentVersionHistory[0].snapshot.name, "收益权");
  assert.equal(result.state.offerings[0].instrumentVersion, "v1");
  assert.equal(parseIssuerState(serializeIssuerState(ensureProjects(result.state)), "v4", emptyState).source, "v4");
});

test("confirmed rights require explicit new version and preserve fixed snapshot and capacity", () => {
  const state = structuredClone(emptyState);
  state.assets = [asset];
  state.instruments = [instrument];
  state.offerings = [{ id: "OFF-1", assetId: asset.id, instrumentId: instrument.id, name: "首期", round: "第 1 期", tokens: 20, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", status: "认购中", confirmed: true, walletId: "W-1", assetVersion: 1, instrumentVersion: "v1", confirmationSnapshot: { instrument: structuredClone(instrument), reservedTokens: 20, offeringTerms: { tokens: 20, price: 100, start: "2026-12-01", end: "2027-01-01", round: "第 1 期" } } }];
  assert.equal(canEditInstrument(state, instrument.id), false);
  assert.match(saveInstrumentVersion(state, { ...instrument, version: "v2" }, "v1").error, /创建新版本/);
  assert.match(saveInstrumentVersion(state, { ...instrument, tokenCap: 120, version: "v2" }, "v1", true).error, /共享容量/);
  const result = saveInstrumentVersion(state, { ...instrument, version: "v2", name: "新收益权" }, "v1", true);
  assert.equal(result.error, undefined);
  assert.equal(result.state.offerings[0].confirmationSnapshot.instrument.name, "收益权");
  assert.equal(result.state.instruments[0].used, 20);
  const reloaded = parseIssuerState(serializeIssuerState(ensureProjects(result.state)), "v4", emptyState);
  assert.equal(reloaded.source, "v4");
  assert.equal(reloaded.state.offerings[0].instrumentVersion, "v1");
  assert.match(instrumentDeleteIssue(result.state, instrument.id), /发行方案/);
  assert.equal(deleteUnreferencedInstrument(result.state, instrument.id).state, result.state);
});

test("unreferenced Draft may be deleted without cascading", () => {
  const state = { ...structuredClone(emptyState), assets: [asset], instruments: [{ ...instrument, status: "Draft", used: 0 }] };
  assert.equal(instrumentDeleteIssue(state, instrument.id), null);
  assert.equal(deleteUnreferencedInstrument(state, instrument.id).state.instruments.length, 0);
});
