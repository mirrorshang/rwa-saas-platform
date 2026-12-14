import test from 'node:test';import assert from 'node:assert/strict';
import {issuerDate,issuerBusinessDay,issuerEpoch} from './issuerPresentation.ts';import {issuerStatus} from './issuerStatus.ts';import {surfaceOwner} from './issuerNavigation.ts';
test('UTC+8 seconds, midnight and millisecond source precision are consistent',()=>{
 assert.equal(issuerDate('2026-12-13T16:00:01.123Z'),'2026-12-14 00:00:01');
 assert.equal(issuerDate('2026-12-14 08:01:02'),'2026-12-14 08:01:02');
 assert.equal(issuerDate('2026-12-14T08:01:02-05:00'),'2026-12-14 21:01:02');
 assert.equal(issuerBusinessDay('2026-12-13T16:00:01Z'),'2026-12-14');
 assert.ok(issuerEpoch('2026-12-14T00:00:00.002Z')>issuerEpoch('2026-12-14T00:00:00.001Z'));
});
test('historical precision is explicit and invalid or missing times are not fabricated',()=>{
 assert.equal(issuerDate('2026-12-14 08:01'),'2026-12-14 08:01（仅分钟）');
 assert.equal(issuerDate('2026-12-14'),'2026-12-14（仅日期）');
 assert.equal(issuerDate('2026-02-30T08:00:00Z'),'未记录（时间无效）');
 assert.equal(issuerDate('bad-date'),'未记录（时间无效）');assert.equal(issuerDate(), '未记录');
});
test('Ready and Active preserve their distinct business domains',()=>{
 assert.equal(issuerStatus('asset','Ready'),'资料就绪');assert.equal(issuerStatus('instrument','Ready'),'可用于发行');assert.equal(issuerStatus('offering','Ready'),'待确认');assert.equal(issuerStatus('offering','Active'),'认购中');assert.equal(issuerStatus('claim','Active'),'领取已开放');assert.equal(issuerStatus('payment','Unknown'),'待核实');
});
test('all associated surfaces have stable owning navigation',()=>{
 assert.deepEqual(surfaceOwner('payment-detail'),['funds','收款记录']);assert.deepEqual(surfaceOwner('holder-detail'),['investors','RWA 股东名册']);assert.deepEqual(surfaceOwner('order-detail'),['investors','认购订单']);assert.deepEqual(surfaceOwner('distribution-detail'),['revenue','分配记录']);assert.deepEqual(surfaceOwner('token-transaction-detail'),['token','交易记录']);
});

test('form deep links preserve the explicit object and version intent',async()=>{const {formRoute}=await import('./issuerNavigation.ts');const u=new URL(formRoute({type:'asset-edit',id:'SBA/一 & 二'}),'http://example.test');assert.equal(u.pathname,'/assets');assert.equal(u.searchParams.get('record'),'asset-edit');assert.equal(u.searchParams.get('id'),'SBA/一 & 二');const v=new URL(formRoute({type:'instrument-create',id:'SBI-1',newVersion:true,returnOfferingId:'SBO-1'}),'http://example.test');assert.equal(v.searchParams.get('newVersion'),'1');assert.equal(v.searchParams.get('returnOffering'),'SBO-1');assert.equal(formRoute({type:'not-a-form'}),undefined);});
