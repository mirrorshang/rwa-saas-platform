import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {offeringReviewSource,offeringConditionActions} from './offeringReview.ts';

test('issuance blockers are deduplicated and point to the actual capital or offering issue',()=>{
 const actions=offeringConditionActions(4,['股本版本已变化，请重新核对；当前企业已有活动股权发行','股本版本已变化，请重新核对；当前企业已有活动股权发行']);
 assert.equal(actions.length,2);
 assert.deepEqual(actions.map(a=>a.target),['capital','related-offerings']);
 assert.ok(actions.every(a=>!a.label.includes('回报')));
 assert.equal(offeringConditionActions(4,['缺少测算日期、预测期间及测算依据'])[0].target,'return');
});

test('门户缺项与发行参数各自指向正确入口',()=>{
 const actions=offeringConditionActions(4,['投资者门户标识未配置','单价无效','投资者门户标识未配置']);
 assert.deepEqual(actions.map(a=>a.target),['portal','settings']);
});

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
