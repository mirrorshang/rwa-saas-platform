import test from 'node:test';
import assert from 'node:assert/strict';
import { formalFact, formalServiceError } from './formalCopy.ts';

test('unverified fixture values remain undisclosed rather than becoming financial facts', () => {
  for (const value of ['500,000 U（演示）', 'Sandbox 企业债权', '演示企业 A', '本页企业信息为示例内容。', '仅用于模板检查', 'M Listing 未生效']) {
    assert.equal(formalFact(value), '待正式披露');
  }
  assert.equal(formalFact('合同固定年利率 12% · 非保证兑付'), '合同固定年利率 12% · 非保证兑付');
  assert.equal(formalFact('核实净租金 AED -1200'), '核实净租金 AED -1200');
  assert.equal(formalFact('每 Token 名义本金'), '每份对应名义本金');
  assert.equal(formalFact('杉衡演示债务人 2', true), '杉衡演示债务人 2');
});

test('form errors retain the exact blocking cause without internal test instructions',()=>{
 assert.equal(formalServiceError('请输入页面显示的六位 Mock 验证码'),'请输入已取得的六位验证码');
 assert.equal(formalServiceError('当前浏览器不支持 Mock 容量锁，无法安全创建订单'),'当前浏览器不支持所需的并发保护能力，无法安全创建订单');
 for(const message of ['验证码已过期，请重新获取','原付款操作已存在，请先核对状态','当前可售容量不足'])assert.equal(formalServiceError(message),message);
});
