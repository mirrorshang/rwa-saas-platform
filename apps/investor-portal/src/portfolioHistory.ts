import { activeAccount, type AccountRecord } from './account.ts';
import { basePath, parseChannel, type Channel, type Offering } from './domain.ts';
import { issuerPublicScope } from './issuerPublicScope.ts';
import type { DistributionState, MockDistribution, MockPrincipalBasis } from './postInvestment.ts';
import type { MockOrder } from './subscription.ts';
import { demoHostEnabled } from './testHost.ts';
import type { MockTicket, TicketCategory, TicketStatus } from './tickets.ts';
import { sandboxAddress } from './wallet.ts';

type Outcome = 'delivered' | 'registered' | 'allocated' | 'escrow' | 'failed' | 'unknown' | 'expired' | 'refunding' | 'refunded';
type Issue = [
  code: string, title: string, right: '收益参与权' | '债权' | '股权', date: string,
  priceCents: number, units: number, outcome: Outcome
];

const issues: Issue[] = [
  ['R01', '云栖公寓 · 一期租金收益权', '收益参与权', '2026-05-12', 11000, 24, 'delivered'],
  ['D01', '东港物流 · 仓储设备更新借款', '债权', '2026-05-22', 10000, 50, 'delivered'],
  ['E01', '澄光资产 · 普通股春季增发', '股权', '2026-05-28', 1250, 160, 'delivered'],
  ['R02', '滨江里 · 长租住宅二期', '收益参与权', '2026-07-09', 12500, 16, 'delivered'],
  ['D02', '嘉禾供应链 · 流动资金借款', '债权', '2026-08-20', 10000, 36, 'delivered'],
  ['R03', '麓湖花园 · 三期住宅租金', '收益参与权', '2026-09-15', 8500, 30, 'delivered'],
  ['E02', '澄光资产 · 普通股协议转让', '股权', '2026-09-23', 1320, 100, 'delivered'],
  ['D03', '森远制造 · 生产线技改借款', '债权', '2026-10-12', 10000, 80, 'delivered'],
  ['R04', '栖霞里 · 人才公寓租金分配', '收益参与权', '2026-10-22', 9600, 15, 'delivered'],
  ['R05', '南湾公馆 · 租赁收益一期', '收益参与权', '2026-11-08', 14000, 10, 'refunded'],
  ['D04', '汇达冷链 · 车辆购置借款', '债权', '2026-11-19', 10000, 12, 'expired'],
  ['E03', '澄光资产 · 普通股冬季增发', '股权', '2026-12-03', 1450, 200, 'registered'],
  ['D05', '星河商贸 · 短期周转借款', '债权', '2026-12-06', 10000, 25, 'refunding'],
  ['R06', '映月庭 · 住宅租金收益权', '收益参与权', '2026-12-08', 12000, 8, 'failed'],
  ['R07', '锦庭公寓 · 租赁收益二期', '收益参与权', '2026-12-10', 15000, 12, 'allocated'],
  ['D06', '启辰能源 · 设备采购借款', '债权', '2026-12-12', 10000, 60, 'escrow'],
  ['R08', '松庭里 · 社区住宅租金', '收益参与权', '2026-12-14', 10800, 18, 'unknown'],
];

function historicalOffering([code, title, right, , priceCents]: Issue, channel: Channel): Offering {
  const issuerSlug = channel.kind === 'v' ? channel.issuerSlug : right === '股权' ? 'sandbox-cg' : right === '债权' ? 'cedar' : 'harbor';
  const issuerName = issuerSlug === 'harbor' ? '海岚资产管理有限公司' : issuerSlug === 'cedar' ? '杉衡资本管理有限公司' : '澄光资产科技有限公司';
  const transfer = code === 'E02';
  const mapping = { 收益参与权: '每份对应项目可分配净租金的 0.05%', 债权: '每份对应 100 USDT 名义本金', 股权: '每份对应 10 股普通股' };
  return {
    id: 'archive-' + code, issuerId: issuerSlug, issuerSlug, issuerName, title, right, priceCents,
    category: { 收益参与权: '住宅物业', 债权: '企业借款债权', 股权: '非上市普通股权' }[right],
    status: '已结束', listing: 'pending', minimumCents: null, maxUnits: 0,
    place: '', image: '', yieldLine: '', summary: '', features: [],
    terms: [['每 Token 权益映射', mapping[right]]],
    documents: [right + '协议', '发行披露', '风险披露'].map(name => ({ name, version: 'v1.0' })),
    equity: right === '股权' ? {
      transaction: transfer ? 'existing_share_transfer' : 'new_issue', sharesPerUnit: 10,
      plannedShares: 10000, capitalBeforeShares: code === 'E01' ? 990000 : 1000000,
      capitalAfterFullShares: code === 'E03' ? 1010000 : 1000000,
      proceedsTo: transfer ? '出售股东' : '发行企业', collectionWalletAddress: '',
    } : undefined,
  };
}

function historyOrder(issue: Issue, offering: Offering, account: AccountRecord, channelPath: string): MockOrder {
  const [code, , right, date, priceCents, units, outcome] = issue;
  const wallet = account.mpcAddress || sandboxAddress(account.id, 'mpc');
  const id = 'INV-' + sandboxAddress(account.id, 'mpc').slice(10) + '-' + code;
  const createdAt = date + 'T02:15:00Z';
  const registered = outcome === 'registered' || outcome === 'delivered';
  const allocated = registered || outcome === 'allocated';
  const payment = outcome === 'expired' ? 'not-started' : outcome === 'failed' || outcome === 'unknown' ? outcome : 'matched';
  const refund = outcome === 'refunding' ? 'processing' : outcome === 'refunded' ? 'confirmed' : 'none';
  return {
    id, requestId: id, accountId: account.id, channelPath, issuerId: offering.issuerId, offeringId: offering.id,
    equity: right === '股权' ? true : undefined, units, priceCents, amountCents: units * priceCents,
    documents: offering.documents, createdAt, mockConfirmedAt: createdAt, legalSignatureValid: false,
    expiresAt: date + 'T02:45:00Z', updatedAt: date + 'T04:00:00Z',
    payment, paymentWallet: payment === 'not-started' ? undefined : wallet, tokenReceiver: wallet,
    paymentReference: payment === 'not-started' ? undefined : 'PAY-' + id,
    paymentFailureReason: outcome === 'failed' ? '余额不足' : undefined,
    allocation: allocated ? 'confirmed' : 'pending', allocatedUnits: allocated ? units : undefined,
    allocatedAt: allocated ? date + 'T03:00:00Z' : undefined,
    registration: registered ? 'confirmed' : 'pending', registeredAt: registered ? date + 'T03:35:00Z' : undefined,
    delivery: outcome === 'delivered' ? 'confirmed' : 'pending',
    deliveredAt: outcome === 'delivered' ? date + 'T04:00:00Z' : undefined,
    deliveryReference: outcome === 'delivered' ? 'DEL-' + id : undefined,
    refund, refundReference: refund === 'confirmed' ? 'REF-' + id : undefined,
    refundDueCents: refund === 'none' ? 0 : units * priceCents,
  };
}

type TicketExample = [TicketCategory, TicketStatus, string, string | null, string, string?];
const inquiries: TicketExample[] = [
  ['订单付款', 'pending', '2026-12-15', 'R08', '钱包显示已提交，订单仍在核对中。请帮我确认这笔付款的状态。'],
  ['订单付款', 'processing', '2026-12-14', 'D05', '退款进度已经几天没变化了，款项会退回原钱包吗？', '已提交付款核对申请，退款进度可在关联订单中查看。'],
  ['收益持仓', 'awaiting-user', '2026-12-13', 'R04', '十一月租金领取失败，应该如何处理？', '请补充提交领取申请的大致时间，以及页面显示的错误提示。'],
  ['钱包', 'resolved', '2026-12-11', null, '切换默认钱包后，之前交付的份额会自动转过来吗？', '原持仓的接收地址保持不变。您可以在持仓详情查看交付记录。'],
  ['订单付款', 'resolved', '2026-12-09', 'R06', '余额不足导致付款失败，是否还需要等待退款？', '该订单未匹配到付款，您可以核对钱包记录后重新认购。'],
  ['收益持仓', 'processing', '2026-12-08', 'E03', '已登记的股份还没出现在钱包里，请帮忙查一下。', '股东登记已完成，正在核对凭证交付进度。'],
  ['披露', 'awaiting-user', '2026-12-07', 'R01', '想了解租金分配扣除了哪些费用，可以提供明细吗？', '请告知需要核对的租金月份，我们将按期间查询明细。'],
  ['收益持仓', 'resolved', '2026-12-05', 'D01', '收到的本金为什么没有计入累计收益？', '本金偿还单独列示，已支付收益只包含利息、股息和收益分配。'],
  ['KYC', 'resolved', '2026-11-29', null, '在哪里可以查看上次提交的认证资料？', '请在“我的账户”中打开“身份认证”，查看已提交资料及审核状态。'],
  ['其他', 'pending', '2026-11-23', null, '如何查询之前收到的项目通知？'],
];

function buildHistory(account: AccountRecord, channel: Channel) {
  const channelPath = basePath(channel);
  const offerings = issues.map(issue => historicalOffering(issue, channel));
  const orders = issues.map((issue, index) => historyOrder(issue, offerings[index], account, channelPath));
  const byCode = new Map(issues.map(([code], index) => [code, orders[index]]));
  const principal = new Map<string, MockPrincipalBasis>();
  const distributions: MockDistribution[] = [];
  const positions: [string, number, number[], DistributionState][] = [
    ['R01', 6, [1860, 1920, 1780, 1960, 1840, 1950], 'claimable'],
    ['D01', 6, [3288, 3397, 3397, 3288, 3397, 3288], 'paid'],
    ['E01', 9, [6400], 'paid'],
    ['R02', 8, [1520, 1490, 1500, 1460], 'processing'],
    ['D02', 9, [2367, 2446, 2367], 'claimable'],
    ['R03', 10, [1720, 1840], 'confirmed'],
    ['E02', 11, [3200], 'paid'],
    ['D03', 11, [5260], 'funded'],
    ['R04', 11, [1080], 'failed'],
  ];
  for (const [code, firstMonth, amounts, lastState] of positions) {
    const order = byCode.get(code)!;
    const kind = code[0] === 'D' ? 'interest' : code[0] === 'E' ? 'dividend' : 'participation';
    const owner = { accountId: account.id, channelPath, orderId: order.id, offeringId: order.offeringId, issuerId: order.issuerId };
    amounts.forEach((grossCents, index) => {
      const month = firstMonth + index;
      const period = '2026-' + String(month).padStart(2, '0');
      const recordDate = new Date(Date.UTC(2026, month, 0)).toISOString().slice(0, 10);
      const dueDate = new Date(Date.UTC(2026, month, 5)).toISOString().slice(0, 10);
      const state = index === amounts.length - 1 ? lastState : 'paid';
      const updatedAt = dueDate + 'T06:30:00Z';
      const id = order.id + '-' + period;
      distributions.push({
        ...owner, id, kind, period, recordDate, dueDate, grossCents, deductionsCents: 0,
        state, method: state === 'paid' ? 'push' : 'claim',
        legalBasis: { interest: '借款合同及月度付息计划', participation: '月度净租金结算表及持有人名册', dividend: '股息分配决议及股东名册' }[kind],
        createdAt: recordDate + 'T12:00:00Z', updatedAt,
        actualAt: state === 'paid' ? updatedAt : undefined,
        transactionReference: state === 'paid' ? 'PAY-' + id : undefined,
        requestId: state === 'processing' || state === 'failed' ? 'REQ-' + id : undefined,
        failedAt: state === 'failed' ? updatedAt : undefined,
        failureReason: state === 'failed' ? '收款地址核对失败' : undefined,
      });
    });
    if (kind !== 'interest') continue;
    const repaid = code === 'D01';
    const principalCents = order.units * 10000;
    const asOf = '2026-12-02T08:30:00Z';
    principal.set(order.id, {
      ...owner, id: order.id, mock: true, originalDebtSource: '债权登记簿 · 每份名义本金 100 USDT',
      testPrincipalCents: principalCents, repaidCents: repaid ? principalCents : 0,
      remainingCents: repaid ? 0 : principalCents, lastRepaymentCents: repaid ? principalCents : 0, asOf,
    });
    distributions.push({
      ...owner, id: order.id + '-P', kind: 'principal', principalBasisId: order.id,
      period: '到期还本', dueDate: repaid ? '2026-12-02' : code === 'D02' ? '2027-03-01' : '2027-05-01',
      grossCents: principalCents, deductionsCents: 0, legalBasis: '债权登记簿及到期偿还计划',
      state: repaid ? 'paid' : 'planned', method: 'push', createdAt: order.registeredAt!, updatedAt: asOf,
      actualAt: repaid ? asOf : undefined, transactionReference: repaid ? 'PAY-P-' + order.id : undefined,
    });
  }

  const tickets = inquiries.map(([category, status, date, code, description, answer]): MockTicket => {
    const order = code ? byCode.get(code) : undefined;
    const createdAt = date + 'T02:05:00Z';
    const updatedAt = answer ? date + 'T06:20:00Z' : createdAt;
    return {
      id: 'CS-' + orders[0].id + '-' + date, accountId: account.id, channelPath, email: account.email,
      category, status, orderId: order?.id, offeringId: order?.offeringId, description, createdAt, updatedAt,
      replies: answer ? [{ author: 'support-mock', message: answer, at: updatedAt }] : [],
    };
  });
  return { offerings, orders, principal, distributions, tickets };
}

// Private history stays out of Issuer storage, public listings and sale capacity.
function localHistory() {
  if (typeof window === 'undefined' || !demoHostEnabled() || !['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
  const channel = parseChannel(window.location.pathname);
  if (!channel) return;
  const scope = issuerPublicScope(window.location.search);
  if (channel.kind === 'v' && (channel.issuerSlug !== 'sandbox-cg' || scope?.key !== 'closureDemo' || scope.mode !== 'normal')) return;
  const account = activeAccount(channel);
  if (account) return buildHistory(account, channel);
}

export const historyPortfolio = localHistory();

// Replies and claim requests saved by the investor take precedence on reload.
export function includeHistory<T extends { id: string }>(saved: T[], history?: T[]): T[] {
  if (!history) return saved;
  const ids = new Set(saved.map(item => item.id));
  return [...saved, ...history.filter(item => !ids.has(item.id))];
}
