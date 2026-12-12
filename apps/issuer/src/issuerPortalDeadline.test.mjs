import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {appendFinalClosureScenarios} from './finalClosureScenarios.ts';
import {transitionOffering} from './offeringLifecycle.ts';

test('portal keeps confirmed terms while showing the effective deadline and current pause',async()=>{
 const s=appendFinalClosureScenarios(acceptanceSandbox());
 const changed=transitionOffering(s,'FCO-PUBLISHED','deadline',{end:'2027-03-28',reason:'窗口调整',actor:'Sandbox管理员',at:'2026-12-12T12:00:00+08:00'});
 assert.equal(changed.error,undefined);
 const snapshot=JSON.stringify(changed.state.publications.find(p=>p.offeringId==='FCO-PUBLISHED'));
 const vite=await createServer({configLoader:'runner',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {IssuerPortalDetail}=await vite.ssrLoadModule('/src/IssuerPortalDetail.tsx');
  const {createElement}=await import('react');const {renderToStaticMarkup}=await import('react-dom/server');
  const html=renderToStaticMarkup(createElement(IssuerPortalDetail,{state:changed.state,id:'FCO-PUBLISHED',back(){}}));
  assert.match(html,/确认的认购期间/);assert.match(html,/2027-02-28/);
  assert.match(html,/当前有效认购截止/);assert.match(html,/2027-03-28/);
  const paused=renderToStaticMarkup(createElement(IssuerPortalDetail,{state:changed.state,id:'FCO-PAUSED',back(){}}));
  assert.match(paused,/已暂停/);
  assert.equal(JSON.stringify(changed.state.publications.find(p=>p.offeringId==='FCO-PUBLISHED')),snapshot);
 }finally{await vite.close();}
});
