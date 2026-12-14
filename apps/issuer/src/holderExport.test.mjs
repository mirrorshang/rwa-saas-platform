import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptanceSandbox } from './acceptanceSandbox.ts';
import { holderExportRows } from './holderExport.ts';
test('export contains only selected holders, separate rights units and no identity contact fields',()=>{
  const s=acceptanceSandbox();s.investors[0].name='Sensitive name';s.investors[0].email='private@example.test';
  const holders=s.holders.filter(h=>['HOL-3001','HOL-3009','SBH-TRANSFER-1'].includes(h.id));
  const rows=holderExportRows(s,holders),text=JSON.stringify(rows);
  assert.equal(rows.length,4);assert.match(text,/USDT 名义本金/);assert.match(text,/% 收益参与比例/);assert.match(text,/股/);
  assert.doesNotMatch(text,/Sensitive name|private@example/);
  assert.doesNotMatch(text,/HOL-3002/);
});
