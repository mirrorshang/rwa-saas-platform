import type { AppState } from './data.ts';

export interface SandboxWalletTransaction {
  id: string; walletId: string; direction: 'in'|'out'; type: 'external_transfer'|'subscription_proceeds_auto_receipt'|'general_transfer';
  amountMinor: number; from: string; to: string; txHash: string; logIndex: number; at: string; sourceRef: string;
  status: 'Sandbox 最终确认'; requestId?: string;
}
export interface SandboxWalletLedger { environment: 'Sandbox'; asOf: string; transactions: SandboxWalletTransaction[]; authorizations?: {requestId:string;walletId:string;recipient:string;amount:string;at:string;status:'success'|'failed'|'unknown';reason:string}[] }

export function setDefaultSandboxWallet(state:AppState,id:string):{state:AppState;error?:string} {
 const w=state.wallets.find(w=>w.id===id);
 if(!w||w.status!=='已验证'||w.network!=='OP Mainnet'||!/^0x[a-f\d]{40}$/i.test(w.address))return {state,error:'仅已验证的 OP Mainnet 企业钱包可设为默认'};
 return {state:{...state,wallets:state.wallets.map(w=>({...w,isDefault:w.id===id}))}};
}
export function walletUnbindIssue(state:AppState,id:string):string|undefined {
 const w=state.wallets.find(w=>w.id===id);
 if(!w)return '钱包不存在';
 if(w.isDefault)return '默认钱包不可解绑，请先选择已验证的其他默认钱包';
 if(w.type!=='自有钱包')return '仅允许解绑未使用的自有钱包';
 if(state.offerings.some(o=>o.walletId===id||o.confirmationSnapshot?.walletId===id)||state.publications.some(p=>p.confirmedOffering.walletId===id))return '已有发行方案或历史快照引用，不可解绑';
 if(state.sandboxWalletLedger?.transactions.some(t=>t.walletId===id)||state.sandboxWalletLedger?.authorizations?.some(a=>a.walletId===id))return '存在钱包交易或授权历史，不可解绑';
}
export function unbindUnusedSandboxWallet(state:AppState,id:string):{state:AppState;error?:string} {
 const error=walletUnbindIssue(state,id);return error?{state,error}:{state:{...state,wallets:state.wallets.filter(w=>w.id!==id)}};
}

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
  if (ledger.authorizations?.some(a=>a.walletId===input.walletId && a.status==='unknown')) return no('原授权结果待核实，请查询原请求；不可重复转出');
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

export function authorizeSandboxWallet(state:AppState,input:Parameters<typeof transferSandboxWallet>[1],outcome:'success'|'failed'|'unknown'):{state:AppState;error?:string} {
  const original=state.sandboxWalletLedger?.authorizations?.find(a=>a.requestId===input.requestId);
  if(original) return original.walletId===input.walletId&&original.recipient===input.recipient&&original.amount===input.amount?{state}:{state,error:'原请求参数不可变更'};
  const validated=transferSandboxWallet(state,input);
  if(validated.error)return validated;
  const next=outcome==='success'?validated.state:state;
  return {state:{...next,sandboxWalletLedger:{...next.sandboxWalletLedger!,authorizations:[...(next.sandboxWalletLedger!.authorizations||[]),{...input,status:outcome,reason:outcome==='success'?'Sandbox 授权及转出完成':outcome==='failed'?'Sandbox 模拟授权拒绝；未扣款或广播':'Sandbox 模拟授权结果未返回；查询原请求，不重复提交'}]}}};
}
export function querySandboxWalletAuthorization(state:AppState,requestId:string):{state:AppState;error?:string} {
  return state.sandboxWalletLedger?.authorizations?.some(a=>a.requestId===requestId)?{state}:{state,error:'原授权请求不存在'};
}
