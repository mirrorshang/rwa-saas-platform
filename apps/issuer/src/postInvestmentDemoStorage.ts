function detectSpecialistMode():string|undefined{
 if(typeof document==='undefined'||!document.querySelector('meta[name="issuer-post-investment-specialist"]'))return;
 const query=new URLSearchParams(window.location.search);if(['normal','exceptions'].includes(query.get('tokenDemo')||''))return;
 const mode=query.get('piScenario');return mode==='normal'||mode==='exception'?mode:undefined;
}
const initialMode=detectSpecialistMode();
export const specialistDemoMode=()=>initialMode;
export function specialistRoute(path:string){if(!initialMode)return path;const url=new URL(path,window.location.origin);url.searchParams.set("piScenario",initialMode);return url.pathname+url.search+url.hash;}
/** Separate namespace on the specialist host. Never reads the original v3/v4 account keys. */
export function specialistStorage(storage:Storage):Storage{
 const mode=specialistDemoMode();if(!mode)return storage;
 const prefix='rwa-pi-final-v2:'+mode+':';
 return {getItem:k=>storage.getItem(prefix+k),setItem:(k,v)=>storage.setItem(prefix+k,v),removeItem:k=>storage.removeItem(prefix+k),clear:()=>{for(let n=storage.length-1;n>=0;n--){const k=storage.key(n);if(k?.startsWith(prefix))storage.removeItem(k);}},key:n=>storage.key(n),get length(){return storage.length;}};
}
