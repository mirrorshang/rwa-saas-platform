import { issuerPublicScope } from './issuerPublicScope.ts';
import { demoHostEnabled } from './testHost.ts';

// Only the loopback final candidate has an Issuer tab that drives all settlement stages.
export function lifecyclePrefix() {
  if (typeof window === 'undefined' || !demoHostEnabled()) return '';
  const {hostname, pathname, search} = window.location;
  if (!['localhost','127.0.0.1'].includes(hostname) || !/^\/(investor-app\/)?v\//.test(pathname)) return '';
  const scope = issuerPublicScope(search);
  return scope?.key === 'closureDemo' ? scope.prefix : '';
}

export function investorStorage(storage = localStorage): Storage {
  const prefix = lifecyclePrefix();
  if (!prefix) return storage;
  let cached:string[]|undefined;
  const keys = () => cached ??= Array.from({length:storage.length}, (_,i)=>storage.key(i))
    .filter((k): k is string => !!k?.startsWith(prefix) && !k.startsWith(prefix+'rwa-issuer-'));
  return {
    getItem: key => storage.getItem(prefix+key),
    setItem: (key,value) => {cached=undefined;storage.setItem(prefix+key,value)},
    removeItem: key => {cached=undefined;storage.removeItem(prefix+key)},
    key: i => keys()[i]?.slice(prefix.length) ?? null,
    get length(){ return keys().length },
    clear(){ throw new Error('不能整批清除联测数据'); },
  };
}
