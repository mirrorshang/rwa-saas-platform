import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {offeringReviewSource} from './offeringReview.ts';

test('offering review preserves published assets, photos and terms instead of reading changed live objects',()=>{
 const state=acceptanceSandbox(),off=state.offerings.find(o=>o.id==='SBO-RE-A');
 const original=structuredClone(off.confirmationSnapshot);
 state.assets.find(a=>a.id===off.assetId).name='新版本资产名称';
 state.instruments.find(i=>i.id===off.instrumentId).terms.frequency='每年';
 const review=offeringReviewSource(state,off);
 assert.equal(review.asset.name,original.asset.name);
 assert.deepEqual(review.asset.images,original.asset.images);
 assert.equal(review.instrument.terms.frequency,original.instrument.terms.frequency);
});
