import test from 'node:test';
import assert from 'node:assert/strict';
import { formalFact } from './formalCopy.ts';

test('unverified fixture values remain undisclosed rather than becoming financial facts', () => {
  for (const value of ['500,000 U（演示）', '演示企业 A', '本页企业信息为示例内容。', '仅用于模板检查', 'M Listing 未生效']) {
    assert.equal(formalFact(value), '待正式披露');
  }
  assert.equal(formalFact('合同固定年利率 12% · 非保证兑付'), '合同固定年利率 12% · 非保证兑付');
  assert.equal(formalFact('核实净租金 AED -1200'), '核实净租金 AED -1200');
  assert.equal(formalFact('每 Token 名义本金'), '每份对应名义本金');
});
