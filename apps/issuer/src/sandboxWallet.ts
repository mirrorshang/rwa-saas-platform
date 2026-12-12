import type { AppState } from './data.ts';

export interface SandboxWalletTransaction {
  id: string; walletId: string; direction: 'in'|'out'; type: 'external_transfer'|'subscription_proceeds_auto_receipt'|'general_transfer';
  amountMinor: number; from: string; to: string; txHash: string; logIndex: number; at: string; sourceRef: string;
  status: 'Sandbox 最终确认'; requestId?: string;
}
export interface SandboxWalletLedger { environment: 'Sandbox'; asOf: string; transactions: SandboxWalletTransaction[] }

export function sandboxWalletBalance(state: AppState, walletId: string): number | undefined {
  if (state.sandboxWalletLedger?.environment !== 'Sandbox' || !state.wallets.some(w => w.id === walletId)) return undefined;
  const rows = state.sandboxWalletLedger.transactions.filter(t => t.walletId === walletId);
  if (new Set(rows.map(t => t.txHash + ':' + t.logIndex)).size !== rows.length) return undefined;
  return rows.reduce((n,t) => n + (t.direction === 'in' ? t.amountMinor : -t.amountMinor),0);
}
export function transferSandboxWallet(state: AppState, input: { walletId: string; recipient: string; amount: string; requestId: string; at: string }): { state: AppState; error?: string } {
  const no = (error: string) => ({ state, error });
  const ledger = state.sandboxWalletLedger;
  const wallet = state.wallets.find(w => w.id === input.walletId);
  if (ledger?.environment !== 'Sandbox' || !wallet || wallet.network !== 'OP Mainnet' || wallet.status !== '已验证') return no('仅支持已验证的本地 Sandbox 钱包');
  if (ledger.transactions.some(t => t.requestId === input.requestId)) return { state };
  if (!/^0x[a-f\d]{40}$/i.test(input.recipient) || /^0x0{40}$/i.test(input.recipient) || input.recipient.toLowerCase() === wallet.address.toLowerCase()) return no('目标地址无效或与转出钱包相同');
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(input.amount);
  const amount = match ? Number(BigInt(match[1]) * 1_000_000n + BigInt((match[2] || '').padEnd(6,'0'))) : 0;
  if (!Number.isSafeInteger(amount) || amount <= 0 || !input.requestId || !Number.isFinite(Date.parse(input.at))) return no('转出数量须大于 0 且最多 6 位小数');
  const balance = sandboxWalletBalance(state,wallet.id);
  if (balance === undefined || amount > balance) return no('Sandbox 可用余额不足或待核实');
  const transaction: SandboxWalletTransaction = { id: input.requestId, requestId: input.requestId, walletId: wallet.id, direction: 'out', type: 'general_transfer',
    amountMinor: amount, from: wallet.address, to: input.recipient, txHash: 'SANDBOX-' + input.requestId, logIndex: 0, at: input.at, sourceRef: 'Sandbox 模拟授权；未签名或广播真实交易', status: 'Sandbox 最终确认' };
  return { state: { ...state, sandboxWalletLedger: { ...ledger, asOf: input.at, transactions: [...ledger.transactions,transaction] } } };
}
