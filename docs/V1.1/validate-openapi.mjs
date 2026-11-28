import assert from 'node:assert/strict';
import fs from 'node:fs';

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
assert.equal(candidate.paths['/api/v1/public-disclosures/{publicationId}'].get.security.length, 0);
assert.ok(candidate.paths['/api/v1/public-disclosures/{publicationId}/files/{fileId}'].get.security.length);
console.log(JSON.stringify({ originalPaths: Object.keys(original.paths).length, candidatePaths: Object.keys(candidate.paths).length, refs, result: 'PASS' }));
