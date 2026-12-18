/** Resolve the scenario used by a saved website. Account scoping requires the local candidate host as well. */
export function issuerPublicScope(search:string){
 const q=new URLSearchParams(search),final=q.get('closureDemo'),pi=q.get('piScenario');
 if(final&&['normal','exception','empty'].includes(final))return {prefix:'rwa-closure-final-v6:'+final+':',key:'closureDemo',mode:final};
 if(pi&&['normal','exception'].includes(pi))return {prefix:'rwa-pi-final-v2:'+pi+':',key:'piScenario',mode:pi};
}
export function publicIssuerStorage(storage:Pick<Storage,'getItem'>,search:string):Pick<Storage,'getItem'>{
 const scope=issuerPublicScope(search);return scope?{getItem:key=>storage.getItem(scope.prefix+key)}:storage;
}
export function publicIssuerRoute(path:string,search:string):string{
 const scope=issuerPublicScope(search);if(!scope||!/^\/(?:investor-app\/)?v\//.test(path))return path;
 const u=new URL(path,'http://issuer.invalid');u.searchParams.set(scope.key,scope.mode);return u.pathname+u.search+u.hash;
}

/** Preserve only the allowed presentation context on investor navigation. */
export const investorRoute = (path: string) => publicIssuerRoute(path, window.location.search);
