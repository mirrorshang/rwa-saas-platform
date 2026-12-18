import { investorStorage } from './lifecycleStorage.ts';
const INITIAL_BALANCE_CENTS = 10_000_000;
const balanceKey = (accountId: string) => `rwa-demo-balance:${encodeURIComponent(accountId)}`;
const microBalanceKey = (accountId: string) => `rwa-demo-balance-micro:${encodeURIComponent(accountId)}`;
const chargeKey = (orderId: string) => `rwa-demo-charge:${encodeURIComponent(orderId)}`;

export function demoBalanceMicroU(accountId: string): number {
  const exact = investorStorage().getItem(microBalanceKey(accountId));
  if (exact !== null) {
    const amount = Number(exact);
    return Number.isSafeInteger(amount) && amount >= 0 ? amount : 0;
  }
  const raw = investorStorage().getItem(balanceKey(accountId));
  if (raw === null) {
    if (accountId.startsWith('sandbox-wallet/')) return accountId.endsWith('/mpc/op/ETH') ? 50_000 : 0;
    return INITIAL_BALANCE_CENTS * 10_000;
  }
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 && Number.isSafeInteger(value * 10_000) ? value * 10_000 : 0;
}

export function demoBalanceCents(accountId: string): number { return Math.floor(demoBalanceMicroU(accountId) / 10_000); }

export function setDemoBalanceMicroU(accountId: string, amountMicroU: number): void {
  if (!Number.isSafeInteger(amountMicroU) || amountMicroU < 0) return;
  writeBalance(accountId, amountMicroU);
}

function writeBalance(accountId: string, amountMicroU: number): void {
  investorStorage().setItem(microBalanceKey(accountId), String(amountMicroU));
  investorStorage().setItem(balanceKey(accountId), String(Math.floor(amountMicroU / 10_000)));
}

export function chargeDemoWallet(accountId: string, orderId: string, amountCents: number, source = accountId): boolean {
  if (investorStorage().getItem(chargeKey(orderId)) === accountId) return true;
  const balance = demoBalanceMicroU(source);
  const charge = amountCents * 10_000;
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || !Number.isSafeInteger(charge) || balance < charge) return false;
  writeBalance(source, balance - charge);
  investorStorage().setItem(chargeKey(orderId), accountId);
  return true;
}

export function setDemoBalanceCents(accountId: string, amountCents: number): void {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) return;
  if (!Number.isSafeInteger(amountCents * 10_000)) return;
  writeBalance(accountId, amountCents * 10_000);
}

export function creditDemoWallet(accountId: string, eventId: string, amountCents: number): void {
  if (!Number.isSafeInteger(amountCents) || !Number.isSafeInteger(amountCents * 10_000)) return;
  creditDemoWalletMicroU(accountId, eventId, amountCents * 10_000);
}

export function creditDemoWalletMicroU(accountId: string, eventId: string, amountMicroU: number, destination = accountId): void {
  const key = `rwa-demo-credit:${encodeURIComponent(eventId)}`;
  if (investorStorage().getItem(key) === accountId || !Number.isSafeInteger(amountMicroU) || amountMicroU <= 0) return;
  const next = demoBalanceMicroU(destination) + amountMicroU;
  if (!Number.isSafeInteger(next)) return;
  writeBalance(destination, next);
  investorStorage().setItem(key, accountId);
}
