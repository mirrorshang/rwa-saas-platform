import fs from 'node:fs';

const spec = JSON.parse(fs.readFileSync(new URL('./V1.1-OPENAPI.yaml', import.meta.url), 'utf8'));
const schema = spec.components.schemas.PublishedOfferingDisclosure;
const schemas = spec.components.schemas;

function errors(value, rule, at = '$') {
  if (rule.$ref) return errors(value, schemas[rule.$ref.split('/').at(-1)], at);
  if (rule.oneOf) {
    return rule.oneOf.filter(part => errors(value, part, at).length === 0).length === 1 ? [] : [`${at}: oneOf`];
  }
  const found = [];
  if (rule.const !== undefined && value !== rule.const) found.push(`${at}: const`);
  if (rule.enum && !rule.enum.includes(value)) found.push(`${at}: enum`);
  if (rule.type) {
    const types = Array.isArray(rule.type) ? rule.type : [rule.type];
    const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : Number.isInteger(value) ? 'integer' : typeof value;
    if (!types.some(type => type === actual || type === 'number' && actual === 'integer')) return [...found, `${at}: type ${actual}`];
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) found.push(`${at}: finite`);
    if (rule.minimum !== undefined && value < rule.minimum) found.push(`${at}: minimum`);
    if (rule.exclusiveMinimum !== undefined && value <= rule.exclusiveMinimum) found.push(`${at}: exclusiveMinimum`);
    if (rule.maximum !== undefined && value > rule.maximum) found.push(`${at}: maximum`);
  }
  if (typeof value === 'string' && rule.pattern && !new RegExp(rule.pattern).test(value)) found.push(`${at}: pattern`);
  if (Array.isArray(value)) {
    if (rule.minItems !== undefined && value.length < rule.minItems) found.push(`${at}: minItems`);
    if (rule.uniqueItems && new Set(value.map(item => JSON.stringify(item))).size !== value.length) found.push(`${at}: uniqueItems`);
    if (rule.items) value.forEach((item, i) => found.push(...errors(item, rule.items, `${at}[${i}]`)));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of rule.required || []) if (!(key in value)) found.push(`${at}.${key}: required`);
    for (const [key, child] of Object.entries(rule.properties || {})) if (key in value) found.push(...errors(value[key], child, `${at}.${key}`));
    if (rule.additionalProperties === false) for (const key of Object.keys(value)) if (!(key in (rule.properties || {}))) found.push(`${at}.${key}: additionalProperties`);
    for (const [key, siblings] of Object.entries(rule.dependentRequired || {})) if (key in value) for (const sibling of siblings) if (!(sibling in value)) found.push(`${at}.${sibling}: dependentRequired`);
  }
  return found;
}

export function validatePublishedDto(dto) {
  const found = errors(dto, schema);
  if (dto?.spv?.roles && dto.spv.role !== dto.spv.roles[0]) found.push('$.spv.role: must equal roles[0]');
  for (const fact of dto?.asset?.facts || []) {
    if (/^(agreedPrice|appraisal|monthlyRent|netRent)Amount$/.test(fact.key) && !/^(AED|CNY|USD|EUR|GBP|HKD|SGD) (?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(fact.value)) found.push(`$.asset.facts.${fact.key}: currency and amount required`);
  }
  return found;
}

