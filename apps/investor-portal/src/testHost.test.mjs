import test from 'node:test';import assert from 'node:assert/strict';
import {testHostEnabled,internalControlAllowed} from './testHost.ts';
import {jointTestEnabled} from './jointTestState.ts';
test('storage flag and query cannot enable test mode without an isolated host capability',t=>{
 const previous=Object.fromEntries(['document','location','window'].map(k=>[k,globalThis[k]]));
 t.after(()=>{for(const[k,v]of Object.entries(previous)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}});
 const storage={getItem:key=>key==='rwa-v11-joint-enabled'?'1':null};
 globalThis.document={querySelector:()=>null};
 assert.equal(testHostEnabled(),false);assert.equal(jointTestEnabled(storage,'127.0.0.1'),false);
 globalThis.document={querySelector:()=>({getAttribute:()=> 'isolated-v1'})};
 assert.equal(jointTestEnabled(storage,'example.com'),false);assert.equal(jointTestEnabled(storage,'127.0.0.1'),true);
 globalThis.location={hostname:'127.0.0.1',origin:'http://127.0.0.1:9000'};
 globalThis.window={};window.top=window;assert.equal(internalControlAllowed(),false);
 window.top={location:{origin:location.origin,pathname:'/issuer'}};assert.equal(internalControlAllowed(),false);
 window.top={location:{origin:location.origin,pathname:'/test-console'}};assert.equal(internalControlAllowed(),true);
 window.top={location:{origin:'http://elsewhere.invalid',pathname:'/test-console'}};assert.equal(internalControlAllowed(),false);
});
