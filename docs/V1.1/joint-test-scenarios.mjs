import { emptyState } from '../../apps/issuer/src/data.ts';

const checkedAt = '2026-11-28';
const preparedAt = '2026-12-01';
const companies = {
  residential: {
    name: 'Dubai Property A LLC', registration: 'TEST-DXB-PROPERTY-A-001',
    address: 'Marina Walk, Dubai, UAE（虚构测试地址）',
    industry: '房地产', description: '迪拜住宅物业持有与租赁运营；本企业及资料均为虚构测试数据。',
    email: 'issuer-a@example.test', slug: 'dubai-property-a',
  },
  debt: {
    name: 'Dubai Debt B LLC', registration: 'TEST-DXB-DEBT-B-001',
    address: 'Business Bay, Dubai, UAE（虚构测试地址）',
    industry: '企业融资', description: '单笔企业借款债权管理；本企业及资料均为虚构测试数据。',
    email: 'issuer-b@example.test', slug: 'dubai-debt-b',
  },
};

export function createJointScenario(kind) {
  if (!Object.hasOwn(companies, kind)) throw new Error('未知测试场景');
  const company = companies[kind];
  const residential = kind === 'residential';
  const scenarioId = `DXB-${residential ? 'PROPERTY-A' : 'DEBT-B'}-20261201`;
  const assetId = `AST-${scenarioId}`;
  const categories = residential ? ['权属证明', '估值依据', '租赁合同'] : ['借款合同', '债权证明', '余额证明', '估值依据'];
  const files = categories.map((category, index) => ({
    id: `FILE-${scenarioId}-${index + 1}`, name: `${scenarioId}-${category}.pdf`,
    category, status: '待扫描', version: 1, visibility: '内部',
  }));
  const asset = {
    id: assetId, name: residential ? 'Dubai Marina Residence A' : 'Dubai Business Bay Corporate Loan B',
    code: assetId, category: residential ? '房地产' : '债权与应收款',
    subtype: residential ? '住宅物业' : '单笔企业借款债权',
    value: residential ? 0 : 400000, status: 'Draft', updated: preparedAt,
    location: residential ? 'Dubai Marina, Dubai, UAE' : 'Business Bay, Dubai, UAE',
    details: residential ? {
      address: 'Marina Walk, Tower A, Unit 1201, Dubai, UAE（虚构测试地址）',
      propertyLayout: '两室一厅一卫', area: '80', use: '普通住宅', occupancy: '已出租',
      owner: company.name, rightNature: '所有权', relation: '发行企业直接持有该物业',
      operator: company.name, agreedPriceAmount: '2000000', agreedPriceCurrency: 'AED',
      appraisalAmount: '1900000', appraisalCurrency: 'AED', appraisalDate: checkedAt,
      appraiser: 'Dubai Valuation A Ltd（虚构）', monthlyRentAmount: '10000', monthlyRentCurrency: 'AED',
      netRentAmount: '8500', netRentCurrency: 'AED', netRentPeriod: '2026-11',
      netRentCheckedAt: checkedAt, frequency: '按月', leaseStart: '2026-10-01', leaseEnd: '2027-09-30',
    } : {
      contractNumber: 'TEST-DXB-LOAN-B-2026-001', signedDate: '2026-10-01',
      creditor: company.name, debtor: 'Dubai Borrower C LLC（虚构）',
      principal: '400000', outstanding: '400000', outstandingCheckedAt: checkedAt,
      annualRate: '12', interestStart: preparedAt, maturity: '2027-12-01',
      repayment: '到期一次还本', performance: '正常履约', guarantee: '无',
      restriction: '无', valuation: '400000', valuationDate: checkedAt,
    },
    publicFields: [], assetSchemaVersion: 2, ...(residential ? { moneySchemaVersion: 1 } : {}),
    files, missing: categories.map(category => `${category}尚待文件核验`), version: 1,
  };
  if (residential) asset.address = asset.details.address;
  const issuer = {
    ...structuredClone(emptyState), schemaVersion: 4,
    company: {
      name: company.name, type: '有限责任公司', country: '阿联酋迪拜',
      registration: company.registration, address: company.address, website: 'https://example.test',
      industry: company.industry, description: company.description,
      representative: '测试授权代表', contact: '测试联系人', email: company.email,
    },
    kybStatus: '草稿', kybFiles: [],
    assets: [asset], sandboxClock: preparedAt, scenario: `${scenarioId} 虚构资料准备`,
    portal: { name: `${company.name} 投资者门户`, slug: company.slug, saved: false, logo: '' },
  };
  const documents = [
    { name: `${scenarioId}-企业注册证明.pdf`, category: '企业注册证明', ownerId: company.registration },
    ...files.map(file => ({ name: file.name, category: file.category, ownerId: assetId })),
    ...['权益条款', 'Token映射依据', '风险披露', ...(residential ? ['SPV注册证明', 'SPV资产授权', 'SPV权益文件', '净租金收入证明'] : ['投资者本金依据'])].map(category => ({
      name: `${scenarioId}-${category}.pdf`, category, ownerId: assetId,
    })),
  ].map(document => ({
    ...document,
    content: `虚构测试样例 · 不具有法律效力\n场景：${scenarioId}\n企业：${company.name}\n地区：Dubai, UAE\n关联资料：${document.ownerId}\n材料类型：${document.category}\n核对日期：${checkedAt}\n金额与条款请核对同场景清单；本文件仅用于本机文件选择与核验流程。\n`,
  }));
  return {
    version: 1, id: scenarioId, kind, issuer,
    manifest: {
      id: scenarioId, kind, preparedAt, company: company.name, registration: company.registration,
      assetId, channelPath: `/v/${company.slug}`, documents,
      investors: [
        { email: `alice.${kind}@example.test`, channel: 'V', task: '正常注册、提交 KYC 后由控制台返回通过；使用默认 MPC 钱包认购。' },
        { email: `bob.${kind}@example.test`, channel: 'V', task: '正常注册，保留未完成 KYC，检查公开浏览与认购前认证门禁。' },
        { email: `carol.${kind}@example.test`, channel: 'M', task: '正常注册与 KYC；在钱包页绑定测试自有钱包后认购。' },
        { email: `dana.${kind}@example.test`, channel: 'M', task: '正常注册；用于余额不足、付款失败及异常订单的隔离场景。' },
      ],
      steps: [
        '下载虚构 PDF；在 Issuer 企业认证页核对资料，通过文件选择器选择注册证明，逐步确认并提交 KYB。',
        '在独立测试控制台返回原 KYB 申请、钱包与 Standard 结果。',
        '在资产详情继续编辑草稿，核对字段、选择公开字段；文件核验后手动完成资料检查。',
        '正常创建权益、确认 Token 映射、保存门户和发行方案，再核对与发行。',
        '正常申请 M 上架，由本控制台返回独立审批；投资者在 V/M 注册和认购。',
        '在 Issuer 查看原订单与持有人，再创建分配批次；投资者在本人收益详情申请领取。',
      ],
      parameters: residential ? [
        ['资产原币', 'AED；合同月租 10,000，已核净租 8,500，约定价 2,000,000，评估 1,900,000'],
        ['净租金依据', `2026-11；核对日期 ${checkedAt}；公开披露须在正常表单逐项授权`],
        ['权益与映射', '收益参与权；法定权益 25,000 份，Token 上限 25,000；1 Token = 1 份'],
        ['已有 SPV 多角色样例', 'Dubai Marina SPV A Ltd（虚构）；Dubai, UAE；TEST-DXB-SPV-A-001；底层资产持有人、收益责任主体。采用时在正常表单同步调整权利人关系及法律责任主体，并上传对应材料。'],
        ['发行与认购', '发行 25,000 Token，价格 10 U；最低 100 U；V/M 各认购 100 Token（1,000 U）'],
        ['收益输入', 'AED 8,500；本机测试人工换算依据 1 U = 4.25 AED → 2,000 U；不得自动换汇'],
      ] : [
        ['底层债权', 'Dubai Borrower C LLC（虚构）；原始本金及未偿余额各 400,000 U'],
        ['投资者法律本金', '独立填写 400,000 U，须引用本金依据；不从认购价格反推'],
        ['合同与回报', '合同固定年利率 12%；发行方预期年化回报 8%～10% 独立披露'],
        ['计息与期限', 'Actual/365 Fixed；2026-12-01 起息，2027-12-01 到期；每月付息、到期一次还本'],
        ['权益与映射', '债权；法定权益 400,000 U，Token 上限 4,000；1 Token = 100 U 法律本金'],
        ['发行与认购', '发行 4,000 Token，价格 100 U；最低 1,000 U；V/M 各认购 2,000 Token（200,000 U）'],
      ],
    },
  };
}
