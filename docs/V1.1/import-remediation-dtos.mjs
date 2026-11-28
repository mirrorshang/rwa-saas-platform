import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const issuerEvidence = process.env.ISSUER_EVIDENCE_DIR
  ? path.resolve(process.env.ISSUER_EVIDENCE_DIR)
  : path.resolve(here, '../../../v11-issuer/docs/V1.1/evidence');
const target = path.resolve(here, '../../apps/investor-portal/src/generated/published-offerings.json');
const rows = JSON.parse(fs.readFileSync(target, 'utf8'));
const sources = [
  'issuer-remediation-residential-debt-20261129/published-offering-v1.1.json',
  'issuer-remediation-residential-debt-20261129/published-debt-v1.1.json',
  'issuer-remediation-20261129/published-offering-v1.1.json',
  'issuer-remediation-zero-20261129/published-offering-v1.1.json',
  'issuer-remediation-negative-20261129/published-offering-v1.1.json',
  'issuer-remediation-spv-20261129/published-spv-income-v1.1.json',
  'issuer-remediation-spv-debt-20261129/published-spv-debt-v1.1.json',
];
const imported = [];
for (const relative of sources) {
  const bytes = fs.readFileSync(path.join(issuerEvidence, relative));
  const dto = JSON.parse(bytes);
  const index = rows.findIndex(row => row.issuer.slug === dto.issuer.slug && row.source.offeringId === dto.source.offeringId);
  if (index < 0 || rows.findIndex((row, i) => i !== index && row.issuer.slug === dto.issuer.slug && row.source.offeringId === dto.source.offeringId) >= 0)
    throw new Error(`Missing or duplicate target for ${dto.issuer.slug}/${dto.source.offeringId}`);
  rows[index] = dto;
  imported.push({ source: relative, issuer: dto.issuer.slug, offeringId: dto.source.offeringId, sha256: crypto.createHash('sha256').update(bytes).digest('hex') });
}
fs.writeFileSync(target, JSON.stringify(rows, null, 2) + '\n');
const evidenceDir = path.join(here, 'evidence', 'vm-remediation-20261129');
fs.mkdirSync(evidenceDir, { recursive: true });
fs.writeFileSync(path.join(evidenceDir, 'import-log.json'), JSON.stringify({ imported, target: 'apps/investor-portal/src/generated/published-offerings.json', totalRows: rows.length }, null, 2) + '\n');
console.log(JSON.stringify({ imported: imported.length, totalRows: rows.length }));
