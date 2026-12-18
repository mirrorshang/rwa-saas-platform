import React, { useEffect, useRef, useState } from 'react';
import type { AccountRecord } from './account';
import { demoBalanceMicroU } from './demoBalance';
import { Icon, TokenIcon } from './WalletIcons';
import { applyMove, formatUnits, networks, validateMove, walletKey, type Coin, type Move, type Network } from './wallet';

export function Sheet({title,close,children,back}:{title:string;close:()=>void;children:React.ReactNode;back?:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className="w-sheet" aria-label={title} onCancel={close}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div>
      <header>{back && <button aria-label="返回修改" onClick={back}><Icon name="back"/></button>}
        <h2>{title}</h2><button aria-label="关闭" onClick={close}><Icon name="close" size={22}/></button>
      </header>
      {children}
    </div>
  </dialog>;
}

export function Address({value}:{value:string}) {
  const [note,setNote]=useState('');
  return <div className="w-address"><code>{value}</code>
    <button type="button" aria-label="复制地址" onClick={async()=>{
      try{await navigator.clipboard.writeText(value);setNote('已复制')}
      catch{setNote('请手动复制')}
    }}><Icon name={note==='已复制'?'check':'copy'}/>{note}</button>
  </div>;
}

type Props={account:AccountRecord;network:Network;action:Move['action'];own?:string;close:()=>void;activity:()=>void};
export function WalletOperation({account,network,action,own,close,activity}:Props) {
  const [coin,setCoin]=useState<Coin>('USDT');
  const [quantity,setQuantity]=useState('');
  const [to,setTo]=useState('');
  const [error,setError]=useState('');
  const [id,setId]=useState('');
  const [completed,setCompleted]=useState('');
  const submitting=useRef(false);
  const move={network,coin,action,quantity:quantity.trim(),to:to.trim(),fromOwn:own};
  const transfer=action==='转账';
  const source=own || account.mpcAddress!;
  const other=own ? account.mpcAddress : account.ownVerified ? account.ownAddress : undefined;
  const balance=demoBalanceMicroU(walletKey(account.id,own,network,coin));
  function submit(e:React.FormEvent) {
    e.preventDefault();
    if(submitting.current)return;
    const result=validateMove(account,move);
    if(typeof result==='string'){setError(result);setId('');return}
    if(!id){setId(crypto.randomUUID());setError('');return}
    submitting.current=true;
    const problem=applyMove(account,move,id);
    if(problem){setError(problem);setId('');submitting.current=false;return}
    setCompleted(formatUnits(result.value,coin));
  }
  if(completed)return <Sheet title={action+'结果'} close={close}>
    <div className="w-result" role="status"><i><Icon name="check" size={30}/></i>{action}已完成<strong>{completed}</strong>
      <small>可用余额 {formatUnits(balance,coin)}</small></div>
    <button className="w-primary" onClick={close}>完成</button>
    <button className="w-alt" onClick={activity}>查看充转记录</button>
  </Sheet>;
  return <Sheet title={id?'确认'+action:action} close={close} back={id?()=>setId(''):undefined}>
    <form onSubmit={submit} onChange={()=>setError('')}>
      <div className="w-context"><span>{own?'自有钱包':'MPC 钱包'}</span><b>{networks[network]}</b></div>
      {id ? <>
        <strong className="w-total">{move.quantity} {coin}</strong>
        {transfer && <><label>转出地址</label><Address value={source}/></>}
        <label>收款地址</label><Address value={transfer ? move.to : source}/>
      </> : <>
        {transfer ? <>
          <div className="w-between"><label htmlFor="w-to">收款地址</label>
            {other && <button type="button" onClick={()=>{setTo(other);setError('')}}>转到{own?'MPC':'自有'}钱包</button>}</div>
          <input id="w-to" autoComplete="off" value={to} onChange={e=>setTo(e.target.value)} placeholder="输入 0x 开头的地址"/>
        </> : <><label>充值地址</label><Address value={source}/></>}
        <div className="w-between"><label htmlFor="w-quantity">{action}数量</label>
          <small>可用 {formatUnits(balance,coin)}</small></div>
        <div className="w-amount">
          <input id="w-quantity" aria-label="操作数量" inputMode="decimal" value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="0.00"/>
          {transfer && <button type="button" onClick={()=>{setQuantity(String(balance/1e6));setError('')}}>全部</button>}
          <TokenIcon coin={coin}/><select aria-label="操作资产" value={coin} onChange={e=>{setCoin(e.target.value as Coin);setQuantity('')}}><option>USDT</option><option>ETH</option></select>
        </div>
      </>}
      {error && <div role="alert">{error}</div>}
      <div className="w-warning">{transfer?'请核对转账金额和收款地址。':'当前地址暂不支持外部转入。'}</div>
      <button key={id} type="submit" className="w-primary">{id?'确认'+action:'下一步'}</button>
    </form>
  </Sheet>;
}
