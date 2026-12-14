import test from 'node:test';import assert from 'node:assert/strict';
import {publicIssuerStorage,publicIssuerRoute} from './issuerPublicScope.ts';
test('explicit final public preview cannot read the original issuer registry',()=>{
 const map=new Map([['rwa-v11-issuer-sites','original'],['rwa-closure-final-v6:normal:rwa-v11-issuer-sites','final-normal']]);const storage={getItem:k=>map.get(k)??null};
 assert.equal(publicIssuerStorage(storage,'?closureDemo=normal').getItem('rwa-v11-issuer-sites'),'final-normal');
 assert.equal(publicIssuerStorage(storage,'?closureDemo=exception').getItem('rwa-v11-issuer-sites'),null);
 assert.equal(publicIssuerStorage(storage,'').getItem('rwa-v11-issuer-sites'),'original');
 assert.equal(map.get('rwa-v11-issuer-sites'),'original');
});
test('public routes retain scope and existing query while external and M links stay intact',()=>{
 const next=new URL(publicIssuerRoute('/v/company/opportunities/one?tab=terms#evidence','?closureDemo=normal'),'http://example.test');
 assert.equal(next.searchParams.get('closureDemo'),'normal');assert.equal(next.searchParams.get('tab'),'terms');assert.equal(next.hash,'#evidence');
 assert.equal(publicIssuerRoute('https://example.test','?closureDemo=normal'),'https://example.test');
 assert.equal(publicIssuerRoute('/m/account','?closureDemo=normal'),'/m/account');
});
