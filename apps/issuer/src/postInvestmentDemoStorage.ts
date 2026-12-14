function detectSpecialistMode():string|undefined{
 if(typeof document==='undefined'||!document.querySelector('meta[name="issuer-post-investment-specialist"]'))return;
 const query=new URLSearchParams(window.location.search);if(['normal','exceptions'].includes(query.get('tokenDemo')||''))return;
 const mode=query.get('piScenario');return mode==='normal'||mode==='exception'?mode:undefined;
}
const finalMode=typeof document!=='undefined'&&document.querySelector('meta[name="issuer-final-product-candidate"]')&&!['normal','exceptions'].includes(new URLSearchParams(window.location.search).get('tokenDemo')||'')?new URLSearchParams(window.location.search).get('closureDemo'):null;
export const finalDemoMode=()=>['normal','exception','empty'].includes(finalMode||'')?finalMode!:undefined;
const initialMode=finalDemoMode()||detectSpecialistMode();
export const specialistDemoMode=()=>initialMode;
export function specialistRoute(path:string){if(!initialMode)return path;const url=new URL(path,window.location.origin);url.searchParams.set(finalDemoMode()?"closureDemo":"piScenario",initialMode);return url.pathname+url.search+url.hash;}
/** Separate namespace on the specialist host. Never reads the original v3/v4 account keys. */
export function specialistStorage(storage:Storage):Storage{
 const mode=specialistDemoMode();if(!mode)return storage;
 const publicStorage=storage;
 if(finalDemoMode()&&typeof sessionStorage!=='undefined'){
  storage=sessionStorage;
  // Only this task's disposable final-demo namespaces. Original account and specialist keys stay untouched.
  const active='rwa-closure-final-v6:'+mode+':';
  for(const owned of new Set([storage,publicStorage]))for(let n=owned.length-1;n>=0;n--){const key=owned.key(n);if(key?.startsWith('rwa-closure-final-v')&&!key.startsWith(active))owned.removeItem(key);}
 }
 const prefix=(finalDemoMode()?'rwa-closure-final-v6:':'rwa-pi-final-v2:')+mode+':';
 const target=(key:string)=>finalDemoMode()&&key==='rwa-v11-issuer-sites'?publicStorage:storage;
 return {getItem:k=>target(k).getItem(prefix+k),setItem:(k,v)=>target(k).setItem(prefix+k,v),removeItem:k=>target(k).removeItem(prefix+k),clear:()=>{for(const owned of new Set([storage,publicStorage]))for(let n=owned.length-1;n>=0;n--){const k=owned.key(n);if(k?.startsWith(prefix))owned.removeItem(k);}},key:n=>storage.key(n),get length(){return storage.length;}};
}

export const detailSessionKey=()=>finalDemoMode()?'rwa-closure-final-v6:'+finalDemoMode()+':detail-route':'rwa-issuer-detail-route';
