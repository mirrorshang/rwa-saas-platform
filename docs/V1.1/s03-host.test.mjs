import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import { startTestCenter } from './s03-test-host.mjs';
test('test center is opt-in, loopback-only, authenticated, production-disconnected and scene-isolated',async()=>{
 await assert.rejects(()=>startTestCenter(),/opt-in/);
 const center=await startTestCenter({enabled:true});
 try{
  assert.equal(center.scenes.length,4);assert.equal(new Set(center.scenes.map(s=>s.origin)).size,4);
  const origin=center.scenes[0].origin;
  assert.equal((await fetch(origin+'/test-console')).status,403);
  const launch=await fetch(center.launch,{redirect:'manual'});assert.equal(launch.status,303);
  const cookie=launch.headers.get('set-cookie').split(';')[0];assert.match(launch.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
  const headers={cookie};const consolePage=await fetch(origin+'/test-console',{headers});assert.equal(consolePage.status,200);
  assert.match(consolePage.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.match(await consolePage.text(),/rwa-test-host/);
  assert.equal((await fetch(origin+'/api/pay',{headers,method:'POST'})).status,405);
  assert.equal((await fetch(origin+'/api/pay',{headers})).status,503);
  assert.equal((await fetch(origin+'/test-console',{headers:{...headers,origin:'https://evil.invalid'}})).status,403);
  const hostStatus=await new Promise(resolve=>{const req=http.get(origin+'/test-console',{headers:{...headers,host:'evil.invalid'}},res=>{res.resume();resolve(res.statusCode)});req.on('error',()=>resolve(0))});assert.equal(hostStatus,403);
  assert.equal((await fetch(origin+'/test-console',{headers:{...headers,'sec-fetch-site':'cross-site'}})).status,403);
  const manifest=await (await fetch(origin+'/test-center-manifest',{headers})).json();assert.equal(manifest.kind,'residential');
  for(const kind of ['residential','debt']){const value=await (await fetch(origin+'/test-scenarios/'+kind,{headers})).json();assert.equal(value.issuer.plan,'Free');assert.equal(value.issuer.kybStatus,'草稿');}
  for(const route of ['/','/issuer','/assets/AST-TEST','/instruments/INS-TEST','/m','/test-controls/issuer','/test-controls/investor'])assert.match(await (await fetch(origin+route,{headers})).text(),/rwa-test-host/);
  assert.equal((await fetch(origin+'/unrelated',{headers})).status,404);
 } finally {await center.close()}
});
