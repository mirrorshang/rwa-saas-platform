import { emptyState, companyDemo, type AppState, type Asset, type BusinessFile, type Instrument, type Offering } from './data.ts';
import { ensureProjects } from './issuerModule01.ts';
import { canonicalTokenMapping } from './v11Instrument.ts';
import { confirmAndLaunchSandboxOffering } from './issuerOfferingLaunch.ts';
import { advanceSandboxIssuance, refreshSandboxSale, resolveSandboxIssuance } from './issuerModule02.ts';
import { allocateMockOrder, approveMockInvestorKyc, createHolderSnapshot, createMockInvestor, createMockOrder, deliverMockTokens, recordMockPayment, registerMockHolder } from './issuerModule03.ts';
import { confirmRentBatch, confirmRentReport, createRentBatch, createRentReport, fundClaimBatch, payMockDistributionLine } from './issuerModule04.ts';
import { createDebtSchedule, createDebtInterestBatch, confirmDebtBatch, createDebtPrincipalBatch, settleDebtRegistry, disposeDebtTokens, completeDebt } from './issuerModule05.ts';
import { equityCapital } from './directEquity.ts';
import { createEquityDividend, confirmEquityDividend } from './equityDividend.ts';
import { recordClaimRequest, recordClaimOutcome } from './issuerModule04.ts';

export const ACCEPTANCE_TENANT = 'issuer-v11-acceptance';
export const ACCEPTANCE_DATE = '2026-12-12';
const companyName = '澄光资产科技有限公司（Sandbox）';
const addr = (n: number) => `0x${n.toString(16).padStart(40, '0')}`;
const hash = (n: number) => `0x${n.toString(16).padStart(64, '0')}`;
export const sandboxFile = (id: string, category: string, visibility: BusinessFile['visibility'] = '公开'): BusinessFile => ({
  id, name: `Sandbox-${category}-${id}.pdf`, category, status: '可引用', version: 1, visibility,
});

/** Original local illustration fixtures: no external image service or actual property claims. */
export function propertyPhotos(id: string, kind: string) {
  return [0, 1, 2].map(i => {
    const windows = Array.from({ length: kind === '工业园/仓储物流物业' ? 4 : 12 }, (_, n) =>
      `<rect x="${150 + n % 4 * 50}" y="${130 + Math.floor(n / 4) * 48}" width="28" height="30" fill="${i === 1 ? '#e8b876' : '#c9dce6'}"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400"><rect width="640" height="400" fill="${['#e9f0f1','#f3eee6','#e6edf3'][i]}"/><circle cx="530" cy="65" r="30" fill="#f3c68b"/><path d="M0 320H640V400H0Z" fill="#9bada1"/><rect x="110" y="90" width="300" height="232" rx="6" fill="${['#566d7a','#80695c','#617e7c'][i]}"/>${windows}<path d="M90 90L260 35L430 90Z" fill="#394e58"/><rect x="310" y="244" width="54" height="78" fill="#e1ddd4"/><text x="30" y="365" font-family="sans-serif" font-size="19" fill="#fff">Sandbox · ${kind} · ${['外立面','公共空间示意','另一视角'][i]}</text></svg>`;
    return { id: `${id}-IMG-${i + 1}`, name: `Sandbox-${kind}-${i + 1}.svg`, dataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) };
  });
}

function property(n: number, subtype: string, label: string, draft = false): Asset {
  const id = `SBA-RE-${n}`;
  const home = subtype === '住宅物业';
  const valuation = 240_000 + n * 45_000;
  const details: NonNullable<Asset['details']> = home ? {
    address: `Sandbox 示例市澄光路 ${n} 号（虚构物业）`, propertyLayout: n === 2 ? '一室一厅' : '两室一厅', area: 70 + n * 12,
    use: '住宅', occupancy: n === 2 ? '空置' : '已出租', owner: companyName, rightNature: '所有权（模拟）', relation: '发行企业直接持有', operator: companyName,
    agreedPriceAmount: valuation - 10_000, agreedPriceCurrency: 'USDT', appraisalAmount: valuation, appraisalCurrency: 'USDT', appraisalDate: '2026-11-01', appraiser: 'Sandbox 虚构估值机构',
    monthlyRentAmount: n === 2 ? 0 : 1800, monthlyRentCurrency: 'USDT', netRentAmount: n === 2 ? 0 : 1500, netRentCurrency: 'USDT',
    netRentPeriod: '2026-11', netRentCheckedAt: '2026-12-01', frequency: '按月', leaseStart: '2026-01-01', leaseEnd: '2027-12-31',
  } : {
    address: `Sandbox 示例市产业路 ${n} 号（虚构物业）`, area: 1200 + n * 200, lettableArea: 1000 + n * 150,
    owner: companyName, rightNature: '所有权（模拟）', valuation, valuationDate: '2026-11-01', valuationBasis: 'Sandbox 独立 USDT 估值示例，无汇率换算',
    operatingStatus: '演示租赁经营中', officeType: '甲级办公', occupancyRate: 85, occupancyAsOf: '2026-11-01', businessType: '社区商业', leaseStatus: '已出租', facilityType: '仓储物流',
  };
  return { id, code: id, name: `Sandbox ${label}`, category: '房地产', subtype, value: valuation, location: '中国 · 示例市（虚构）', address: String(details.address),
    status: draft || !home ? 'Draft' : 'Ready', updated: '2026-11-01', version: 1, assetSchemaVersion: 2, moneySchemaVersion: 2,
    details, images: propertyPhotos(id, subtype), files: (home ? ['权属证明','估值依据','租赁合同'] : ['权属证明','估值依据', subtype === '商业商铺' ? '租约' : subtype === '写字楼' ? '出租经营资料' : '运营资料']).map((c,i) => sandboxFile(`${id}-F-${i}`,c,'内部')) };
}

function debt(n: number, draft = false): Asset {
  const id = `SBA-DEBT-${n}`;
  return { id, code: id, name: `Sandbox ${['','流动资金借款','设备更新借款','运营期借款','待完善借款'][n]}`, category: '债权与应收款', subtype: '单笔企业借款债权',
    value: 100_000, status: draft ? 'Draft' : 'Ready', updated: '2026-10-01', version: 1, assetSchemaVersion: 2, location: '中国 · 示例市（虚构）',
    details: { contractNumber: `SANDBOX-LOAN-${n}`, signedDate: '2026-09-01', debtor: `Sandbox 虚构债务企业 ${n}`, creditor: companyName,
      principal: 100_000, outstanding: 100_000, outstandingCheckedAt: '2026-10-01', annualRate: 8, interestStart: n === 2 ? '2026-11-01' : '2026-10-01', maturity: n === 2 ? '2026-12-01' : '2027-10-01', repayment: '到期一次还本',
      performance: draft ? '资料待补充' : '正常履约', guarantee: '无担保，投资者承担信用风险', restriction: '依核心协议约定', valuation: 100_000, valuationDate: '2026-10-01' },
    files: ['借款合同','债权证明','余额证明','估值依据'].map((c,i) => sandboxFile(`${id}-F-${i}`,c,'内部')) };
}

function rights(asset: Asset, type: Instrument['type'], draft = false): Instrument {
  const id = `SBI-${asset.id}`;
  const total = type === '收益参与权' ? 50 : 100_000;
  const cap = type === '股权' ? 100_000 : 1000;
  const core = sandboxFile(`${id}-CORE`, '核心协议');
  const terms: NonNullable<Instrument['terms']> = { responsibleParty: companyName, rightsDescription: 'Sandbox 依核心协议约定的合同权益，不构成真实发行或权属证明', startDate: '2026-10-01' };
  if (type === '收益参与权') Object.assign(terms, { maturityDate: '2027-12-31', revenueSource: '实际收到的住宅租金', distributableBasis: '已核实净租金按合同分配', participationRate: 50, frequency: '每季度', expiryArrangement: '按合同结束收益参与，不承诺返本' });
  if (type === '债权') Object.assign(terms, { startDate: asset.details!.interestStart, maturityDate: asset.details!.maturity, principal: total, annualRate: 8, interestMethod: 'Actual/365 Fixed', frequency: '每月付息', repayment: '到期一次还本金', debtor: asset.details!.debtor });
  if (type === '股权') Object.assign(terms, { shareIssuer: companyName, shareClass: '普通股', shareCount: total, votingRights: '每股一票，按章程外部行使', dividendRights: '依有效股息决议，以 USDT 分配，不保证分红', informationRights: '按章程及适用法律获得信息', liquidationRights: '清偿债务后按有效股份比例分配', preemptiveRights: '按章程约定', lockTerms: '无额外锁定，转让仍须依法及依章程', exitArrangement: '按章程及协议，不保证退出', termArrangement: '无固定期限' });
  const instrument: Instrument = { id, assetId: asset.id, name: `Sandbox ${type} · ${asset.name.replace('Sandbox ','')}`, type, version: 'v1', totalRights: total,
    unit: type === '收益参与权' ? '% 收益参与比例' : type === '股权' ? '股' : 'USDT 本金', tokenCap: cap, used: 0, status: draft ? 'Draft' : 'Ready', updated: '2026-10-01',
    terms, termsSchemaVersion: 2, mappingSchemaVersion: type === '收益参与权' ? 3 : 2, legalUnitsPerToken: total / cap,
    mappingBasisFileId: core.id, mappingBasisFileVersion: 1, mappingConfirmedAt: '2026-10-01T00:00:00Z', spvMode: '不涉及', files: [core] };
  terms.tokenLegalMapping = canonicalTokenMapping(instrument);
  return instrument;
}

/** Rebuilds a fresh independent fixture using the existing guarded business transitions. */
export function acceptanceSandbox(): AppState {
  const eq: Asset = { id: 'SBA-EQ-1', code: 'SBA-EQ-1', name: 'Sandbox 澄光企业普通股', category: '企业股权', subtype: '非上市企业普通股权', status: 'Ready', value: 5_000_000,
    updated: '2026-09-01', version: 1, location: '中国 · 示例市（虚构）', assetSchemaVersion: 2,
    details: { equityMode: '直接持股', investee: companyName, business: '资产运营及企业软件', industry: '软件与资产管理', issuedShares: 1_000_000, shareRegisterDate: '2026-09-01',
      restrictions: '有条件限制', restrictionDetails: '依公司章程及已批准转让文件', valuation: 5_000_000, valuationCurrency: 'USDT', valuationDate: '2026-09-01', valuationBasis: 'Sandbox 企业整体普通股估值依据', operatingSummary: 'Sandbox 虚构企业，仅用于原型验收' },
    files: [sandboxFile('SBA-EQ-REG','股东名册及股本证明','内部'),sandboxFile('SBA-EQ-CHARTER','章程及股份权利依据'),sandboxFile('SBA-EQ-VALUE','估值依据')] };
  const assets = [property(1,'住宅物业','出租住宅'), property(2,'住宅物业','空置住宅',true), property(3,'住宅物业','运营期住宅'),
    property(4,'写字楼','商务办公楼',true),property(5,'商业商铺','社区商铺',true),property(6,'工业园/仓储物流物业','物流仓库',true),
    debt(1),debt(2),debt(3),debt(4,true),eq];
  let state: AppState = { ...structuredClone(emptyState), company: { ...companyDemo, name: companyName, registration: 'SANDBOX-CG-2026', country: '中国 · 示例地区',
      address: 'Sandbox 虚构企业地址', email: 'issuer@example.test', representative: 'Sandbox 虚构法定代表人', contact: 'Sandbox 测试联系人', website: 'https://example.test' },
    kybStatus: '已通过', kybStep: 5, kybApplication: 'SANDBOX-KYB-001', kybFiles: ['Sandbox-企业注册证明.pdf'], plan: 'Standard', planEnd: '2027-12-31',
    sandboxClock: '2026-10-01', assets,
    instruments: assets.filter(a => ['住宅物业','单笔企业借款债权','非上市企业普通股权'].includes(a.subtype) && a.id !== 'SBA-RE-2').map(a => rights(a,a.category === '企业股权' ? '股权' : a.category === '房地产' ? '收益参与权' : '债权',a.status === 'Draft')),
    wallets: [{ id: 'SBW-MPC', name: 'Sandbox 企业 MPC 钱包', type: 'MPC 钱包', address: addr(0x111), network: 'OP Mainnet', status: '已验证', isDefault: true },
      { id: 'SBW-OWN', name: 'Sandbox 自有钱包', type: '自有钱包', address: addr(0x222), network: 'OP Mainnet', status: '已验证', isDefault: false }],
    portal: { name: 'Sandbox 澄光投资者门户', slug: 'sandbox-cg', logo: '澄', saved: true }, scenario: 'V1.1 标准验收 Sandbox · 2026-12-12', messages: [] };
  state.sandboxWalletLedger = { environment: 'Sandbox', asOf: ACCEPTANCE_DATE + 'T08:00:00Z', transactions: state.wallets.map((w,i) => ({
    id: `SBWT-OPEN-${i}`, walletId: w.id, direction: 'in', type: 'external_transfer', amountMinor: (i ? 5000 : 12000) * 1_000_000,
    from: addr(0x888), to: w.address, txHash: hash(9000+i), logIndex: 0, at: '2026-09-01T08:00:00Z', sourceRef: 'Sandbox 独立外部转入模拟事实', status: 'Sandbox 最终确认',
  })) };
  const apply = (result: { state: AppState; error?: string }) => { if (result.error) throw Error(`标准 Sandbox 构建失败：${result.error}`); state = result.state; };
  function addOffering(id: string, assetId: string, count: number, start: string, end: string, transaction?: 'new_issue' | 'existing_share_transfer') {
    const ins = state.instruments.find(i => i.assetId === assetId)!;
    const equityFiles = transaction === 'new_issue' ? ['增发决议及授权','股份认购协议'] : transaction ? ['股份转让协议','出售方持股证明','转让授权'] : [];
    const o: Offering = { id, assetId, instrumentId: ins.id, name: `Sandbox ${id} · ${transaction === 'new_issue' ? '新股增发' : transaction ? '单一股东老股转让' : state.assets.find(a => a.id === assetId)!.name.replace('Sandbox ','')}`,
      round: `第 ${state.offerings.filter(o => o.instrumentId === ins.id).length + 1} 期`, tokens: count, price: ins.type === '股权' ? 10 : 100, minimum: ins.type === '股权' ? 100 : 200,
      start, end, status: '草稿', walletId: 'SBW-MPC', summary: 'Sandbox 虚构项目，展示最新权益、发行和托管流程。无真实资金收付。',
      riskDisclosure: 'Sandbox 示例：经营、信用及流动性风险，可能损失本金；预期值不是承诺。', returnDisclosure: { kind: '未提供' }, disclosureSchemaVersion: 2,
      disclosureFiles: ['发行披露','风险披露',...equityFiles].map((c,i) => sandboxFile(`${id}-F-${i}`,c)), assetVersion: 1, instrumentVersion: ins.version, revision: 1,
      equity: transaction ? { transaction, authorizedShares: count, capitalVersion: equityCapital(state,assetId,state.sandboxClock)!.version,
        recipient: transaction === 'new_issue' ? companyName : 'Sandbox 虚构出售方', collectionBasis: 'Sandbox 历史兼容字段，不作为平台收款配置',
        seller: transaction === 'existing_share_transfer' ? { name: 'Sandbox 虚构出售方', identityRef: `${id}-SELLER`, verifiedShares: 200_000, transferableShares: count, checkedAt: start, sourceRef: `${id}-SELLER-SOURCE` } : undefined } : undefined };
    state = ensureProjects({ ...state, offerings: [...state.offerings,o] });
  }
  function publish(id: string, at: string) {
    apply(confirmAndLaunchSandboxOffering(state,id,1,true,at));
    apply(advanceSandboxIssuance(state,id,at));
    apply(resolveSandboxIssuance(state,id,'success',at));
  }
  let sequence = 0;
  function order(offeringId: string, quantity: number, phase: 'unpaid'|'failed'|'unknown'|'escrow'|'allocated'|'registered'|'delivered', day: string, actual?: number) {
    sequence++;
    const key = `sandbox-investor-${sequence}`;
    apply(createMockInvestor(state,offeringId,`Sandbox 投资者 ${String(sequence).padStart(2,'0')}`,sequence % 3 ? '自然人' : '机构',key));
    const investor = state.investors.find(i => i.requestKey === key)!;
    apply(approveMockInvestorKyc(state,investor.id));
    apply(createMockOrder(state,offeringId,investor.id,quantity,`sandbox-order-${sequence}`,day));
    const o = state.orders.find(o => o.requestKey === `sandbox-order-${sequence}`)!;
    if (phase === 'unpaid') return o.id;
    apply(recordMockPayment(state,o.id,`SBPI-${sequence}`,phase === 'failed' ? 'failed' : phase === 'unknown' ? 'unknown' : 'success',`${day}T01:00:00Z`));
    const payment = state.payments.find(p => p.orderId === o.id)!;
    if (phase === 'failed' || phase === 'unknown') return o.id;
    payment.fundsEvidence = { environment: 'Sandbox',paymentLogIndex: 0,observedBlock: 100_000 + sequence,confirmations: 64,syncStatus: '已同步',paymentIntentId: payment.intentId!, payerAddress: addr(0x1000 + sequence), escrowContract: addr(0xe000 + state.offerings.findIndex(o => o.id === offeringId)), tokenAddress: addr(0x55d7), chainId: 10,
      escrowTxHash: hash(1000 + sequence), escrowFinal: true, escrowAmountMinor: quantity * o.quotedPrice! * 1_000_000, lastSyncedAt: `${day}T01:05:00Z` };
    if (phase === 'escrow') return o.id;
    apply(allocateMockOrder(state,o.id,`${day}T02:00:00Z`,actual));
    if (phase === 'allocated') return o.id;
    apply(registerMockHolder(state,o.id,`${day}T03:00:00Z`));
    if (phase === 'registered') return o.id;
    apply(deliverMockTokens(state,o.id,`${day}T04:00:00Z`));
    const confirmed = state.orders.find(row => row.id === o.id)!;
    const evidence = state.payments.find(p => p.orderId === o.id)!.fundsEvidence!;
    Object.assign(evidence,{ deliveryIntentId: `SBDI-${sequence}`, deliveryTxHash: hash(2000 + sequence), mintTxHash: hash(2000 + sequence), mintLogIndex: 1, transferLogIndex: 2,
      transferTokenAddress: evidence.tokenAddress, transferFrom: evidence.escrowContract, transferTo: state.offerings.find(o => o.id === offeringId)!.confirmationSnapshot!.walletAddress,
      transferAmountMinor: confirmed.confirmed * confirmed.quotedPrice! * 1_000_000, releaseAmountMinor: confirmed.confirmed * confirmed.quotedPrice! * 1_000_000, transferChainId: 10, deliveryFinal: true, deliveryConfirmedAt: `${day}T04:00:00Z`, lastSyncedAt: `${day}T04:05:00Z` });
    state.tokens.find(t => t.orderId === o.id)!.tx = evidence.mintTxHash!;
    state.sandboxWalletLedger!.transactions.push({ id: `SBWT-${o.id}`,walletId: 'SBW-MPC',direction: 'in',type: 'subscription_proceeds_auto_receipt', amountMinor: evidence.transferAmountMinor!,
      from: evidence.transferFrom!,to: evidence.transferTo!,txHash: evidence.deliveryTxHash!,logIndex: 2,at: `${day}T04:00:00Z`,sourceRef: `${o.id} / ${payment.id} / ${evidence.deliveryIntentId}`,status: 'Sandbox 最终确认' });
    return o.id;
  }
  function refund(orderId: string, status: NonNullable<AppState['payments'][number]['refundEvidence']>['status']) {
    const p = state.payments.find(p => p.orderId === orderId)!;
    const e = p.fundsEvidence!;
    const o = state.orders.find(o => o.id === orderId)!;
    const amount = (o.requested - o.confirmed) * o.quotedPrice! * 1_000_000;
    p.refundEvidence = { refundIntentId: `SBRI-${p.id}`, originalPaymentId: p.id, eligibility: 'eligible', exceptionSource: o.confirmed ? '部分配售差额' : '登记前取消（Sandbox 平台授权）',
      authorizationRef: status === 'pending_authorization' ? undefined : `SBAUTH-${p.id}`, status, amountMinor: amount, recipient: e.payerAddress,
      failureReason: status === 'failed' ? 'Sandbox 模拟执行回退；未发生退款，须由平台核查原意图' : undefined,
      txHash: status === 'pending_authorization' ? undefined : hash(3000 + Number(p.id.replace(/\D/g,''))), transferLogIndex: status === 'refunded' ? 0 : undefined,
      chainId: 10, transferTokenAddress: e.tokenAddress, transferFrom: e.escrowContract, transferTo: e.payerAddress, transferAmountMinor: status === 'refunded' ? amount : undefined,
      final: status === 'refunded', lastUpdatedAt: '2026-12-11T08:00:00Z',
      attempts: status === 'pending_authorization' ? [] : [{ number: 1, txHash: hash(3000 + Number(p.id.replace(/\D/g,''))), status, at: '2026-12-11T08:00:00Z' }] };
  }

  // Historical share transfer first; one current active share offering only.
  addOffering('SBO-EQ-OLD','SBA-EQ-1',1000,'2026-10-01','2026-10-31','existing_share_transfer');
  publish('SBO-EQ-OLD','2026-10-01T00:00:00Z');
  order('SBO-EQ-OLD',1000,'delivered','2026-10-02');
  state = refreshSandboxSale(state,'2026-11-01');
  addOffering('SBO-EQ-NEW','SBA-EQ-1',2000,'2026-11-01','2027-02-28','new_issue');
  publish('SBO-EQ-NEW','2026-11-01T00:00:00Z');
  order('SBO-EQ-NEW',200,'delivered','2026-11-02');
  order('SBO-EQ-NEW',100,'registered','2026-11-03');
  addOffering('SBO-EQ-DRAFT','SBA-EQ-1',3000,'2027-03-01','2027-05-31','new_issue');
  addOffering('SBO-EQ-TRANSFER-DRAFT','SBA-EQ-1',1000,'2027-06-01','2027-08-31','existing_share_transfer');

  state = refreshSandboxSale(state,'2026-11-01');
  for (const [id,assetId,count] of [['SBO-RE-A','SBA-RE-1',300],['SBO-RE-B','SBA-RE-1',200],['SBO-RE-RENT','SBA-RE-3',500],['SBO-DEBT-A','SBA-DEBT-1',400],['SBO-DEBT-B','SBA-DEBT-2',200],['SBO-DEBT-C','SBA-DEBT-3',300]] as const) {
    addOffering(id,assetId,count,'2026-11-01',id === 'SBO-RE-RENT' || id === 'SBO-DEBT-C' || id === 'SBO-DEBT-B' ? '2026-11-30' : '2027-02-28');
    publish(id,'2026-11-01T00:00:00Z');
  }
  order('SBO-RE-A',50,'delivered','2026-11-04');
  order('SBO-RE-A',20,'unpaid','2026-11-05');
  order('SBO-RE-A',30,'escrow','2026-11-06');
  order('SBO-RE-A',20,'allocated','2026-11-07',10);
  order('SBO-RE-A',20,'registered','2026-11-08');
  order('SBO-RE-A',10,'failed','2026-11-09');
  order('SBO-RE-A',10,'unknown','2026-11-10');
  const partial = order('SBO-RE-B',40,'delivered','2026-11-11',20); refund(partial,'refunded');
  for (const status of ['pending_authorization','submitted','failed','unknown'] as const) refund(order('SBO-RE-B',10,'escrow','2026-11-12'),status);
  order('SBO-RE-RENT',100,'delivered','2026-11-03');
  order('SBO-RE-RENT',100,'delivered','2026-11-04');
  order('SBO-DEBT-A',20,'delivered','2026-11-05');
  order('SBO-DEBT-A',10,'escrow','2026-11-06');
  order('SBO-DEBT-C',300,'delivered','2026-11-07');
  order('SBO-DEBT-B',200,'delivered','2026-11-08');
  addOffering('SBO-DEBT-DRAFT','SBA-DEBT-4',100,'2027-01-01','2027-03-01');
  addOffering('SBO-RE-NEXT','SBA-RE-1',100,'2027-04-01','2027-06-30');
  state = refreshSandboxSale(state,ACCEPTANCE_DATE);

  // Rent sources, frozen history, reviewed distribution and individual payments.
  apply(createHolderSnapshot(state,'SBO-RE-RENT','2026-11-30','2026-12-01T00:00:00Z'));
  // Immutable PR52/53 historical facts: preserve the original 600 / 300 / 300.
  // This import is not a new rent-calculation path; all new reports use property-net-v1.
  const report = {id:'RPT-3001',offeringId:'SBO-RE-RENT',period:'2026-11',recordDate:'2026-11-30',sourceAmount:800,sourceCurrency:'USDT',exchangeRate:1,deductionsU:200,netU:600,proofFile:sandboxFile('SBR-RENT','收益依据'),status:'已确认' as const,environment:'Sandbox' as const,createdAt:'2026-12-01T01:00:00Z',confirmedAt:'2026-12-01T02:00:00Z'};
  state.rentReports.push(report);
  const snapshot=state.holderSnapshots.find(s=>s.offeringId===report.offeringId&&s.recordDate===report.recordDate)!;
  const rentBatch={id:'DST-1001',offeringId:report.offeringId,period:report.period,recordDate:report.recordDate,gross:600,status:'已确认',recipients:snapshot.lines.length,eventType:'租金收益' as const,instrumentId:state.offerings.find(o=>o.id===report.offeringId)!.instrumentId,reportId:report.id,holderSnapshotId:snapshot.id,calculationStatus:'已计算' as const,paymentStatus:'未发起' as const,paymentMethod:'push' as const,sourceAmount:800,sourceCurrency:'USDT',exchangeRate:1,proofFile:structuredClone(report.proofFile),items:snapshot.lines.map(l=>({holderId:l.holderId,investorId:l.investorId,basis:l.rights,amount:300,status:'待支付'}))};
  state.distributions.push(rentBatch);
  for (const line of rentBatch.items) apply(payMockDistributionLine(state,rentBatch.id,line.holderId,`SB-DPAY-${line.holderId}`,'success','2026-12-02T02:00:00Z'));
  // Monthly debt interest remains independent from principal obligations.
  apply(createDebtSchedule(state,'SBO-DEBT-C','2026-12-01T00:00:00Z'));
  const interest = state.debtInterestEvents.find(e => e.offeringId === 'SBO-DEBT-C' && e.recordDate >= '2026-11-07' && e.recordDate <= ACCEPTANCE_DATE);
  if (interest) {
    apply(createHolderSnapshot(state,'SBO-DEBT-C',interest.recordDate,'2026-12-01T01:00:00Z'));
    apply(createDebtInterestBatch(state,interest.id,'claim'));
    const batch = state.distributions.at(-1)!;
    apply(confirmDebtBatch(state,batch.id));
    apply(fundClaimBatch(state,batch.id,'2026-12-01T04:00:00Z'));
  }
  const capital = equityCapital(state,eq.id,'2026-11-30')!;
  apply(createEquityDividend(state,{ assetId: eq.id,eventKey: 'SB-DIV-2026-11',title: 'Sandbox 特别股息决议',period: '2026-11',resolutionDate: '2026-11-29',
    recordDate: '2026-11-30',paymentDate: '2026-12-05',eligibleShares: capital.issued,approvedAmountU: '100030',resolutionFile: sandboxFile('SB-DIV-RES','分红决议'),at: '2026-12-01T08:00:00Z' }));
  const dividend = state.distributions.at(-1)!;
  apply(confirmEquityDividend(state,dividend.id));
  apply(fundClaimBatch(state,dividend.id,'2026-12-02T08:00:00Z'));
  const dividendLine = state.distributions.at(-1)!.items![0];
  apply(recordClaimRequest(state,dividend.id,dividendLine.holderId,'SB-CLAIM-1','2026-12-06T08:00:00Z'));
  apply(recordClaimOutcome(state,dividend.id,dividendLine.holderId,'SB-CLAIM-1','paid','2026-12-06T08:01:00Z'));
  // Matured short-term debt: build and pay every obligation before registry/token disposal.
  apply(createDebtSchedule(state,'SBO-DEBT-B','2026-12-01T08:00:00Z'));
  for (const event of state.debtInterestEvents.filter(e => e.offeringId === 'SBO-DEBT-B')) {
    apply(createHolderSnapshot(state,'SBO-DEBT-B',event.recordDate,'2026-12-01T09:00:00Z'));
    apply(createDebtInterestBatch(state,event.id));
    const batch = state.distributions.at(-1)!;
    apply(confirmDebtBatch(state,batch.id));
    for (const line of batch.items || []) apply(payMockDistributionLine(state,batch.id,line.holderId,`SB-PAID-${batch.id}-${line.holderId}`,'success','2026-12-02T08:00:00Z'));
  }
  apply(createHolderSnapshot(state,'SBO-DEBT-B','2026-12-01','2026-12-01T09:00:00Z'));
  apply(createDebtPrincipalBatch(state,'SBO-DEBT-B'));
  const principal = state.distributions.at(-1)!;
  apply(confirmDebtBatch(state,principal.id));
  for (const line of principal.items || []) apply(payMockDistributionLine(state,principal.id,line.holderId,`SB-PRINCIPAL-${line.holderId}`,'success','2026-12-02T09:00:00Z'));
  state = { ...state, sandboxClock: '2026-12-03' };
  apply(settleDebtRegistry(state,'SBO-DEBT-B'));
  apply(disposeDebtTokens(state,'SBO-DEBT-B','2026-12-03'));
  apply(completeDebt(state,'SBO-DEBT-B','2026-12-03'));
  // Imported Sandbox external transfer fact, retaining the source registration and frozen history.
  const seller = state.holders.find(h => h.offeringId === 'SBO-RE-RENT')!;
  apply(createMockInvestor(state,'SBO-RE-RENT','Sandbox 外部转入持有人','自然人','sandbox-transfer-buyer'));
  const buyer = state.investors.find(i => i.requestKey === 'sandbox-transfer-buyer')!;
  apply(approveMockInvestorKyc(state,buyer.id));
  state.holders.push({ ...seller,id:'SBH-TRANSFER-1',investorId:buyer.id,orderId:'SB-EXTERNAL-TRANSFER-1',allocationId:undefined,
    rights:1,tokens:20,effectiveAt:'2026-12-10T08:00:00Z',registrationEventId:'SBT-TRANSFER-1',source:'Sandbox 外部转让登记凭证',lock:'无限制' });
  seller.rights -= 1; seller.tokens -= 20;
  state.tokens.push({ id:'SBT-TRANSFER-1',offeringId:'SBO-RE-RENT',orderId:seller.orderId,sourceHolderId:seller.id,targetHolderId:'SBH-TRANSFER-1',sequence:1,
    operation:'Transfer / 转让',amount:20,status:'模拟确认',time:'2026-12-10T08:00:00Z',tx:'SANDBOX-EXTERNAL-TRANSFER-1' });
  state = { ...state, sandboxClock: ACCEPTANCE_DATE };
  state.sandboxEscrowBalances = { asOf: ACCEPTANCE_DATE + 'T08:00:00Z', lines: state.payments.filter(p => p.fundsEvidence?.escrowFinal).map(p => ({
    paymentId: p.id,amountMinor: p.fundsEvidence!.escrowAmountMinor - (p.fundsEvidence!.deliveryFinal ? p.fundsEvidence!.transferAmountMinor || 0 : 0) - (p.refundEvidence?.final ? p.refundEvidence.amountMinor : 0),
    sourceRef: `Sandbox 托管合约状态快照 / ${p.fundsEvidence!.paymentIntentId} / ${p.refundEvidence?.refundIntentId || '无退款意图'}`,
  })) };
  return state;
}
