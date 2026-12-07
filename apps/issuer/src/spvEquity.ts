import type { Asset, Instrument, Offering } from './data.ts';

export const SPV_EQUITY_SUBTYPE = '非上市企业普通股权';
export const SPV_EQUITY_EVIDENCE = ['公司及股本证明', '股份取得协议', '发行或转让授权', 'SPV 持股登记证明', '估值依据'] as const;
export const SPV_COLLECTION_EVIDENCE = 'SPV 收款授权';

const value = (details: Asset['details'], key: string) => String(details?.[key] ?? '').trim();
const positiveInteger = (input: string) => /^\d+$/.test(input) && Number.isSafeInteger(Number(input)) && Number(input) > 0;
const validDate = (input: string) => /^\d{4}-\d{2}-\d{2}$/.test(input) && !Number.isNaN(Date.parse(`${input}T00:00:00Z`)) && new Date(`${input}T00:00:00Z`).toISOString().slice(0, 10) === input;
const fileReady = (files: Asset['files'], category: string) => files?.some(file => file.category === category && file.status === '可引用' && Number.isSafeInteger(file.version) && Number(file.version) > 0) || false;

export function spvEquityAssetMissing(asset: Asset): string[] {
  if (asset.subtype !== SPV_EQUITY_SUBTYPE) return [];
  if (asset.assetSchemaVersion !== 2) return ['历史股权示例须按新版 SPV 股权资料重新建档'];
  const d = asset.details;
  const missing: string[] = [];
  for (const [key, label] of [
    ['investee', '被投企业法定名称'], ['investeeJurisdiction', '被投企业注册地区'],
    ['investeeRegistration', '被投企业注册编号'], ['shareClass', '底层股份类别'],
    ['ownershipHolder', '底层股份登记持有人'], ['shareRegisterDate', '股东名册基准日'],
    ['acquisitionMode', '底层股份取得方式'], ['valuationCurrency', '估值币种'],
    ['valuationBasis', '估值口径'],
  ] as const) if (!value(d, key)) missing.push(label);
  const held = value(d, 'shareCount');
  const issued = value(d, 'issuedShares');
  if (!positiveInteger(held)) missing.push('SPV 已登记持有股数须为正整数');
  if (!positiveInteger(issued) || Number(issued) < Number(held)) missing.push('该类别已发行股数不得小于 SPV 持股数');
  if (positiveInteger(held) && positiveInteger(issued) && Number(issued) >= Number(held)) {
    const actual = Number(held) / Number(issued) * 100;
    if (Math.abs(Number(value(d, 'ownershipPercent')) - actual) > 0.0001) missing.push('底层持股比例与股数不一致');
  }
  if (!validDate(value(d, 'shareRegisterDate'))) missing.push('股东名册基准日无效');
  if (!validDate(value(d, 'valuationDate'))) missing.push('估值日期无效');
  if (!(Number(value(d, 'valuation')) > 0) || !Number.isFinite(Number(value(d, 'valuation')))) missing.push('估值金额须大于零');
  const mode = value(d, 'acquisitionMode');
  if (mode !== '被投企业新发行' && mode !== '原股东转让') missing.push('底层股份取得方式无效');
  if (mode === '原股东转让' && !value(d, 'sourceShareholder')) missing.push('原股东法定名称');
  if (value(d, 'restrictionStatus') !== '已核验可持有') missing.push('股权限制尚未核验解除');
  for (const category of SPV_EQUITY_EVIDENCE) if (!fileReady(asset.files, category)) missing.push(`缺少可引用文件：${category}`);
  return missing;
}

export function spvEquityInstrumentMissing(instrument: Instrument, asset?: Asset): string[] {
  if (asset?.subtype !== SPV_EQUITY_SUBTYPE || instrument.type !== '股权') return [];
  const issues: string[] = [];
  const spv = instrument.spv;
  const roles = spv?.roles || (spv?.role ? [spv.role] : []);
  if (instrument.spvMode !== '已有SPV' || !spv) issues.push('股权发行仅支持已核实的单层 SPV');
  if (!roles.includes('底层资产持有人') || !roles.includes('权益发行主体')) issues.push('SPV 须同时为底层资产持有人和投资者权益发行主体');
  if (spv?.legalName?.trim() !== value(asset.details, 'ownershipHolder')) issues.push('SPV 名称须与底层股东名册登记持有人一致');
  if (String(instrument.terms?.equityStructure || '').trim() !== 'SPV股权') issues.push('投资者法律权益须明确为 SPV 股权');
  if (String(instrument.terms?.shareIssuer || '').trim() !== spv?.legalName?.trim()) issues.push('SPV 须为投资者股份发行主体');
  if (String(instrument.terms?.responsibleParty || '').trim() !== spv?.legalName?.trim()) issues.push('SPV 须为投资者股权责任主体');
  return issues;
}

export function spvEquityOfferingMissing(offering: Offering, asset?: Asset, instrument?: Instrument): string[] {
  if (asset?.subtype !== SPV_EQUITY_SUBTYPE) return [];
  const issues = instrument ? spvEquityInstrumentMissing(instrument, asset) : ['缺少 SPV 股权权益结构'];
  const spvName = instrument?.spv?.legalName?.trim();
  if (!spvName || offering.equityProceedsRecipient?.trim() !== spvName) issues.push('股权发行收款法律主体须为 SPV');
  if (!fileReady(offering.disclosureFiles, SPV_COLLECTION_EVIDENCE)) issues.push('SPV 收款授权文件须可引用');
  return issues;
}
