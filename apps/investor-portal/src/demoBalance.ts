const INITIAL_BALANCE_CENTS = 10_000_000;
const balanceKey = (accountId: string) => `rwa-demo-balance:${encodeURIComponent(accountId)}`;
const chargeKey = (orderId: string) => `rwa-demo-charge:${encodeURIComponent(orderId)}`;

export function demoBalanceCents(accountId: string): number {
  const raw = localStorage.getItem(balanceKey(accountId));
  if (raw === null) return INITIAL_BALANCE_CENTS;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function chargeDemoWallet(accountId: string, orderId: string, amountCents: number): boolean {
  if (localStorage.getItem(chargeKey(orderId)) === accountId) return true;
  const balance = demoBalanceCents(accountId);
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0 || balance < amountCents) return false;
  localStorage.setItem(balanceKey(accountId), String(balance - amountCents));
  localStorage.setItem(chargeKey(orderId), accountId);
  return true;
}

export function setDemoBalanceCents(accountId: string, amountCents: number): void {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) return;
  localStorage.setItem(balanceKey(accountId), String(amountCents));
}

export function creditDemoWallet(accountId: string, eventId: string, amountCents: number): void {
  const key = `rwa-demo-credit:${encodeURIComponent(eventId)}`;
  if (localStorage.getItem(key) === accountId || !Number.isSafeInteger(amountCents) || amountCents <= 0) return;
  localStorage.setItem(balanceKey(accountId), String(demoBalanceCents(accountId) + amountCents));
  localStorage.setItem(key, accountId);
}
