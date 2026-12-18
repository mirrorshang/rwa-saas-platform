import React from 'react';

const paths = {
  wallet:'M20 8V6a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a3 3 0 0 1-3-3V7m19 6h-5a2 2 0 0 0 0 4h5',
  plus:'M5 12h14M12 5v14', down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6',
  copy:'M8 8h12v13H8z M4 16V3h11', close:'M6 6l12 12M6 18 18 6',
  hide:'M3 3l18 18M9 5.5c5.5-2 11 2.3 13 6.5a17 17 0 0 1-3 4M5.5 7C4 8 3 10 2 12c2 4 8 9 15 5M10 10a3 3 0 0 0 4 4',
  show:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  receive:'M18 6 6 18M6 7v11h11', send:'M6 18 18 6M7 6h11v11',
  check:'m4 12 5 5L20 6', rwa:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
  browser:'M3 4h18v16H3zM3 9h18M7 6.5h1',
  back:'M20 12H4m7-7-7 7 7 7'
};
export function Icon({name,size=18}:{name:keyof typeof paths;size?:number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
export function TokenIcon({coin}:{coin:'USDT'|'ETH'|'RWA'}) {
  return <span className={'w-token w-'+coin} aria-hidden="true">
    {coin==='RWA' ? <Icon name="rwa" size={21}/> : <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      {coin==='USDT' ? <><path d="M4 4h16v3h-6v14h-4V7H4z"/><ellipse cx="12" cy="12" rx="10" ry="2" stroke="currentColor" fill="none"/></>
      : <><path d="M12 1 5 12l7 4 7-4zM5 13.5l7 9 7-9-7 4z"/><path fill="#b5c4ff" d="M12 1v15l7-4zM12 17.5v5l7-9z"/></>}
    </svg>}
  </span>;
}
