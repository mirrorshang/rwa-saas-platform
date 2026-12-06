import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validatePublishedDto } from './validate-published-dto.mjs';

const read = path => JSON.parse(fs.readFileSync(new URL(`./evidence/${path}`, import.meta.url), 'utf8'));
const plain = read('joint-dubai-20261130/published-offering-v1.1.json');
const dual = read('FINAL-FIX-SPV/published-spv-income-v1.1.json');
const debt = read('joint-debt-20261130/published-debt-v1.1.json');
const issues = (dto, field) => validatePublishedDto(dto).filter(item => item.includes(field));

test('submitted residential, debt and real dual-role SPV disclosures preserve approved legal parties', () => {
  for (const dto of [plain, debt, dual]) assert.deepEqual(validatePublishedDto(dto), []);
  assert.deepEqual(dual.spv.roles, ['权益发行主体', '收益责任主体']);
  assert.equal(dual.right.legalIssuer, dual.spv.legalName);
  assert.equal(dual.right.responsibleParty, dual.spv.legalName);
});

test('without SPV, unknown, different or missing legal issuer is rejected', () => {
  for (const value of ['未知主体', ' ', undefined]) {
    const item = structuredClone(plain); item.right.legalIssuer = value;
    assert.ok(issues(item, 'right.legalIssuer').length, `must reject ${String(value)}`);
  }
});

test('real dual-role SPV rejects wrong or missing rights issuer and income responsible party', () => {
  for (const field of ['legalIssuer', 'responsibleParty']) for (const value of ['未知主体', '', undefined]) {
    const item = structuredClone(dual); item.right[field] = value;
    assert.ok(issues(item, `right.${field}`).length, `${field} must reject ${String(value)}`);
  }
});

test('SPV role and subject relation fields cannot be empty or contradictory', () => {
  const wrongRole = structuredClone(dual); wrongRole.spv.roles = ['权益发行主体', '偿付主体'];
  assert.ok(validatePublishedDto(wrongRole).length);
  const noRelation = structuredClone(dual); noRelation.spv.issuerRelationship = '';
  assert.ok(validatePublishedDto(noRelation).length);
  const noName = structuredClone(dual); noName.spv.legalName = '';
  assert.ok(issues(noName, 'spv.legalName').length);
});
