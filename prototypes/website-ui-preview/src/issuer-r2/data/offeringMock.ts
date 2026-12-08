import { useSyncExternalStore } from 'react';
import { appendDocument, getAsset, storeDocument } from './assets';
import { getInstrument, instrumentReadyForNextStep } from './instruments';
import { eligibleWallets, getOffering, offeringIssues, saveOffering } from './offerings';

export type MockOfferingStage = 'waiting' | 'active' | 'paused' | 'ended' | 'closed';
export type MockOfferingScenario = 'none' | MockOfferingStage | 'payment-failed' | 'payment-confirming' | 'delivery-failed' | 'refund-pending' | 'capacity-change';
export type MockOrderKind = 'authorization-denied' | 'insufficient-balance' | 'transaction-failed' | 'delivery-failed';
export type MockOrderStatus = 'payment-failed' | 'payment-retry-pending' | 'delivery-failed' | 'delivery-retry-pending' | 'simulated-recovered';
export type MockOrder = { id: string; offeringId: string; kind: MockOrderKind; status: MockOrderStatus; payment: 'failed' | 'retry-pending' | 'confirmed-in-simulation'; delivery: 'not-started' | 'failed' | 'retry-pending' | 'completed-in-simulation'; settlement: 'not-started' | 'blocked'; reason: string; events: { id: string; at: string; action: string; detail: string }[] };
export type MockOffering = { scenario: MockOfferingScenario; stage: MockOfferingStage | null; order: string; payment: string; delivery: string; refund: string; capacity: string; updatedAt: string; orders?: MockOrder[] };
const key = 'wdex-issuer-r2-offering-mock-v1';
const load = (): Record<string, Record<string, MockOffering>> => { try { return JSON.parse(sessionStorage.getItem(key) || '{}') as Record<string, Record<string, MockOffering>>; } catch { return {}; } };
let records = load();
const listeners = new Set<() => void>();
const emit = () => { sessionStorage.setItem(key, JSON.stringify(records)); listeners.forEach(listener => listener()); };
export const getOfferingMock = (tenant: string, offeringId: string) => records[tenant]?.[offeringId] || null;
export const useOfferingMock = (tenant: string, offeringId: string) => useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => getOfferingMock(tenant, offeringId));
export const mockStageLabel: Record<MockOfferingStage, string> = { waiting: '等待开始', active: '认购中', paused: '已暂停', ended: '认购结束', closed: '已关闭' };
export function setOfferingMock(tenant: string, offeringId: string, scenario: MockOfferingScenario): string | null {
  const offering = getOffering(tenant, offeringId);
  if (!tenant || !offering) return '请先选择当前企业的发行方案。';
  if (scenario === 'none') { const current = records[tenant]?.[offeringId]; if (current) { records = { ...records, [tenant]: { ...records[tenant], [offeringId]: { ...current, scenario: 'none', stage: null, order: '无', payment: '无', delivery: '无', refund: '无', updatedAt: new Date().toISOString() } } }; emit(); } return null; }
  if (offeringIssues(offering).length) return '请先完成发行方案的业务资料检查，再设置认购状态场景。';
  const stage: MockOfferingStage = ['waiting', 'active', 'paused', 'ended', 'closed'].includes(scenario) ? scenario as MockOfferingStage : scenario === 'capacity-change' ? 'ended' : 'active';
  const now = Date.now(); const start = Date.parse(offering.startAt); const end = Date.parse(offering.endAt);
  if (stage === 'waiting' && start <= now) return '等待开始场景需要未来的认购开始时间。';
  if ((stage === 'active' || stage === 'paused') && !(start <= now && now < end)) return '认购中或暂停场景需要当前时间处于认购期间。';
  if ((stage === 'ended' || stage === 'closed') && end > now) return '结束或关闭场景需要认购截止时间已到。';
  const sample: MockOffering = { scenario, stage, order: '无', payment: '无', delivery: '无', refund: '无', capacity: '未写入正式额度', updatedAt: new Date().toISOString() };
  if (scenario === 'payment-failed') { sample.order = '待处理'; sample.payment = '失败'; }
  if (scenario === 'payment-confirming') { sample.order = '待确认'; sample.payment = '确认中'; }
  if (scenario === 'delivery-failed') { sample.order = '异常'; sample.payment = '已确认'; sample.delivery = '失败，待受控处理'; }
  if (scenario === 'refund-pending') { sample.order = '退款处理'; sample.payment = '已确认'; sample.delivery = '未交付'; sample.refund = '待确认'; }
  if (scenario === 'capacity-change') sample.capacity = '容量发生变化，发行前须重新核对';
  records = { ...records, [tenant]: { ...(records[tenant] || {}), [offeringId]: { ...sample, orders: records[tenant]?.[offeringId]?.orders || [] } } }; emit(); return null;
}
export function resetOfferingMocks(tenant: string) { const next = { ...records }; delete next[tenant]; records = next; emit(); }

const reasons: Record<MockOrderKind, string> = {
  'authorization-denied': '模拟支付授权被拒绝',
  'insufficient-balance': '模拟余额不足',
  'transaction-failed': '模拟交易失败',
  'delivery-failed': '模拟付款已确认，但 Token 交付失败',
};
const event = (action: string, detail: string) => ({ id: crypto.randomUUID(), at: new Date().toISOString(), action, detail });
export function createMockException(tenant: string, offeringId: string, kind: MockOrderKind): string | null {
  const offering = getOffering(tenant, offeringId);
  if (!tenant || !offering || offeringIssues(offering).length) return '请先选择当前企业资料完整的发行方案。';
  const current = records[tenant]?.[offeringId];
  if (current?.orders?.some(order => order.kind === kind && order.status !== 'simulated-recovered')) return '该异常已有未完成的模拟订单，请先处理，避免重复创建。';
  const deliveryFailure = kind === 'delivery-failed';
  const first = event('创建模拟异常订单', reasons[kind]);
  const order: MockOrder = { id: crypto.randomUUID(), offeringId, kind,
    status: deliveryFailure ? 'delivery-failed' : 'payment-failed',
    payment: deliveryFailure ? 'confirmed-in-simulation' : 'failed',
    delivery: deliveryFailure ? 'failed' : 'not-started',
    settlement: deliveryFailure ? 'blocked' : 'not-started',
    reason: reasons[kind], events: [first] };
  const next: MockOffering = current || { scenario: 'none', stage: null, order: '无', payment: '无', delivery: '无', refund: '无', capacity: '未写入正式账本', updatedAt: first.at };
  records = { ...records, [tenant]: { ...(records[tenant] || {}), [offeringId]: { ...next, orders: [...(next.orders || []), order], updatedAt: first.at } } };
  emit(); return null;
}
export function advanceMockException(tenant: string, offeringId: string, orderId: string, action: 'retry' | 'recover'): string | null {
  const current = records[tenant]?.[offeringId];
  const order = current?.orders?.find(item => item.id === orderId);
  if (!current || !order) return '模拟订单不存在。';
  const retry = action === 'retry';
  if (retry && !['payment-failed', 'delivery-failed'].includes(order.status)) return '当前模拟订单不能重复重试。';
  if (!retry && !['payment-retry-pending', 'delivery-retry-pending'].includes(order.status)) return '请先发起模拟重试，再记录恢复结果。';
  const paymentCase = order.kind !== 'delivery-failed';
  const nextEvent = event(retry ? '发起模拟重试' : '记录模拟恢复', retry ? '等待测试结果；未调用真实支付或 Mint。' : '仅测试控制台的恢复结果；未产生真实付款、Token 或企业结算。');
  const next: MockOrder = { ...order,
    status: retry ? (paymentCase ? 'payment-retry-pending' : 'delivery-retry-pending') : 'simulated-recovered',
    payment: paymentCase ? (retry ? 'retry-pending' : 'confirmed-in-simulation') : order.payment,
    delivery: paymentCase ? order.delivery : (retry ? 'retry-pending' : 'completed-in-simulation'),
    events: [...order.events, nextEvent] };
  records = { ...records, [tenant]: { ...records[tenant], [offeringId]: { ...current, orders: current.orders?.map(item => item.id === orderId ? next : item), updatedAt: nextEvent.at } } };
  emit(); return null;
}

// Runs only from the local test console. The files are real previewable browser files;
// their scan result is explicitly simulated and never constitutes a production check.
export async function fillOfferingScenario(tenant: string, offeringId: string, plan: string): Promise<string | null> {
  const item = getOffering(tenant, offeringId); const asset = item && getAsset(tenant, item.assetId); const instrument = item && getInstrument(tenant, item.assetId);
  if (!item || !asset || !instrument || !instrumentReadyForNextStep(instrument)) return '请先完成当前资产及权益结构的资料检查。';
  const wallet = eligibleWallets(tenant)[0]; if (!wallet) return '请先准备已验证的企业钱包。';
  const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 420;
  const context = canvas.getContext('2d'); if (!context) return '无法生成测试文件，请手动上传。';
  context.fillStyle = '#fff'; context.fillRect(0, 0, 800, 420); context.fillStyle = '#172d43'; context.font = 'bold 30px sans-serif'; context.fillText('内部验收文件', 50, 90); context.font = '22px sans-serif'; context.fillText('仅用于界面检查，不具有法律效力。', 50, 160);
  const bytes = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), char => char.charCodeAt(0));
  let documents = item.documents;
  try {
    for (const [category, label] of [['agreement', '认购协议'], ['risk', '风险披露']] as const) {
      const version = await storeDocument(new File([bytes], label + '.png', { type: 'image/png' }), tenant);
      documents = appendDocument(documents, category, label, { ...version, scan: 'passed' });
    }
  } catch { return '测试文件生成失败，发行方案原有资料未更改。'; }
  const localDate = (days: number) => { const value = new Date(Date.now() + days * 86400000); return new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const count = /^\d+$/.test(instrument.tokenCount) ? BigInt(instrument.tokenCount) : 0n;
  if (count <= 0n) return '权益结构 Token 份数无效。';
  const result = saveOffering(tenant, { ...item, investorSummary: asset.fields.description || '资产与权益信息以已披露资料为准。', tokenCount: (count < 300n ? count : 300n).toString(), priceU: '120', minimumU: '120', startAt: localDate(1), endAt: localDate(31), investorTypes: ['institution'], regions: '待适用法域核定', kycRequirement: '投资者须完成适用身份及资格核验', lockMode: 'none', lockDays: '', beneficiaryWalletId: wallet.id, documents }, 'approved', plan);
  return result.error || null;
}
