import { useSyncExternalStore } from 'react';

const key = 'wdex-issuer-r2-business-v1';
export type MpcStatus = 'opening' | 'ready' | 'failed';
export type OwnWalletStatus = 'pending' | 'verified' | 'failed' | 'unbound';
export type OwnWallet = { id: string; name: string; address: string; status: OwnWalletStatus; boundAt: string; verifiedAt: string | null; inUse: boolean };
export type PlanStatus = 'free' | 'pending' | 'standard' | 'grace' | 'downgraded';
export type Period = 'month' | 'year';
export type PaymentMethod = 'usdt' | 'fiat';
export type OrderStatus = 'pending' | 'confirming' | 'success' | 'failed' | 'canceled' | 'unknown';
export type Order = { id: string; period: Period; method: PaymentMethod; status: OrderStatus; createdAt: string; confirmedAt: string | null; amount: string | null; currency: string | null; network: string | null; quoteExpiresAt: string | null };
export type Subscription = { status: PlanStatus; period: Period | null; startAt: string | null; endAt: string | null; graceEndsAt: string | null; autoRenew: boolean; autoRenewEligible: boolean; cancelAtPeriodEnd: boolean; everStandard: boolean };
export type Business = { mpcStatus: MpcStatus; mpcAddress: string | null; mpcProviderId: string | null; defaultWalletId: string | null; ownWallets: OwnWallet[]; subscription: Subscription; orders: Order[] };
const emptySubscription = (): Subscription => ({ status: 'free', period: null, startAt: null, endAt: null, graceEndsAt: null, autoRenew: false, autoRenewEligible: false, cancelAtPeriodEnd: false, everStandard: false });
const emptyBusiness = (): Business => ({ mpcStatus: 'opening', mpcAddress: null, mpcProviderId: null, defaultWalletId: null, ownWallets: [], subscription: emptySubscription(), orders: [] });
const fallback = emptyBusiness();
function load(): Record<string, Business> {
  try { return JSON.parse(sessionStorage.getItem(key) || '{}') as Record<string, Business>; }
  catch { return {}; }
}
let records = load();
const listeners = new Set<() => void>();
const notify = () => { sessionStorage.setItem(key, JSON.stringify(records)); listeners.forEach(listener => listener()); };
const emit = (email: string, next: Business) => { records = { ...records, [email]: next }; notify(); };
export const readBusiness = (email: string) => records[email] || fallback;
export const useBusiness = (email: string) => useSyncExternalStore(listener => { listeners.add(listener); return () => { listeners.delete(listener); }; }, () => readBusiness(email));
export const ensureBusiness = (email: string, legacyAddress: string | null) => {
  if (!email || records[email]) return;
  const next = emptyBusiness();
  if (legacyAddress && /^0x[a-fA-F0-9]{40}$/.test(legacyAddress)) {
    next.mpcStatus = 'ready'; next.mpcAddress = legacyAddress; next.defaultWalletId = 'mpc';
  }
  emit(email, next);
};
export const clearBusiness = (email?: string) => {
  if (email) { const next = { ...records }; delete next[email]; records = next; }
  else records = {};
  notify();
};
export const resetWallet = (email: string) => {
  const current = readBusiness(email);
  emit(email, { ...current, mpcStatus: 'opening', mpcAddress: null, mpcProviderId: null, defaultWalletId: null, ownWallets: [] });
};
export const resetSubscription = (email: string) => { const current = readBusiness(email); emit(email, { ...current, subscription: emptySubscription(), orders: [] }); };
const demoAddress = () => '0x' + Array.from(crypto.getRandomValues(new Uint8Array(20)), value => value.toString(16).padStart(2, '0')).join('');
export const activateMpc = (email: string, address?: string | null) => {
  const current = readBusiness(email);
  const mpcAddress = current.mpcAddress || address || demoAddress();
  emit(email, { ...current, mpcStatus: 'ready', mpcAddress, mpcProviderId: 'PREVIEW-PROVIDER', defaultWalletId: current.defaultWalletId || 'mpc' });
};
export const setMpcStatus = (email: string, status: MpcStatus) => {
  if (status === 'ready') { activateMpc(email); return; }
  const current = readBusiness(email);
  const fallbackWallet = current.ownWallets.find(wallet => wallet.status === 'verified')?.id || null;
  emit(email, { ...current, mpcStatus: status, defaultWalletId: current.defaultWalletId === 'mpc' ? fallbackWallet : current.defaultWalletId });
};
export const walletAddressPattern = /^0x[a-fA-F0-9]{40}$/;
export const addOwnWallet = (email: string, name: string, address: string): string | null => {
  const current = readBusiness(email);
  if (!walletAddressPattern.test(address)) return '请输入有效的 EVM 钱包地址。';
  if (current.mpcAddress?.toLowerCase() === address.toLowerCase() || current.ownWallets.some(wallet => wallet.status !== 'unbound' && wallet.address.toLowerCase() === address.toLowerCase())) return '该钱包地址已绑定。';
  const wallet: OwnWallet = { id: crypto.randomUUID(), name: name.trim(), address, status: 'pending', boundAt: new Date().toISOString(), verifiedAt: null, inUse: false };
  emit(email, { ...current, ownWallets: [...current.ownWallets, wallet] });
  return null;
};
export const reviewOwnWallet = (email: string, id: string, status: 'verified' | 'failed') => {
  const current = readBusiness(email);
  const target = current.ownWallets.find(wallet => wallet.id === id);
  if (!target || target.status === 'unbound') return false;
  const ownWallets = current.ownWallets.map(wallet => wallet.id === id ? { ...wallet, status, verifiedAt: status === 'verified' ? new Date().toISOString() : null } : wallet);
  emit(email, { ...current, ownWallets, defaultWalletId: status === 'failed' && current.defaultWalletId === id ? (current.mpcStatus === 'ready' ? 'mpc' : null) : current.defaultWalletId });
  return true;
};
export const setWalletInUse = (email: string, id: string, inUse: boolean) => {
  const current = readBusiness(email);
  emit(email, { ...current, ownWallets: current.ownWallets.map(wallet => wallet.id === id ? { ...wallet, inUse } : wallet) });
};
export const setDefaultWallet = (email: string, id: string): string | null => {
  const current = readBusiness(email);
  if (id === 'mpc' && current.mpcStatus !== 'ready') return '企业钱包尚未可用。';
  if (id !== 'mpc' && !current.ownWallets.some(wallet => wallet.id === id && wallet.status === 'verified')) return '请先完成钱包控制权验证。';
  emit(email, { ...current, defaultWalletId: id });
  return null;
};
export const unbindOwnWallet = (email: string, id: string): string | null => {
  const current = readBusiness(email);
  const wallet = current.ownWallets.find(item => item.id === id);
  if (!wallet || wallet.status === 'unbound') return '钱包记录不存在。';
  if (current.defaultWalletId === id) return '请先设置其他默认钱包。';
  if (wallet.inUse) return '该钱包正被有效发行使用，暂不能解绑。';
  emit(email, { ...current, ownWallets: current.ownWallets.map(item => item.id === id ? { ...item, status: 'unbound' } : item) });
  return null;
};
const addPeriod = (source: Date, period: Period) => {
  const end = new Date(source);
  const day = end.getDate();
  end.setDate(1);
  if (period === 'month') end.setMonth(end.getMonth() + 1);
  else end.setFullYear(end.getFullYear() + 1);
  const finalDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
  end.setDate(Math.min(day, finalDay));
  return end.toISOString();
};
export const createOrder = (email: string, period: Period, method: PaymentMethod): Order => {
  const current = readBusiness(email);
  const order: Order = { id: 'ORD-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomUUID().slice(0, 6).toUpperCase(), period, method, status: 'pending', createdAt: new Date().toISOString(), confirmedAt: null, amount: null, currency: method === 'usdt' ? 'USDT' : null, network: null, quoteExpiresAt: null };
  const subscription = current.subscription.status === 'free' ? { ...current.subscription, status: 'pending' as PlanStatus } : current.subscription;
  emit(email, { ...current, orders: [...current.orders, order], subscription });
  return order;
};
export const setOrderStatus = (email: string, id: string, status: OrderStatus): string | null => {
  const current = readBusiness(email);
  const order = current.orders.find(item => item.id === id);
  if (!order) return '订单不存在。';
  if (order.status === 'success') return status === 'success' ? null : '已确认的订单不能改写。';
  if (order.status === 'canceled' && status === 'success') return '已取消的订单不能直接激活订阅。';
  const confirmedAt = status === 'success' ? new Date().toISOString() : order.confirmedAt;
  const orders = current.orders.map(item => item.id === id ? { ...item, status, confirmedAt } : item);
  let subscription = current.subscription;
  if (status === 'success') {
    const now = new Date();
    const previousEnd = subscription.endAt ? new Date(subscription.endAt) : null;
    const start = previousEnd && previousEnd > now && ['standard', 'grace'].includes(subscription.status) ? previousEnd : now;
    subscription = { ...subscription, status: 'standard', period: order.period, startAt: subscription.startAt || now.toISOString(), endAt: addPeriod(start, order.period), graceEndsAt: null, everStandard: true, cancelAtPeriodEnd: false };
  } else if (subscription.status === 'pending' && ['failed', 'canceled'].includes(status)) subscription = { ...subscription, status: 'free' };
  emit(email, { ...current, orders, subscription });
  return null;
};
export const setSubscriptionScenario = (email: string, status: PlanStatus) => {
  let current = readBusiness(email);
  if (status === 'pending' && !current.orders.some(order => ['pending', 'confirming', 'unknown'].includes(order.status))) { createOrder(email, 'month', 'usdt'); return true; }
  if (['standard', 'grace', 'downgraded'].includes(status) && !current.subscription.everStandard) {
    const order = createOrder(email, 'month', 'usdt');
    setOrderStatus(email, order.id, 'success');
    current = readBusiness(email);
  }
  if (status === 'free' && current.subscription.everStandard) return false;
  const now = new Date();
  const endAt = status === 'grace' ? new Date(now.getTime() - 86_400_000).toISOString() : status === 'downgraded' ? new Date(now.getTime() - 8 * 86_400_000).toISOString() : status === 'standard' && current.subscription.status !== 'standard' ? addPeriod(now, current.subscription.period || 'month') : current.subscription.endAt;
  const graceEndsAt = status === 'grace' ? new Date(now.getTime() + 6 * 86_400_000).toISOString() : status === 'downgraded' ? new Date(now.getTime() - 86_400_000).toISOString() : null;
  emit(email, { ...current, subscription: { ...current.subscription, status, endAt, graceEndsAt, everStandard: current.subscription.everStandard || ['standard', 'grace', 'downgraded'].includes(status), autoRenew: status === 'standard' ? current.subscription.autoRenew : false } });
  return true;
};
export const setAutoRenewEligible = (email: string, eligible: boolean) => {
  const current = readBusiness(email);
  emit(email, { ...current, subscription: { ...current.subscription, autoRenewEligible: eligible, autoRenew: eligible ? current.subscription.autoRenew : false } });
};
export const setAutoRenew = (email: string, enabled: boolean): string | null => {
  const current = readBusiness(email);
  if (enabled && (current.subscription.status !== 'standard' || !current.subscription.autoRenewEligible)) return '当前支付渠道尚未提供有效的周期扣款授权。';
  emit(email, { ...current, subscription: { ...current.subscription, autoRenew: enabled, cancelAtPeriodEnd: enabled ? false : current.subscription.cancelAtPeriodEnd } });
  return null;
};
export const cancelAtPeriodEnd = (email: string) => {
  const current = readBusiness(email);
  if (current.subscription.status !== 'standard') return false;
  emit(email, { ...current, subscription: { ...current.subscription, autoRenew: false, cancelAtPeriodEnd: true } });
  return true;
};
