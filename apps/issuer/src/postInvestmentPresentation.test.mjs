import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { filterTokenRecords, rightsUnit } from './postInvestmentPresentation.ts';
import { issuerBusinessDay } from './issuerPresentation.ts';

test('Token查询同时应用资产、期次、类型、状态、UTC+8自然日和搜索', () => {
  const state = structuredClone(emptyState);
  state.offerings = [{id:'O1',assetId:'A1',instrumentId:'I1'}, {id:'O2',assetId:'A2',instrumentId:'I2'}];
  state.tokens = [
    {id:'T1',offeringId:'O1',orderId:'ORD-1',operation:'Mint / 交付',status:'模拟确认',tx:'0xabc',time:'2026-12-12T16:00:00Z'},
    {id:'T2',offeringId:'O1',orderId:'ORD-2',operation:'转让',status:'Unknown',tx:'0xdef',time:'2026-12-13T16:00:00Z'},
    {id:'T3',offeringId:'O2',orderId:'ORD-3',operation:'Mint / 交付',status:'模拟确认',tx:'0xghi',time:'2026-12-13T00:00:00Z'}
  ];
  assert.deepEqual(filterTokenRecords(state,{assetId:'A1',offeringId:'O1',operation:'Mint / 交付',status:'模拟确认',from:'2026-12-13',to:'2026-12-13',search:'abc'}).map(r=>r.id),['T1']);
  assert.deepEqual(filterTokenRecords(state,{search:'missing'}),[]);
  assert.equal(issuerBusinessDay('2026-12-12T16:00:00Z'),'2026-12-13');
});

test('权益单位区分绝对参与比例、USDT名义本金、股数，缺源不推断',()=>{
  assert.equal(rightsUnit({type:'收益参与权',unit:'%'}),'%（绝对收益参与比例）');
  assert.equal(rightsUnit({type:'债权',unit:'USDT'}),'USDT 名义本金');
  assert.equal(rightsUnit({type:'股权',unit:'股'}),'股');
  assert.match(rightsUnit(undefined),/待核实/);
});
