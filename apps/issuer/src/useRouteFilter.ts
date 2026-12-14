import {useState,useEffect} from 'react';
/** Query state belongs to its list route and survives detail/back/refresh. */
export function useRouteFilter(key:string,fallback='') {
 const [value,setValue]=useState(()=>new URLSearchParams(window.location.search).get(key)||fallback);
 useEffect(()=>{const url=new URL(window.location.href);value&&value!==fallback?url.searchParams.set(key,value):url.searchParams.delete(key);window.history.replaceState(window.history.state,'',url.pathname+url.search);},[key,value,fallback]);
 return [value,setValue] as const;
}
