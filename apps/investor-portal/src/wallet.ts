import { investorStorage } from './lifecycleStorage.ts';
import { demoBalanceMicroU, setDemoBalanceMicroU } from './demoBalance.ts';
import type { AccountRecord } from './account.ts';
import { publicRef } from './domain.ts';

export const networks = { op:'OP Mainnet', 'op-test':'OP Sepolia' } as const;
export type Network = keyof typeof networks;
export type Coin = 'USDT' | 'ETH';
export type Move = { network:Network; coin:Coin; action:'充值'|'转账'; quantity:string; to:string; fromOwn?:string };
export const validAddress = (s:unknown):s is string =>
  typeof s === 'string' && /^0x[0-9a-f]{40}$/i.test(s) && !/^0x0{40}$/i.test(s);

// Separate address ranges for local wallets and subscription contracts.
export function sandboxAddress(id:string, kind:'mpc'|'own'|'escrow') {
  let result = { mpc:'dec0de01', own:'dec0de02', escrow:'dec0de03' }[kind];
  for (let n=0;n<4;n++) result+=parseInt(publicRef(n+':'+id),36).toString(16).padStart(8,'0');
  return '0x'+result;
}

export function walletKey(accountId:string, ownAddress?:string, network:Network='op', coin:Coin='USDT') {
  if(!ownAddress && network==='op' && coin==='USDT') return accountId;
  return ['sandbox-wallet',encodeURIComponent(accountId),ownAddress?.toLowerCase()||'mpc',network,coin].join('/');
}

export const formatUnits = (units:number,coin:Coin) =>
  (units/1e6).toLocaleString('zh-CN',{minimumFractionDigits:coin==='USDT'?2:0,maximumFractionDigits:6})+' '+coin;

export function validateMove(account:AccountRecord, move:Move) {
  const {network,coin,quantity,to,action}=move;
  if(account.mpc!=='ready' || !account.mpcAddress) return '平台钱包尚未就绪';
  if(move.fromOwn!==undefined && (!account.ownVerified || !validAddress(move.fromOwn) ||
    move.fromOwn.toLowerCase()!==account.ownAddress?.toLowerCase())) return '请重新选择已验证的钱包';
  if(!Object.hasOwn(networks,network) || !['USDT','ETH'].includes(coin) || !['转账','充值'].includes(action)) return '请核对网络和资产';
  if(!/^\d+(?:\.\d{1,6})?$/.test(quantity)) return '请输入正数，最多保留六位小数';
  const [whole,part='']=quantity.split('.');
  const value=Number(whole)*1e6+Number(part.padEnd(6,'0'));
  if(!Number.isSafeInteger(value) || value<=0) return '请输入有效数量';
  if(action==='转账') {
    if(!validAddress(to)) return '请输入有效的 EVM 收款地址';
    if(to.toLowerCase()===(move.fromOwn ?? account.mpcAddress).toLowerCase()) return '收款地址不能是当前钱包';
  }
  const current=demoBalanceMicroU(walletKey(account.id,move.fromOwn,network,coin));
  const next=current+(action==='充值'?value:-value);
  if(next<0) return '可用余额不足';
  if(!Number.isSafeInteger(next)) return '超出可用金额范围';
  return {value,next};
}
export type Movement = Move & {id:string;time:string;value:number};
const ledger=(account:AccountRecord)=>'rwa-mock-movements:'+encodeURIComponent(account.id);
export function historyFor(account:AccountRecord):Movement[] {
  try {
    const rows=JSON.parse(investorStorage().getItem(ledger(account))||'[]');
    return Array.isArray(rows)?rows.filter(x=>x && Number.isSafeInteger(x.value)):[];
  }catch{return []}
}
// Older entries were always initiated by the platform wallet.
export function movementsFor(account:AccountRecord,network:Network,own?:string) {
  const address=own ?? account.mpcAddress;
  return historyFor(account).filter(row=>row.network===network).flatMap(row=>{
    const outgoing=row.fromOwn?.toLowerCase()===own?.toLowerCase();
    const received=row.action==='转账' && row.to.toLowerCase()===address?.toLowerCase();
    if(!outgoing && !received)return [];
    const peer=received ? row.fromOwn || account.mpcAddress : row.to;
    return [{...row,peer,kind:received?'转入':row.action==='转账'?'转出':'充值'}];
  });
}
export function applyMove(account:AccountRecord,move:Move,id:string):string {
  const result=validateMove(account,move);
  if(typeof result==='string')return result;
  const rows=historyFor(account);
  if(rows.some(row=>row.id===id))return '该操作已完成';
  const {network,coin,to,action}=move;
  const target=move.fromOwn ? account.mpcAddress : account.ownVerified ? account.ownAddress : undefined;
  const internal=action==='转账' && to.toLowerCase()===target?.toLowerCase();
  const destination=walletKey(account.id,move.fromOwn ? undefined : target,network,coin);
  const received=internal ? demoBalanceMicroU(destination)+result.value : 0;
  if(!Number.isSafeInteger(received))return '超出可用金额范围';
  setDemoBalanceMicroU(walletKey(account.id,move.fromOwn,network,coin),result.next);
  if(internal)setDemoBalanceMicroU(destination,received);
  const entry={...move,id,time:new Date().toISOString(),value:result.value};
  investorStorage().setItem(ledger(account),JSON.stringify([entry,...rows]));
  return '';
}
