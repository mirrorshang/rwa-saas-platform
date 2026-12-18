import React, { useEffect, useRef, useState } from 'react';
import { withDefaultWallet, withOwnWallet, type AccountRecord } from './account';
import { demoBalanceMicroU } from './demoBalance';
import { basePath, type Channel } from './domain';
import { investmentOfferings as offerings } from './data';
import { ownHoldings } from './postInvestment';
import { localDemo, readAllOrders } from './subscription';
import { formatUnits, movementsFor, networks, sandboxAddress, validAddress, walletKey, type Coin, type Move, type Network } from './wallet';

import { investorRoute } from './issuerPublicScope';
import { Address, Sheet, WalletOperation } from './WalletOperation';
import { Icon, TokenIcon } from './WalletIcons';
import './wallet.css';

type Provider = {
  request(args:{method:'eth_requestAccounts'}): Promise<unknown>;
  on?(event:string,fn:(value:unknown)=>void):void;
  removeListener?(event:string,fn:(value:unknown)=>void):void;
};
type Props={account:AccountRecord;channel:Channel;update:(next:AccountRecord)=>void;status:string;kycUrl:string};

type Wallet='mpc'|'own'|'plugin';
type Modal='switch'|'add'|'address'|Move['action'];
const names={mpc:'MPC 钱包',own:'自有钱包',plugin:'浏览器钱包'};
const short=(address:string)=>address.slice(0,10)+'…'+address.slice(-6);

function WalletAssets({account,channel,network,own,hidden}:{account:AccountRecord;channel:Channel;network:Network;own?:string;hidden:boolean}){
  const tokens=new Map<string,{name:string;units:number;orders:string[]}>();
  if(network==='op') for(const {offering,order} of ownHoldings(readAllOrders(),account,channel,offerings)){
    if(order.delivery!=='confirmed'||order.payment!=='matched') continue;
    const dest=order.tokenReceiver?.toLowerCase();
    if(own ? dest!==own.toLowerCase() : dest && dest!=='mock mpc · 0xa1…e4' && dest!==account.mpcAddress?.toLowerCase()) continue;
    const item=tokens.get(offering.id) || {name:offering.title,units:0,orders:[]};
    item.units+=order.allocatedUnits??order.units;
    item.orders.push(order.id);
    tokens.set(offering.id,item);
  }
  const holdings=basePath(channel)+'/investments';
  return <div className="w-assets">
    {(['USDT','ETH'] as Coin[]).map(coin=><div key={coin} className="w-row">
      <TokenIcon coin={coin}/><div><b>{coin}</b><small>{coin==='USDT'?'Tether USD':'Gas Token'}</small></div>
      <strong data-testid={own?'own-'+coin:coin}>{hidden?'••••••':formatUnits(demoBalanceMicroU(walletKey(account.id,own,network,coin)),coin)}</strong>
    </div>)}
    <div className="w-row"><TokenIcon coin="RWA"/><div><b>RWA Token</b><small>已交付凭证</small></div>
      <strong>{hidden?'••••••':tokens.size ? tokens.size+' 个项目':'暂无持仓'}</strong>
    </div>
    {Array.from(tokens,([id,item])=><a key={id} className="w-position"
      href={investorRoute(holdings+(item.orders.length===1?'/holdings/'+encodeURIComponent(item.orders[0]):'?tab=holdings'))}>
      <span>{item.name}</span><b>{hidden?'••••••':item.units+' 份'}</b><Icon name="right" size={15}/>
    </a>)}
  </div>;
}

function Activity({rows,hidden}:{rows:ReturnType<typeof movementsFor>;hidden:boolean}){
  if(!rows.length)return <div className="w-empty">当前网络暂无充转记录</div>;
  return <>{rows.map(row=><div className="w-row" key={row.id}>
    <TokenIcon coin={row.coin}/><div><b>{row.kind}</b>{row.peer && <code title={row.peer}>{short(row.peer)}</code>}
      <small>{new Date(row.time).toLocaleString('zh-CN')}</small></div>
    <strong className={row.kind==='转出'?'':'w-in'}>{hidden?'••••••':(row.kind==='转出'?'−':'+')+formatUnits(row.value,row.coin)}</strong>
  </div>)}</>;
}

export function WalletPanel({account,channel,update,status,kycUrl}:Props){
  const [network,setNetwork]=useState<Network>('op');
  const [selected,setSelected]=useState<Wallet>(account.defaultWallet==='own' && account.ownVerified?'own':'mpc');
  const [modal,setModal]=useState<Modal>();
  const [activity,setActivity]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [notice,setNotice]=useState('');
  const [connecting,setConnecting]=useState(false);
  const [provider,setProvider]=useState<Provider>();
  const [connected,setConnected]=useState('');
  const demo=localDemo();
  const wallets={mpc:account.mpcAddress,own:account.ownAddress,plugin:connected};
  const current=wallets[selected]?selected:'mpc';
  const own=current==='own'?account.ownAddress:undefined;
  const readOnly=current==='plugin'||(current==='own'&&!account.ownVerified);
  const address=wallets[current];
  const request=useRef(0);
  const close=()=>{request.current++;setConnecting(false);setModal(undefined);setNotice('')};
  const choose=(key:Wallet)=>{setSelected(key);setActivity(false);close()};
  useEffect(()=>{
    if(!provider)return;
    const changed=(value:unknown)=>{
      const next=Array.isArray(value) ? value[0] : undefined;
      setConnected(validAddress(next)?next:'');
      if(!validAddress(next)){
        setProvider(undefined);
        setSelected(prev=>prev==='plugin'?'mpc':prev);
        setModal(prev=>prev==='address'?undefined:prev);
      }
    };
    provider.on?.('accountsChanged',changed);
    provider.on?.('disconnect',changed);
    return ()=>{provider.removeListener?.('accountsChanged',changed);provider.removeListener?.('disconnect',changed)};
  },[provider]);
  async function connect(){
    const plugin=(window as Window & {ethereum?:Provider}).ethereum;
    if(!plugin?.request){setNotice('未检测到钱包插件，请启用浏览器中的 EVM 钱包扩展。');return}
    const attempt=++request.current;
    setConnecting(true);
    setNotice('');
    try{
      const addresses=await plugin.request({method:'eth_requestAccounts'});
      if(attempt!==request.current)return;
      const address=Array.isArray(addresses)?addresses[0]:null;
      if(!validAddress(address)){setNotice('插件未返回有效账户，请检查授权。');return}
      setProvider(plugin);setConnected(address);choose('plugin');
    }catch{if(attempt===request.current)setNotice('未获得地址授权，请在插件中确认后重试。')}
    finally{if(attempt===request.current)setConnecting(false)}
  }
  if(!address || account.mpc!=='ready')return <section className="content-panel">
    <h2>MPC 钱包</h2>
    {account.kyc!=='approved' ? <><p>身份认证通过后，系统会自动为你创建钱包。</p><a className="button" href={kycUrl}>去认证</a></> : <p>钱包{status}</p>}
  </section>;
  const amount=readOnly?'':formatUnits(demoBalanceMicroU(walletKey(account.id,own,network)),'USDT').split(' ')[0];
  return <section className="w-home" aria-label="钱包管理">
    <div className="w-tools">
      <button className="w-picker" title="切换钱包" aria-label="切换钱包" onClick={()=>setModal('switch')}>
        <span><Icon name="wallet" size={21}/></span>{names[current]}<Icon name="down" size={16}/>
      </button>
      {readOnly ? <span className="w-badge">只读</span> : current===account.defaultWallet ?
        <span className="w-badge"><Icon name="check" size={14}/>默认收付款</span> :
        <button className="w-default" onClick={()=>update(withDefaultWallet(account,current))}>设为默认收付款钱包</button>}
      <button className="w-add" onClick={()=>setModal('add')}><Icon name="plus" size={16}/>添加钱包</button>
    </div>
    {readOnly ? <div className="w-plugin">
      <Address key={address} value={address}/>
      <p>仅显示地址，未验证所有权。请在钱包插件内查看余额。</p>
      {current==='plugin' && <button onClick={()=>{setProvider(undefined);setConnected('');choose('mpc')}}>停止查看</button>}
    </div> : <>
      <div className="w-hero">
        <div className="w-top">
          <label><i>OP</i><select aria-label="查看网络" value={network} onChange={e=>setNetwork(e.target.value as Network)}>
            {Object.entries(networks).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select><Icon name="down" size={14}/></label>
          <button title="查看完整地址" aria-label="查看完整地址" onClick={()=>setModal('address')}><code>{short(address)}</code><Icon name="right" size={15}/></button>
        </div>
        <div className="w-funds">
          <div><button className="w-hide" aria-label={hidden?'显示余额':'隐藏余额'} onClick={()=>setHidden(!hidden)}>
            可用余额<Icon name={hidden?'hide':'show'} size={17}/></button>
            <div className="w-figure">{hidden?'••••••':amount} <span>USDT</span></div>
          </div>
          {demo && <div className="w-actions">
            <button onClick={()=>setModal('充值')}><Icon name="receive"/>充值</button>
            <button onClick={()=>setModal('转账')}><Icon name="send"/>转账</button>
          </div>}
        </div>
      </div>
      <div className="w-list">
        <div className="w-tabs">
          <button aria-pressed={!activity} onClick={()=>setActivity(false)}>资产</button>
          <button aria-pressed={activity} onClick={()=>setActivity(true)}>充转记录</button>
        </div>
        {activity ? <Activity rows={movementsFor(account,network,own)} hidden={hidden}/> :
          <WalletAssets account={account} channel={channel} network={network} own={own} hidden={hidden}/>}
      </div>
    </>}
    {modal==='address' && <Sheet title="钱包地址" close={close}>
      <div className="w-context"><span>{names[current]}</span><b>{networks[network]}</b></div>
      <Address value={address}/><div className="w-warning">当前地址暂不支持外部转入。</div>
    </Sheet>}
    {modal==='switch' && <Sheet title="切换钱包" close={close}>
      {(Object.keys(wallets) as Wallet[]).map(key=>wallets[key] && <button key={key} className="w-option" aria-pressed={key===current} onClick={()=>choose(key)}>
        <Icon name={key==='plugin'?'browser':'wallet'} size={23}/>
        <span>{names[key]}{key===account.defaultWallet && <em>默认收付款</em>}<small>{short(wallets[key]!)}</small></span>
        {key===current && <Icon name="check"/>}
      </button>)}
      <button className="w-alt" onClick={()=>setModal('add')}><Icon name="plus"/>添加钱包</button>
    </Sheet>}
    {modal==='add' && <Sheet title="添加钱包" close={close}>
      <button className="w-option" disabled={connecting} onClick={connect}><Icon name="browser" size={23}/>
        <span>{connecting?'等待插件授权':'连接浏览器钱包'}<small>仅读取地址，无需签名</small></span><Icon name="right"/>
      </button>
      {demo && !account.ownAddress && <button className="w-option" disabled={connecting} onClick={()=>{
        update(withOwnWallet(account,sandboxAddress(account.id,'own'),true));choose('own');
      }}><Icon name="wallet" size={23}/><span>添加自有钱包<small>用于收款与付款</small></span><Icon name="right"/></button>}
      {notice && <div role="alert">{notice}</div>}
    </Sheet>}
    {demo && !readOnly && (modal==='充值'||modal==='转账') &&
      <WalletOperation account={account} network={network} action={modal} own={own} close={close} activity={()=>{close();setActivity(true)}}/>}
  </section>;
}
