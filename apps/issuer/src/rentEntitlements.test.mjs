import test from 'node:test';
import assert from 'node:assert/strict';
import { propertyRentAllocation } from './rentEntitlements.ts';
const ins={type:'收益参与权',totalRights:50,tokenCap:1000,unit:'% 收益参与比例',mappingSchemaVersion:3,legalUnitsPerToken:0.05,terms:{participationRate:50},mappingBasisFileId:'CORE',mappingBasisFileVersion:1,mappingConfirmedAt:'2026-10-01',files:[{id:'CORE',category:'核心协议',version:1,status:'可引用'}]};
const lines=rights=>rights.map((rights,i)=>({holderId:`H${i}`,investorId:`I${i}`,rights,tokens:rights/0.05}));
test('物业净收益600×有效绝对比例5%+5%=60，各30；不归一化',()=>{
  const result=propertyRentAllocation(ins,lines([5,5]),600);
  assert.equal(result.gross,60); assert.deepEqual(result.items.map(l=>l.amount),[30,30]);assert.equal(result.remaining,540);
});
test('整数微USDT最大余数分摊，900×4/5/1%=90，100%才分全部',()=>{
  assert.deepEqual(propertyRentAllocation(ins,lines([4,5,1]),900).items.map(l=>l.amount),[36,45,9]);
  const whole={...ins,totalRights:100,legalUnitsPerToken:0.1,terms:{participationRate:100}};
  assert.equal(propertyRentAllocation(whole,[{holderId:'H',investorId:'I',rights:100,tokens:1000}],600).gross,600);
  const fractional=propertyRentAllocation(ins,lines([1,1,1]),0.0001);
  assert.deepEqual(fractional.items.map(l=>l.amount),[0.000001,0.000001,0.000001]);
});
test('缺合同映射、重复持有人、超100%、七位金额拒绝',()=>{
  assert.throws(()=>propertyRentAllocation({...ins,mappingConfirmedAt:undefined},lines([5]),600));
  assert.throws(()=>propertyRentAllocation(ins,[...lines([5]),...lines([5])],600));
  assert.throws(()=>propertyRentAllocation(ins,lines([60,50]),600));
  assert.throws(()=>propertyRentAllocation(ins,lines([5]),1.0000001));
});
