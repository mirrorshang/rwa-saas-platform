import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { startTestCenter } from 'file:///D:/360MoveData/Users/82623/Documents/ChatGPT/RWA%20SAAS/.worktrees/s02-s03-issuer/docs/V1.1/s03-test-host.mjs';

const ROOT = 'C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS';
const OUT = path.join(ROOT,'evidence','S05-VM');
fs.mkdirSync(OUT,{recursive:true});
const center = await startTestCenter({enabled:true,issuerDist:path.join(ROOT,'.audit-build','issuer'),vmDist:path.join(ROOT,'.audit-build','vm')});
const BASE = center.scenes.find(s=>s.kind==='operations').origin;
const PROFILE = path.join(os.tmpdir(),'s05-vm-joint-chrome-profile-20261203');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
  '--remote-debugging-port=9468',`--user-data-dir=${PROFILE}`,'--window-size=1440,900','about:blank'
],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function endpoint(){for(let i=0;i<100;i++){try{const r=await fetch('http://127.0.0.1:9468/json/version');if(r.ok)return;}catch{}await sleep(100)}throw Error('Chrome unavailable')}
await endpoint();
const target=await(await fetch('http://127.0.0.1:9468/json/new?about:blank',{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j});
let seq=0;const pending=new Map();const errors=[];const networkErrors=[];
socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.j(new Error(JSON.stringify(m.error))):p.r(m.result)}if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(x=>x.value??x.description??'').join(' '));if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description??'exception');if(m.method==='Network.loadingFailed'&&!m.params.canceled)networkErrors.push({requestId:m.params.requestId,error:m.params.errorText});if(m.method==='Network.responseReceived'&&m.params.response.status>=400)networkErrors.push({url:m.params.response.url,status:m.params.response.status})};
const send=(method,params={})=>new Promise((r,j)=>{pending.set(++seq,{r,j});socket.send(JSON.stringify({id:seq,method,params}))});
const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??'evaluate failed');return r.result.value};
async function goto(url){await send('Page.navigate',{url});for(let i=0;i<100;i++){try{if(await ev('document.readyState')==='complete')break}catch{}await sleep(75)}await sleep(200)}
const click=async selector=>{const ok=await ev(`(() => {const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;e.click();return true})()`);await sleep(200);return ok};
const clickText=async label=>{const ok=await ev(`(() => {const e=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()===${JSON.stringify(label)});if(!e)return false;e.click();return true})()`);await sleep(200);return ok};
const type=async(selector,value)=>{const ok=await ev(`(() => {const e=document.querySelector(${JSON.stringify(selector)});if(!e)return false;const s=Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set;s.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);await sleep(100);return ok};
async function shot(name){const m=await send('Page.getLayoutMetrics');const s=m.cssContentSize??m.contentSize;const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:Math.ceil(s.width),height:Math.ceil(s.height),scale:1}});const f=path.join(OUT,name+'.png');fs.writeFileSync(f,Buffer.from(r.data,'base64'));return f}
async function capture(name){const value=await ev(`(() => ({route:location.pathname+location.search,text:(document.body.innerText||'').slice(0,2500),controls:[...document.querySelectorAll('input,button,select,textarea')].map(e=>({tag:e.tagName,type:e.type||'',id:e.id||'',text:(e.innerText||'').trim().slice(0,100),placeholder:e.placeholder||'',disabled:!!e.disabled})),links:[...document.querySelectorAll('a')].map(e=>({text:(e.innerText||'').trim().slice(0,80),href:e.getAttribute('href')})).filter(e=>e.href),overflow:document.documentElement.scrollWidth-innerWidth}))()`);return {name,screenshot:await shot(name),errors:errors.splice(0),networkErrors:networkErrors.splice(0),...value}}
async function applyAccountStatus(scope,kyc='approved',mpc='ready'){
  await goto(BASE+'/test-console');await click('#open-investor-module');
  const selected=await ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;const s=d?.querySelectorAll('.demo-account-controls select');if(!s||s.length<3)return false;s[0].value=${JSON.stringify(scope)};s[0].dispatchEvent(new Event('change',{bubbles:true}));s[1].value=${JSON.stringify(kyc)};s[1].dispatchEvent(new Event('change',{bubbles:true}));s[2].value=${JSON.stringify(mpc)};s[2].dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await sleep(180);
  const applied=await ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;const b=d?.querySelector('.demo-account-controls button');if(!b||b.disabled)return false;b.click();return true})()`);await sleep(350);
  records.push({name:'apply-account-status-'+scope.replaceAll('/','-'),selected,applied,kyc,mpc});
}
async function mockOrderFlow(scope,offering,name){
  const root=scope+'/subscribe/'+offering;
  await goto(BASE+root+'/quote');records.push(await capture(name+'-quote'));
  await goto(BASE+root+'/documents');
  const n=await ev(`document.querySelectorAll('.legal-doc').length`);
  for(let i=1;i<=n;i++){await click(`.legal-doc:nth-child(${i}) button`);await click(`.legal-doc:nth-child(${i}) input[type="checkbox"]`)}
  records.push(await capture(name+'-documents-ack'));
  const createEnabled=await ev(`!!document.querySelector('.step-actions button:not([disabled])')`);
  if(createEnabled){await click('.step-actions button');await sleep(400)}
  records.push({name:name+'-order-create-result',createEnabled,...await capture(name+'-payment')});
  if((await ev(`location.pathname`))===root+'/payment'){
    await click('input[type="checkbox"]');
    const paymentEnabled=await ev(`!!document.querySelector('.step-actions button:not([disabled])')`);
    if(paymentEnabled){await click('.step-actions button');await sleep(400)}
    records.push({name:name+'-payment-start-result',paymentEnabled,...await capture(name+'-progress')});
  }
}
async function applyOrderOutcome(scope,offering,action,name){
  await goto(BASE+'/test-console');
  const result=await ev(`(() => {const card=[...document.querySelectorAll('#orders .card')].find(e=>e.innerText.includes(${JSON.stringify(scope+' ·')})&&e.innerText.includes(${JSON.stringify(offering)}));const button=card?.querySelector('[data-action="'+${JSON.stringify(action)}+'"]');if(!button)return {found:false};const value={found:true,disabled:button.disabled,orderId:button.dataset.orderId,before:card.innerText.slice(0,350)};if(!button.disabled)button.click();return value})()`);
  await sleep(250);
  records.push({name:name+'-'+action+'-control',...result});
  await goto(BASE+scope+'/subscribe/'+offering+'/progress');
  records.push(await capture(name+'-'+action+'-progress'));
}
async function captureLinked(name,route,selector){
  await goto(BASE+route);records.push(await capture(name));
  const href=await ev(`document.querySelector(${JSON.stringify(selector)})?.getAttribute('href')||null`);
  if(href){await goto(BASE+href);records.push(await capture(name+'-detail'))}
  else records.push({name:name+'-detail-link',href:null});
}
const frameEv=expression=>ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;return d?(${expression}):null})()`);
async function frameSelect(selector,value){const result=await frameEv(`(() => {const e=d.querySelector(${JSON.stringify(selector)});if(!e)return false;const s=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;s.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('change',{bubbles:true}));return true})()`);await sleep(180);return result}
async function frameClick(label){const result=await frameEv(`(() => {const e=[...d.querySelectorAll('button')].find(x=>(x.innerText||'').trim()===${JSON.stringify(label)});if(!e)return {found:false};const result={found:true,disabled:e.disabled};if(!e.disabled)e.click();return result})()`);await sleep(200);return result}
async function createDistribution(scope,name){
  await goto(BASE+'/test-console');await click('#open-investor-module');await sleep(300);
  const selectedScope=await frameSelect('.demo-account-controls select',scope);
  const holding=await frameEv(`d.querySelector('#demo-holding')?.value||null`);
  const selectedMethod=await frameSelect('#demo-method','claim');
  const created=await frameClick('创建 Mock 事件');
  const event=await frameEv(`d.querySelector('#demo-event')?.value||null`);
  records.push({name:name+'-distribution-create-control',selectedScope,holding,selectedMethod,created,event});
  for(const state of ['confirmed','funded','claimable']){
    const selected=await frameSelect('#demo-result',state);
    const applied=await frameClick('应用事件 Mock 结果');
    records.push({name:name+'-distribution-'+state+'-control',selected,applied});
  }
  const href=await frameEv(`d.querySelector('[data-testid="claim-record"] a')?.getAttribute('href')||null`);
  await captureLinked(name+'-returns',scope+'/investments?tab=returns','a[href*="/returns/"]');
  if(href){
    await goto(BASE+href);const claim=await clickText('领取收益');records.push({name:name+'-claim-click',claim,...await capture(name+'-claim-processing')});
    await goto(BASE+'/test-console');await click('#open-investor-module');await frameSelect('.demo-account-controls select',scope);
    await frameSelect('#demo-event',event);
    const result=scope==='/m'?await frameClick('记录 Mock Claim 失败'):(await frameSelect('#demo-result','unknown'),await frameClick('应用事件 Mock 结果'));
    records.push({name:name+'-claim-result-control',result});
    await goto(BASE+href);records.push(await capture(name+'-claim-result'));
  }
}
async function auditOrderExceptions(){
  const orderId=records.find(r=>r.name==='joint-m-residence-matched-control')?.orderId;
  if(!orderId){records.push({name:'joint-m-refund-missing-order'});return}
  await goto(BASE+'/test-console');await click('#open-investor-module');await frameSelect('.demo-account-controls select','/m');await sleep(400);
  for(const scenario of ['refund-review','refund-processing','refund-confirmed']){
    await goto(BASE+'/test-console');await click('#open-investor-module');await sleep(300);
    const scope=await frameSelect('.demo-account-controls select','/m');
    await sleep(550);
    let selectedOrder=false,selectedScenario=false,before=null;
    for(let attempt=0;attempt<8;attempt++){
      selectedOrder=await frameSelect('.demo-business .demo-account-controls select',orderId);
      selectedScenario=await frameSelect('.demo-business .demo-account-controls label:nth-child(2) select',scenario);
      await sleep(250);
      before=await frameEv(`(() => {const box=d.querySelector('.demo-business');return {order:box?.querySelector('.demo-account-controls select')?.value,scenario:box?.querySelector('.demo-account-controls label:nth-child(2) select')?.value}})()`);
      if(before?.order===orderId&&before?.scenario===scenario)break;
    }
    const applied=await frameClick('应用订单 Mock 结果');
    const feedback=await frameEv(`d.querySelector('.demo-business [role="status"]')?.innerText||null`);
    records.push({name:'joint-m-'+scenario+'-control',scope,selectedOrder,selectedScenario,before,applied,feedback,orderId});
    await goto(BASE+'/m/investments/orders/'+encodeURIComponent(orderId));
    records.push(await capture('joint-m-'+scenario+'-order'));
  }
  await goto(BASE+'/m/investments?tab=holdings');records.push(await capture('joint-m-refund-holdings'));
  const vOrderId=records.find(r=>r.name==='joint-v-debt-matched-control')?.orderId;
  if(!vOrderId)return;
  await goto(BASE+'/test-console');await click('#open-investor-module');await frameSelect('.demo-account-controls select','/v/cedar');await sleep(400);
  await goto(BASE+'/test-console');await click('#open-investor-module');
  let selectedOrder=false,selectedScenario=false,before=null;
  for(let attempt=0;attempt<8;attempt++){
    selectedOrder=await frameSelect('.demo-business .demo-account-controls select',vOrderId);
    selectedScenario=await frameSelect('.demo-business .demo-account-controls label:nth-child(2) select','reorg');
    await sleep(250);
    before=await frameEv(`(() => {const box=d.querySelector('.demo-business');return {order:box?.querySelector('.demo-account-controls select')?.value,scenario:box?.querySelector('.demo-account-controls label:nth-child(2) select')?.value}})()`);
    if(before?.order===vOrderId&&before?.scenario==='reorg')break;
  }
  const applied=before?.order===vOrderId&&before?.scenario==='reorg'?await frameClick('应用订单 Mock 结果'):{found:false,reason:'selection not ready'};
  records.push({name:'joint-v-reorg-control',selectedOrder,selectedScenario,before,applied});
  await goto(BASE+'/v/cedar/investments/orders/'+encodeURIComponent(vOrderId));records.push(await capture('joint-v-reorg-order'));
  await goto(BASE+'/v/cedar/investments?tab=holdings');records.push(await capture('joint-v-reorg-holdings'));
}
await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
const records=[];
try{
  await goto(BASE+'/test-console?session='+center.token);records.push(await capture('joint-operations-console-initial'));
  await click('#enable');records.push(await capture('joint-operations-console-enabled'));
  for(const route of ['/m/account','/v/harbor/account','/m/opportunities','/v/harbor/opportunities']){await goto(BASE+route);records.push(await capture('joint-operations-'+route.replaceAll('/','-').replace(/^-/,'')))}
  await goto(BASE+'/m/account?from=%2Fm%2Fsubscribe%2Fresidence-01%2Fquote');
  await type('#account-email','s05.investor@example.test');await clickText('获取验证码');records.push(await capture('joint-m-otp-challenge'));
  await type('#account-code','000000');await clickText('验证并登录');records.push(await capture('joint-m-otp-invalid'));
  await type('#account-code','246810');await click('input[type="checkbox"]');await clickText('验证并登录');await sleep(400);records.push(await capture('joint-m-return-after-login'));
  await goto(BASE+'/m/account');records.push(await capture('joint-m-account-created'));
  await goto(BASE+'/v/harbor/account');records.push(await capture('joint-v-unchanged-after-m-login'));
  await type('#account-email','s05.investor@example.test');await clickText('获取验证码');await type('#account-code','246810');await click('input[type="checkbox"]');await clickText('验证并登录');await sleep(400);
  await goto(BASE+'/v/harbor/account');records.push(await capture('joint-v-same-email-new-scope'));
  await goto(BASE+'/m/account/kyc');records.push(await capture('joint-m-kyc-before-submit'));await clickText('提交身份验证申请');records.push(await capture('joint-m-kyc-processing'));
  await click('.account-body button');records.push(await capture('joint-m-kyc-after-selector-click'));
  await goto(BASE+'/v/harbor/account/kyc');records.push(await capture('joint-v-kyc-isolated'));
  await goto(BASE+'/test-console');await click('#open-investor-module');records.push(await capture('joint-investor-module-open'));
  records.push({name:'joint-investor-module-controls',frame:await ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;return d?{text:d.body.innerText.slice(0,1800),controls:[...d.querySelectorAll('button,select,input')].map(e=>({tag:e.tagName,text:(e.innerText||'').trim().slice(0,100),id:e.id,disabled:!!e.disabled}))}:null})()`)});
  const controlSetup=await ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;const s=d?.querySelectorAll('.demo-account-controls select');if(!s||s.length<3)return false;s[0].value='/m';s[0].dispatchEvent(new Event('change',{bubbles:true}));s[1].value='approved';s[1].dispatchEvent(new Event('change',{bubbles:true}));s[2].value='ready';s[2].dispatchEvent(new Event('change',{bubbles:true}));return true})()`);
  await sleep(150);
  const controlApply=await ev(`(() => {const d=document.querySelector('#center-module')?.contentDocument;const b=d?.querySelector('.demo-account-controls button');if(!b||b.disabled)return false;b.click();return true})()`);await sleep(350);
  records.push({name:'joint-m-kyc-mpc-control',controlSetup,controlApply});
  await goto(BASE+'/m/account/kyc');records.push(await capture('joint-m-kyc-approved'));
  await goto(BASE+'/m/account/wallets');records.push(await capture('joint-m-mpc-ready'));
  await goto(BASE+'/v/harbor/account/kyc');records.push(await capture('joint-v-kyc-after-m-approval'));
  await goto(BASE+'/m/subscribe/residence-01/quote');records.push(await capture('joint-m-quote-before-validation'));
  await type('#quantity','0');records.push(await capture('joint-m-quote-zero'));
  await type('#quantity','9');records.push(await capture('joint-m-quote-below-minimum'));
  await type('#quantity','501');records.push(await capture('joint-m-quote-over-capacity'));
  await type('#quantity','10');records.push(await capture('joint-m-quote-valid'));
  await goto(BASE+'/m/subscribe/residence-01/documents');records.push(await capture('joint-m-documents-no-file'));
  await mockOrderFlow('/m','residence-01','joint-m-residence');
  await mockOrderFlow('/m','debt-01','joint-m-debt');
  await applyAccountStatus('/v/harbor');
  await goto(BASE+'/v/harbor/account/kyc');records.push(await capture('joint-v-kyc-approved'));
  await mockOrderFlow('/v/harbor','residence-01','joint-v-residence');
  await goto(BASE+'/v/cedar/account');await type('#account-email','s05.investor@example.test');await clickText('获取验证码');await type('#account-code','246810');await click('input[type="checkbox"]');await clickText('验证并登录');await sleep(300);
  await goto(BASE+'/v/cedar/account');records.push(await capture('joint-v-cedar-account-created'));
  await applyAccountStatus('/v/cedar');
  await mockOrderFlow('/v/cedar','debt-01','joint-v-debt');
  for(const action of ['matched','allocation','registration','delivery'])await applyOrderOutcome('/m','residence-01',action,'joint-m-residence');
  for(const action of ['matched','allocation','registration','delivery'])await applyOrderOutcome('/v/cedar','debt-01',action,'joint-v-debt');
  await applyOrderOutcome('/m','debt-01','insufficient','joint-m-debt');
  await applyOrderOutcome('/v/harbor','residence-01','unknown','joint-v-residence');
  await applyOrderOutcome('/v/harbor','residence-01','failed','joint-v-residence');
  await createDistribution('/m','joint-m');
  await createDistribution('/v/cedar','joint-v');
  for(const [scope,name] of [['/m','joint-m'],['/v/cedar','joint-v']]){
    await captureLinked(name+'-orders',scope+'/investments?tab=orders','a[href*="/orders/"]');
    await captureLinked(name+'-holdings',scope+'/investments?tab=holdings','a[href*="/holdings/"]');
    await captureLinked(name+'-distributions',scope+'/investments?tab=returns','a[href*="/returns/"]');
    await captureLinked(name+'-messages',scope+'/messages','a[href*="/messages/"]');
    if((await ev(`location.pathname`)).includes('/messages/')){
      const marked=await clickText('标为已读');
      records.push({name:name+'-message-read-action',marked,...await capture(name+'-message-read')});
    }
    await captureLinked(name+'-announcements',scope+'/disclosures','a[href*="/disclosures/announcements/"]');
    await goto(BASE+scope+'/support');records.push(await capture(name+'-support'));
    const entered=await type('textarea','S05 独立浏览器验收：查询本机模拟订单状态。');
    const submitted=entered?await clickText('提交工单'):false;
    records.push({name:name+'-ticket-submit-action',entered,submitted,...await capture(name+'-ticket-submit')});
    await captureLinked(name+'-tickets',scope+'/account/tickets','a[href*="/account/tickets/"]');
  }
  await auditOrderExceptions();
  for(const [scope,other,name] of [['/m','/v/cedar','joint-m'],['/v/cedar','/m','joint-v']]){
    await goto(BASE+scope+'/account/security');
    records.push(await capture(name+'-security-before-logout'));
    const signedOut=await click('.account-body button');
    await sleep(400);
    records.push({signedOut,...await capture(name+'-account-after-logout')});
    await goto(BASE+other+'/account');
    records.push(await capture(name+'-other-channel-after-logout'));
    const returnTo=scope+'/investments?tab=orders';
    await goto(BASE+scope+'/account?from='+encodeURIComponent(returnTo));
    const emailEntered=await type('#account-email','s05.investor@example.test');
    const challengeRequested=await click('.login-panel button.button-secondary');
    const codeEntered=await type('#account-code','246810');
    const loggedIn=await click('.login-panel button.button:not(.button-secondary)');
    await sleep(400);
    records.push({emailEntered,challengeRequested,codeEntered,loggedIn,...await capture(name+'-relogin-return')});
    await goto(BASE+returnTo);
    records.push(await capture(name+'-orders-after-relogin'));
  }
  console.log(JSON.stringify({scenes:center.scenes,base:BASE,records:records.map(r=>({name:r.name,route:r.route,controls:r.controls,summary:r.text?.slice(0,500),frame:r.frame,controlSetup:r.controlSetup,controlApply:r.controlApply}))}));
  fs.writeFileSync(path.join(OUT,'joint-exploration.json'),JSON.stringify({scenes:center.scenes,records},null,2));
}catch(error){fs.writeFileSync(path.join(OUT,'joint-exploration.json'),JSON.stringify({scenes:center.scenes,records,error:String(error?.stack??error)},null,2));console.error(error);process.exitCode=1}
finally{try{socket.close()}catch{}chrome.kill();await center.close()}
