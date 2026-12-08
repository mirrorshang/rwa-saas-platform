// A one-page, visibly invalid evidence sample for the isolated file-picker flow.
// ASCII keeps the tiny PDF self-contained; the Chinese category remains in the filename.
export function samplePdf(scenario, document) {
  const safe = value => String(value).replace(/[^\x20-\x7e]/g, '?').replace(/[\\()]/g, '\\$&');
  const types = {
    '企业注册证明': 'Company registration sample', '权属证明': 'Ownership sample',
    '估值依据': 'Valuation sample', '租赁合同': 'Lease sample',
    '借款合同': 'Loan agreement sample', '债权证明': 'Debt claim sample',
    '余额证明': 'Outstanding balance sample', '权益条款': 'Rights terms sample',
    'Token映射依据': 'Token mapping sample', '风险披露': 'Risk disclosure sample',
    'SPV注册证明': 'SPV registration sample', 'SPV资产授权': 'SPV authority sample',
    'SPV权益文件': 'SPV rights sample', '净租金收入证明': 'Net rent sample',
    '投资者本金依据': 'Investor principal sample',
  };
  const lines = [
    'FICTITIOUS TEST SAMPLE - NO LEGAL EFFECT',
    'Local RWA V1.1 UI test fixture only',
    `Scenario: ${safe(scenario.id)}`,
    `Company: ${safe(scenario.company)}`,
    `Reference: ${safe(document.ownerId)}`,
    `Document type: ${safe(types[document.category] || 'Other test sample')}`,
    'No real signature, ownership, valuation or payment is evidenced.',
    'Use only in the isolated local file selection workflow.',
  ];
  const stream = lines.map((line, index) =>
    `BT /F1 ${index === 0 ? 16 : 11} Tf 48 ${770 - index * 34} Td (${line}) Tj ET`).join('\n') + '\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const [index, object] of objects.entries()) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  }
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}
