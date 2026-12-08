import { companyDemo, emptyState, type AppState, type Asset, type BusinessFile, type Instrument, type Offering, type OfferingSnapshot, type PublicationSnapshot } from './data.ts';
import { ensureProjects } from './issuerModule01.ts';
import { allocateMockOrder, approveMockInvestorKyc, createMockInvestor, createMockOrder, deliverMockTokens, recordMockPayment, registerMockHolder } from './issuerModule03.ts';

const businessDate = '2026-12-06';
const publishedAt = '2026-12-05T08:00:00.000Z';
const legalName = '杉衡资本管理有限公司（演示）';
const file = (id: string, category: string): BusinessFile => ({ id, name: `${category}-${id}.pdf`, category, status: '可引用', version: 1, visibility: '公开' });

type ProjectSeed = { id: number; name: string; subtype: string; category: string; type: Instrument['type']; location: string; price: number; units: number; status: Offering['subscriptionStatus']; start: string; end: string; m: boolean };
const seeds: ProjectSeed[] = [
  { id: 1, name: '深圳安居住宅租金收益首期', subtype: '住宅物业', category: '房地产', type: '收益参与权', location: '中国 · 深圳', price: 100, units: 500, status: 'Sandbox 认购中', start: '2026-12-01', end: '2027-03-31', m: true },
  { id: 2, name: '华南物流企业借款债权首期', subtype: '单笔企业借款债权', category: '债权与应收款', type: '债权', location: '中国 · 深圳', price: 100, units: 400, status: 'Sandbox 认购中', start: '2026-12-01', end: '2027-02-28', m: true },
  { id: 3, name: '前海住宅租金收益运营期', subtype: '住宅物业', category: '房地产', type: '收益参与权', location: '中国 · 深圳', price: 100, units: 300, status: '已结束', start: '2026-09-01', end: '2026-10-31', m: true },
  { id: 4, name: '南山企业借款付息期', subtype: '单笔企业借款债权', category: '债权与应收款', type: '债权', location: '中国 · 深圳', price: 100, units: 300, status: '已结束', start: '2026-09-01', end: '2026-10-31', m: true },
  { id: 5, name: '宝安企业借款到期兑付', subtype: '单笔企业借款债权', category: '债权与应收款', type: '债权', location: '中国 · 深圳', price: 100, units: 300, status: '已结束', start: '2026-07-01', end: '2026-08-31', m: true },
  { id: 6, name: '杉衡住宅租金专属项目', subtype: '住宅物业', category: '房地产', type: '收益参与权', location: '中国 · 深圳', price: 200, units: 200, status: 'Sandbox 认购中', start: '2026-12-01', end: '2027-03-31', m: false },
];

function makeAsset(seed: ProjectSeed): Asset {
  const id = `CEDAR-AST-${seed.id}`;
  const nominalU = seed.price * seed.units;
  const maturity = seed.id === 5 ? '2026-12-31' : '2027-12-31';
  const home = ({
    1: { address: '深圳市南山区杉衡演示住宅 1 号', area: 85, price: 6_400_000, appraisal: 6_200_000, rent: 18_000, netRent: 15_000 },
    3: { address: '深圳市前海杉衡演示住宅 3 号', area: 92, price: 7_400_000, appraisal: 7_200_000, rent: 21_000, netRent: 17_500 },
    6: { address: '深圳市宝安区杉衡演示住宅 6 号', area: 76, price: 5_400_000, appraisal: 5_200_000, rent: 14_000, netRent: 11_800 },
  } as Record<number, { address: string; area: number; price: number; appraisal: number; rent: number; netRent: number }>)[seed.id];
  const residentialDetails = {
    address: home?.address, propertyLayout: '两室一厅', area: home?.area,
    use: '住宅出租', occupancy: '已出租（演示）', owner: legalName,
    rightNature: '住宅物业权利（模拟）', relation: '发行企业持有（演示）', operator: legalName,
    agreedPriceAmount: home?.price, agreedPriceCurrency: 'CNY',
    appraisalAmount: home?.appraisal, appraisalCurrency: 'CNY',
    monthlyRentAmount: home?.rent, monthlyRentCurrency: 'CNY', netRentAmount: home?.netRent, netRentCurrency: 'CNY',
    appraisalDate: '2026-11-30', appraiser: '杉衡演示估值机构',
    netRentPeriod: '2026-11', netRentCheckedAt: '2026-12-01', frequency: '每月',
    leaseStart: '2026-01-01', leaseEnd: '2027-12-31',
  };
  const debtDetails = {
    contractNumber: `DEMO-CEDAR-LOAN-${seed.id}`, signedDate: '2025-12-20',
    debtor: `杉衡演示债务人 ${seed.id}`, creditor: legalName,
    principal: nominalU, outstanding: nominalU, outstandingCheckedAt: '2026-12-01',
    annualRate: 8, interestStart: '2026-01-01', maturity, repayment: '到期一次还本',
    performance: '正常履约（演示）', guarantee: '无担保（演示）', restriction: '转让须符合权益文件',
    valuation: nominalU, valuationDate: '2026-12-01',
  };
  const details = seed.type === '债权' ? debtDetails : residentialDetails;
  const publicFields = seed.type === '债权'
    ? ['debtor', 'creditor', 'principal', 'outstanding', 'outstandingCheckedAt', 'annualRate', 'interestStart', 'maturity', 'repayment', 'performance', 'guarantee', 'restriction', 'valuation', 'valuationDate']
    : ['address', 'propertyLayout', 'area', 'use', 'occupancy', 'owner', 'rightNature', 'relation', 'operator', 'agreedPriceAmount', 'appraisalAmount', 'monthlyRentAmount', 'netRentAmount', 'appraisalDate', 'appraiser', 'netRentPeriod', 'netRentCheckedAt', 'frequency', 'leaseStart', 'leaseEnd'];
  const evidence = seed.type === '债权'
    ? ['借款合同', '债权证明', '余额证明', '估值依据']
    : ['权属证明', '估值依据', '租赁合同'];
  return { id, name: seed.name.replace(/首期|运营期|付息期|到期兑付|私享项目/g, ''), code: id, category: seed.category, subtype: seed.subtype,
    value: seed.type === '债权' ? nominalU : home.appraisal, status: 'Ready', updated: businessDate, location: seed.location, version: 1,
    assetSchemaVersion: 2, moneySchemaVersion: seed.type === '债权' ? undefined : 1,
    details, publicFields,
    files: evidence.map((category, index) => file(`CEDAR-AF-${seed.id}-${index + 1}`, category)) };
}

function makeInstrument(seed: ProjectSeed, asset: Asset): Instrument {
  const id = `CEDAR-INS-${seed.id}`;
  const core = file(`CEDAR-IF-${seed.id}`, '核心协议');
  const totalRights = seed.type === '债权' ? seed.units * 100 : seed.units;
  const legalUnitsPerToken = totalRights / seed.units;
  const maturityDate = seed.id === 5 ? '2026-12-31' : '2027-12-31';
  const base = { responsibleParty: legalName, rightsDescription: `${seed.name}对应的合同权益`, startDate: '2026-01-01',
    tokenLegalMapping: `每 Token 对应 ${legalUnitsPerToken} ${seed.type === '债权' ? 'U 投资者名义债权' : seed.type === '股权' ? '股普通股' : '份收益参与权益单位'}` };
  const terms = seed.type === '债权' ? { ...base, maturityDate, principal: totalRights, annualRate: 8, interestMethod: 'Actual/365 Fixed', frequency: '每月付息', repayment: '到期一次还本金', debtor: String(asset.details?.debtor) } :
    seed.type === '股权' ? { ...base, shareIssuer: legalName, shareClass: '普通股', shareCount: totalRights, votingRights: '按权益文件约定', dividendRights: '有合法可分配利润时按约定', liquidationRights: '按权益文件约定', exitArrangement: '转让限制以文件为准', termArrangement: '无固定期限' } :
    { ...base, maturityDate, revenueSource: '经核实的住宅租金', distributableBasis: '合同约定扣项后的净租金', participationRate: 50, frequency: '每月', expiryArrangement: '到期依合同结算' };
  return { id, assetId: asset.id, name: `${seed.name}权益`, type: seed.type, version: 'v1', totalRights, unit: seed.type === '债权' ? 'U 本金' : '权益单位', tokenCap: seed.units, used: seed.units,
    status: 'Ready', updated: businessDate, terms, files: [core], termsSchemaVersion: 2, mappingSchemaVersion: 2, legalUnitsPerToken,
    mappingBasisFileId: core.id, mappingBasisFileVersion: 1, mappingConfirmedAt: publishedAt, spvMode: '不涉及' };
}

export function cedarDemoState(): AppState {
  const company = { ...companyDemo, name: legalName, country: '中国 · 深圳', registration: 'DEMO-CEDAR-2026-001', email: 'demo@cedar.example', industry: '企业融资与资产权益投资' };
  const assets = seeds.map(makeAsset);
  const instruments = seeds.map((seed, index) => makeInstrument(seed, assets[index]));
  const offerings: Offering[] = seeds.map((seed, index) => ({
    id: `CEDAR-OFF-${seed.id}`, assetId: assets[index].id, instrumentId: instruments[index].id, name: seed.name, round: '第 1 期', tokens: seed.units, price: seed.price,
    start: seed.start, end: seed.end, status: seed.status === 'Sandbox 认购中' ? '认购中' : seed.status === '已结束' ? '已结束' : '待开始',
    walletId: 'CEDAR-WALLET', summary: `${seed.name}。仅供本地模拟演示，权利和现金流以项目文件为准。`, riskDisclosure: '资产经营、债务履约和流动性均存在风险；演示收益不构成保证。', minimum: seed.price,
    disclosureFiles: [file(`CEDAR-OF-${seed.id}`, '发行披露')], disclosureSchemaVersion: 2, returnDisclosure: { kind: '未提供' },
    confirmed: true, contractStatus: '模拟已部署', publicationStatus: 'Sandbox 已发布', subscriptionStatus: seed.status, tokenIssuanceStatus: '模拟已发行',
    assetVersion: 1, instrumentVersion: 'v1', revision: 1,
  }));
  const base = ensureProjects({ ...emptyState, company, kybStatus: '已通过', kybStep: 5, kybApplication: 'CEDAR-KYB-001', kybFiles: ['企业注册证明.pdf'],
    plan: 'Standard', billing: '年付', planEnd: '2027-12-06', assets, instruments, offerings, sandboxClock: businessDate,
    wallets: [{ id: 'CEDAR-WALLET', name: '杉衡企业 MPC 钱包', type: 'MPC 钱包', address: '0x1111111111111111111111111111111111111111', network: 'OP Mainnet', status: '已验证', isDefault: true }],
    portal: { name: '杉衡资本投资者门户', slug: 'cedar', saved: true, logo: '杉' }, scenario: '杉衡资本六项目跨端演示' });
  const publications: PublicationSnapshot[] = seeds.map((seed, index) => {
    const offering = base.offerings[index];
    const snapshot: OfferingSnapshot = { confirmedAt: publishedAt, issuer: { legalName, jurisdiction: '中国 · 深圳', slug: 'cedar' }, asset: assets[index], instrument: instruments[index],
      project: base.projects.find(project => project.id === offering.projectId)!, walletId: 'CEDAR-WALLET', walletAddress: base.wallets[0].address,
      disclosureFiles: offering.disclosureFiles || [], reservedTokens: seed.units, returnDisclosure: { kind: '未提供' }, disclosureSchemaVersion: 2,
      offeringTerms: { name: seed.name, round: '第 1 期', tokens: seed.units, price: seed.price, start: seed.start, end: seed.end,
        summary: offering.summary, riskDisclosure: offering.riskDisclosure, minimum: seed.price } };
    offering.confirmationSnapshot = snapshot;
    return { id: `CEDAR-PUB-${seed.id}`, offeringId: offering.id, taskId: `CEDAR-TASK-${seed.id}`, environment: 'Sandbox', publishedAt, confirmedOffering: snapshot,
      mockContractReference: `0xCEDAR${String(seed.id).padStart(34, '0')}` };
  });
  let state: AppState = { ...base, publications, issuanceTasks: seeds.map(seed => ({
    id: `CEDAR-TASK-${seed.id}`, offeringId: `CEDAR-OFF-${seed.id}`, environment: 'Sandbox' as const,
    status: '已核验' as const, submittedAt: publishedAt, updatedAt: publishedAt,
    readinessFingerprint: `cedar-demo-${seed.id}`, declaration: '演示发行任务', mockContractReference: `0xCEDAR${String(seed.id).padStart(34, '0')}`,
  })) };
  // Existing holdings use the same guarded transitions as an investor's new purchase.
  for (const seed of seeds.filter(row => row.id <= 5)) {
    const offeringId = `CEDAR-OFF-${seed.id}`;
    const when = seed.id === 5 ? '2026-07-10' : seed.id >= 3 ? '2026-09-10' : '2026-12-02';
    const quantity = seed.id <= 2 ? 10 : 60;
    const opened: AppState = { ...state, offerings: state.offerings.map(row => row.id === offeringId ? { ...row, subscriptionStatus: 'Sandbox 认购中' } : row) };
    const investorKey = `cedar-history-${seed.id}`;
    const investorResult = createMockInvestor(opened, offeringId, `演示持有人 ${seed.id}`, '自然人', investorKey);
    if (investorResult.error) throw new Error(investorResult.error);
    const investor = investorResult.state.investors.find(row => row.requestKey === investorKey)!;
    const approved = approveMockInvestorKyc(investorResult.state, investor.id);
    if (approved.error) throw new Error(approved.error);
    const orderResult = createMockOrder(approved.state, offeringId, investor.id, quantity, `cedar-order-${seed.id}`, when);
    if (orderResult.error) throw new Error(orderResult.error);
    const order = orderResult.state.orders.find(row => row.requestKey === `cedar-order-${seed.id}`)!;
    const paid = recordMockPayment(orderResult.state, order.id, `cedar-payment-${seed.id}`, 'success', `${when}T08:00:00Z`);
    if (paid.error) throw new Error(paid.error);
    const allocated = allocateMockOrder(paid.state, order.id, `${when}T09:00:00Z`);
    if (allocated.error) throw new Error(allocated.error);
    const registered = registerMockHolder(allocated.state, order.id, `${when}T10:00:00Z`);
    if (registered.error) throw new Error(registered.error);
    const delivered = deliverMockTokens(registered.state, order.id, `${when}T11:00:00Z`);
    if (delivered.error) throw new Error(delivered.error);
    state = { ...delivered.state, offerings: delivered.state.offerings.map(row => row.id === offeringId ? { ...row, subscriptionStatus: seed.status } : row) };
  }
  return state;
}

export function seedCedarMListings(storage: Pick<Storage, 'setItem'>) {
  const published = seeds.filter(seed => seed.m);
  storage.setItem('rwa-v11-joint-applications', JSON.stringify(published.map(seed => ({ offeringId: `cedar--CEDAR-OFF-${seed.id}`, publicationId: `CEDAR-PUB-${seed.id}` }))));
  storage.setItem('rwa-v11-joint-listings', JSON.stringify(published.map(seed => ({ offeringId: `cedar--CEDAR-OFF-${seed.id}`, publicationId: `CEDAR-PUB-${seed.id}`, channel: 'M', review: '已批准', publication: '已上架' }))));
}
