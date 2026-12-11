import test from "node:test";
import assert from "node:assert/strict";
import { emptyState } from "./data.ts";
import { assetDeleteIssue, deleteUnreferencedAsset, saveAssetVersion } from "./assetLifecycle.ts";
import { ensureProjects, parseIssuerState, serializeIssuerState } from "./issuerModule01.ts";

const asset = { id: "AST-1", name: "住宅", code: "AST-1", category: "房地产", subtype: "住宅物业", value: 0, status: "Ready", updated: "today", version: 1, images: [{ id: "IMG-1", name: "a.jpg", dataUrl: "data:image/jpeg;base64,YQ==" }] };
const instrument = { id: "INS-1", assetId: "AST-1", name: "收益权", type: "收益参与权", version: "v1", totalRights: 100, unit: "%", tokenCap: 100, used: 0, status: "Ready", updated: "today" };

test("Ready asset edit retains prior version and invalidates downstream draft references", () => {
  const state = structuredClone(emptyState);
  state.assets = [structuredClone(asset)];
  state.instruments = [structuredClone(instrument)];
  state.offerings = [{ id: "OFF-1", assetId: asset.id, instrumentId: instrument.id, name: "首期", round: "第 1 期", tokens: 10, price: 100, minimum: 100, start: "2026-12-01", end: "2027-01-01", status: "草稿", walletId: "W-1", assetVersion: 1, instrumentVersion: "v1", revision: 1 }];
  const ready = ensureProjects(state);
  const result = saveAssetVersion(ready, { ...asset, name: "新住宅", version: 2 }, 1);
  assert.equal(result.error, undefined);
  assert.equal(result.state.assets[0].status, "Preparing");
  assert.equal(result.state.assetVersionHistory[0].snapshot.name, "住宅");
  assert.equal(result.state.instruments[0].status, "Preparing");
  assert.equal(result.state.offerings[0].assetVersion, 1);
  assert.equal(result.state.offerings[0].name, "首期");
  assert.equal(parseIssuerState(serializeIssuerState(ensureProjects(result.state)), "v4", emptyState).source, "v4");
});

test("confirmed snapshot remains fixed and any business reference blocks deletion", () => {
  const state = structuredClone(emptyState);
  state.assets = [structuredClone(asset)];
  state.offerings = [{ id: "OFF-1", assetId: asset.id, confirmed: true, confirmationSnapshot: { asset: structuredClone(asset) } }];
  const result = saveAssetVersion(state, { ...asset, name: "新住宅", images: [], version: 2 }, 1);
  assert.equal(result.error, undefined);
  assert.equal(result.state.offerings[0].confirmationSnapshot.asset.name, "住宅");
  assert.equal(result.state.offerings[0].confirmationSnapshot.asset.images.length, 1);
  assert.match(assetDeleteIssue(result.state, asset.id), /发行方案/);
  assert.equal(deleteUnreferencedAsset(result.state, asset.id).state, result.state);
});

test("only an unreferenced asset can be deleted and stale saves are rejected", () => {
  const state = { ...structuredClone(emptyState), assets: [structuredClone(asset)] };
  assert.equal(saveAssetVersion(state, { ...asset, version: 3 }, 2).state, state);
  assert.equal(deleteUnreferencedAsset(state, asset.id).state.assets.length, 0);
  assert.equal(assetDeleteIssue({ ...state, instruments: [instrument] }, asset.id), "已有权益结构引用，不能删除资产");
});
