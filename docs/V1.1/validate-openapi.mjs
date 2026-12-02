import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validatePublishedDto } from './validate-published-dto.mjs';

const original = JSON.parse(fs.readFileSync(new URL('../V1.0/openapi.yaml', import.meta.url), 'utf8'));
const candidate = JSON.parse(fs.readFileSync(new URL('./V1.1-OPENAPI.yaml', import.meta.url), 'utf8'));
for (const [path, methods] of Object.entries(original.paths)) {
  assert.ok(candidate.paths[path], `V1.0 path removed: ${path}`);
  for (const method of Object.keys(methods)) assert.ok(candidate.paths[path][method], `V1.0 operation removed: ${method} ${path}`);
}
let refs = 0;
const visit = value => {
  if (!value || typeof value !== 'object') return;
  if (typeof value.$ref === 'string') {
    refs += 1;
    const name = value.$ref.split('/').at(-1);
    assert.ok(candidate.components.schemas[name], `unresolved ref: ${value.$ref}`);
  }
  for (const child of Object.values(value)) visit(child);
};
visit(candidate);
for (const [path, method] of [['/api/v1/assets','post'],['/api/v1/assets/{id}/instruments','post'],['/api/v1/offerings','post']])
  assert.ok(candidate.paths[path][method].requestBody.content['application/json'].schema.properties, `missing create contract: ${path}`);
const returns = candidate.components.schemas.V11ReturnDisclosure.oneOf[1].properties;
assert.equal(returns.minPercent.exclusiveMinimum, undefined);
assert.equal(returns.maxPercent.exclusiveMinimum, undefined);
const residential = candidate.components.schemas.V11ResidentialMoneyDetails;
assert.ok(residential, 'missing residential money detail contract');
for (const kind of ['agreedPrice', 'appraisal', 'monthlyRent', 'netRent']) {
  assert.equal(residential.properties[`${kind}Amount`].type, 'string');
  assert.deepEqual(residential.properties[`${kind}Currency`].enum, ['AED', 'CNY', 'USD', 'EUR', 'GBP', 'HKD', 'SGD']);
}
for (const [path, method, section] of [['/api/v1/assets', 'post', 'requestBody'], ['/api/v1/assets/{id}', 'patch', 'requestBody'], ['/api/v1/assets/{id}', 'get', 'responses']]) {
  const operation = candidate.paths[path][method];
  const schema = section === 'requestBody' ? operation.requestBody.content['application/json'].schema : operation.responses['200'].content['application/json'].schema;
  assert.deepEqual(schema.properties.moneySchemaVersion, { type: 'integer', enum: [1], description: '住宅原币金额字段版本；旧资产缺失时沿用历史 CNY 字段语义' });
  assert.equal(schema.properties.details.$ref, '#/components/schemas/V11ResidentialMoneyDetails');
}
for (const name of ['V11Spv', 'PublishedOfferingDisclosure']) {
  const spv = name === 'V11Spv' ? candidate.components.schemas[name] : candidate.components.schemas[name].properties.spv.oneOf[1];
  assert.equal(spv.properties.roles.type, 'array', `${name}.roles missing`);
  assert.equal(spv.properties.roles.minItems, 1);
}
assert.equal(candidate.paths['/api/v1/public-disclosures/{publicationId}'].get.security.length, 0);
assert.ok(candidate.paths['/api/v1/public-disclosures/{publicationId}/files/{fileId}'].get.security.length);
const samples = [
  'joint-dubai-20261130/published-offering-v1.1.json',
  'FINAL-FIX-F01/published-offering-v1.1.json',
  'FINAL-FIX-SPV/published-spv-income-v1.1.json',
  'issuer-remediation-residential-debt-20261129/published-debt-v1.1.json',
  'joint-debt-20261130/published-debt-v1.1.json',
];
for (const sample of samples) {
  const dto = JSON.parse(fs.readFileSync(new URL(`./evidence/${sample}`, import.meta.url), 'utf8'));
  assert.deepEqual(validatePublishedDto(dto), [], `DTO / OpenAPI mismatch: ${sample}`);
}
const residentialDto = JSON.parse(fs.readFileSync(new URL(`./evidence/${samples[0]}`, import.meta.url), 'utf8'));
assert.equal(residentialDto.issuer.legalName, 'Dubai Property A LLC');
assert.match(residentialDto.asset.location, /Dubai/);
assert.match(residentialDto.asset.facts.find(fact => fact.key === 'address').value, /Dubai/);
assert.ok(!JSON.stringify(residentialDto).includes('北京市'));
const moneyFact = residentialDto.asset.facts.find(fact => fact.key === 'netRentAmount');
assert.ok(moneyFact, 'real residential DTO must contain net rent fact');
assert.ok(validatePublishedDto({ ...residentialDto, asset: { ...residentialDto.asset, facts: [{ ...moneyFact, value: '8500' }] } }).some(issue => issue.includes('currency and amount')));
const spvDto = JSON.parse(fs.readFileSync(new URL(`./evidence/${samples[2]}`, import.meta.url), 'utf8'));
const debtDto = JSON.parse(fs.readFileSync(new URL(`./evidence/${samples[4]}`, import.meta.url), 'utf8'));
assert.equal(debtDto.issuer.legalName, 'Dubai Debt B LLC');
assert.match(debtDto.asset.location, /Dubai/);
assert.equal(debtDto.right.legalIssuer, debtDto.issuer.legalName);
assert.equal(debtDto.right.schedule.maturityDate, '2027-12-01');
assert.equal(debtDto.right.legalUnitsPerToken, 100);
assert.ok(validatePublishedDto({ ...spvDto, spv: { ...spvDto.spv, roles: ['未知角色'] } }).length);
assert.ok(validatePublishedDto({ ...spvDto, spv: { ...spvDto.spv, roles: ['底层资产持有人', '底层资产持有人'] } }).length);
assert.ok(validatePublishedDto({ ...residentialDto, right: { ...residentialDto.right, legalIssuer: '未知主体' } }).some(issue => issue.includes('legalIssuer')));
assert.ok(validatePublishedDto({ ...spvDto, right: { ...spvDto.right, legalIssuer: '未知主体' } }).some(issue => issue.includes('legalIssuer')));
assert.ok(validatePublishedDto({ ...spvDto, right: { ...spvDto.right, responsibleParty: '未知主体' } }).some(issue => issue.includes('responsibleParty')));
console.log(JSON.stringify({ originalPaths: Object.keys(original.paths).length, candidatePaths: Object.keys(candidate.paths).length, refs, dtoSamples: samples.length, result: 'PASS' }));
