import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {openBrowser,issuerRoot,sleep} from './s02-s03-browser-kit.mjs';
import {startTestCenter} from './s03-test-host.mjs';
const out=path.join(issuerRoot,'docs/V1.1/evidence/S03-20261202',`joint-listing-${Date.now()}`);
const center=await startTestCenter({enabled:true});const browser=await openBrowser(out,{base:center.scenes[0].origin,allowedOrigins:center.scenes.map(s=>s.origin)});
const frames=[],checks=[];let failure;
const record=(name,value)=>{assert.ok(value,name);checks.push({name,result:'PASS'})};
const origin=kind=>center.scenes.find(s=>s.kind===kind).origin;
const visit=async(kind,route='/test-console')=>browser.goto(origin(kind)+route);
const click=async(text,frame=false)=>{
 await browser.evaluate(`(()=>{const w=${frame?"document.querySelector('#center-module').contentWindow":"window"};const el=[...w.document.querySelectorAll('button,a')].find(e=>e.textContent.replace(/\\s+/g,'').includes(${JSON.stringify(text.replace(/\s+/g,''))})&&!e.disabled);if(!el)throw Error('Missing control '+${JSON.stringify(text)});el.click()})()`);await sleep(150);
};
const input=async(selector,value,frame=false)=>{
 await browser.evaluate(`(()=>{const w=${frame?"document.querySelector('#center-module').contentWindow":"window"};const e=w.document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing input '+${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new w.Event('input',{bubbles:true}));e.dispatchEvent(new w.Event('change',{bubbles:true}))})()`);await sleep(90);
};
const open=async(kind)=>{await click(kind==='issuer'?'企业、资产、发行与投后':'投资者、钱包、异常与分配');for(let i=0;i<50;i++){if(await browser.evaluate("!!document.querySelector('#center-module').contentDocument?.querySelector('button')"))break;await sleep(100)}await sleep(200)};
const frameShot=async(name)=>{frames.push({name,text:await browser.evaluate("document.querySelector('#center-module').contentDocument.body.innerText")});await browser.evaluate("document.querySelector('#center-module').scrollIntoView()");await browser.capture(name)};
const stored=prefix=>browser.evaluate(`Object.keys(localStorage).filter(k=>k.startsWith(${JSON.stringify(prefix)})).map(k=>JSON.parse(localStorage.getItem(k)))`);
try {
 await browser.goto(center.launch);await click('启用联合测试');
 const state=fs.readFileSync(path.join(issuerRoot,'docs/V1.1/evidence/S03-20261202/chrome-2026-12-02T12-11-37-626Z/final-state.json'),'utf8');
 await browser.evaluate(`localStorage.setItem('rwa-issuer-state-v4',${JSON.stringify(state)})`);
 await browser.goto('/issuer');
 const published=await browser.evaluate("JSON.parse(localStorage.getItem('rwa-v11-joint-publications')||'[]')");record('两份本轮实际发行快照供跨端消费',published.length===2);
 for(const row of published){
  const dto=row.dto,id=dto.issuer.slug+'--'+dto.source.offeringId,route='/m/opportunities/'+id;
  await browser.goto('/v/'+dto.issuer.slug+'/opportunities/'+id);record('V可见 '+id,!(await browser.evaluate("document.body.innerText.includes('页面或资产不可访问')")));
  await browser.goto(route);record('未申请不能显示M '+id,await browser.evaluate("document.body.innerText.includes('页面或资产不可访问')"));
  await browser.goto('/offerings/'+dto.source.offeringId);await click('申请总投资者平台上架');
  for(const [label,visible]of [['待审核',false],['未批准',false],['批准并上架',true],['暂停',false],['下架',false],['上架失败',false],['批准并上架',true]]){
   await browser.goto('/test-console');
   await browser.evaluate(`(()=>{const c=[...document.querySelectorAll('#publications>.card')].find(c=>c.textContent.includes(${JSON.stringify(dto.offering.name)}));const b=[...c.querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(label)});if(!b)throw Error('Missing Listing action');b.click()})()`);
   await browser.goto(route);record('M决议 '+id+' '+label,!(await browser.evaluate("document.body.innerText.includes('页面或资产不可访问')"))===visible);
  }
  await browser.capture(id+'-listed');
 }
 const dto=published[0].dto,id=dto.issuer.slug+'--'+dto.source.offeringId;
 for(const [scope,label,outcome]of [['/v/'+dto.issuer.slug,'v','insufficient'],['/m','m','matched']]){
  await browser.goto(scope+'/account');await input('#account-email','s03-joint-'+label+'@example.test');await click('获取验证码');await input('#account-code','246810');await browser.evaluate("document.querySelector('.check-row input').click()");await click('验证并登录');
  await browser.goto(scope+'/account/kyc');await click('提交身份认证申请');await browser.goto('/test-console');await click('审核通过');await click('钱包就绪');
  await browser.goto(scope+'/subscribe/'+id+'/documents');const count=await browser.evaluate("document.querySelectorAll('.legal-doc>button').length");record('已发布文件元数据进入四步 '+label,count>0);
  for(let i=0;i<count;i++){await browser.evaluate(`(()=>{const b=document.querySelectorAll('.legal-doc>button')[${i}];if(b.getAttribute('aria-expanded')!=='true')b.click()})()`);await sleep(60);await browser.evaluate("document.querySelectorAll('.legal-body input').forEach(e=>{if(!e.checked)e.click()})");await sleep(60)}
  await click('确认文件信息并创建待付款订单');await browser.evaluate("document.querySelectorAll('input[type=checkbox]').forEach(e=>{if(!e.checked)e.click()})");await sleep(90);await click('记录 USDT 付款请求');
  let order=(await stored('rwa-mock-order:')).find(o=>o.channelPath===scope);record('订单引用原发布 '+label,order.sourcePublicationId===dto.source.publicationId);
  await browser.goto('/test-console');await browser.evaluate(`document.querySelector('button[data-order-id="${order.id}"][data-action="${outcome}"]').click()`);
  if(outcome==='matched')for(const action of ['allocation','registration','delivery'])await browser.evaluate(`document.querySelector('button[data-order-id="${order.id}"][data-action="${action}"]').click()`);
  await browser.goto('/issuer');let current=await browser.evaluate("JSON.parse(localStorage.getItem('rwa-issuer-state-v4'))");
  record('原订单投影到Issuer '+label,current.orders.some(o=>o.jointOrderId===order.id||o.requestKey===order.requestId||JSON.stringify(o).includes(order.id)));
  await browser.goto(scope+'/investments/orders/'+encodeURIComponent(order.id));await browser.capture(label+'-joint-order');
  record('投资者结果可见 '+label,await browser.evaluate(`document.body.innerText.includes(${JSON.stringify(outcome==='insufficient'?'余额不足':'已交付')})`));
 }
 record('零运行异常',browser.errors.length===0);
} catch(e){failure=e.stack;process.exitCode=1;console.error(failure);try{await browser.capture('failure')}catch{}}
finally{
 const audit=await stored('rwa-v11-joint-audit').catch(()=>[]);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({status:failure?'FAIL':'PASS',failure,checks,frames,pages:browser.pages,errors:browser.errors,steps:browser.steps,audit,notVerified:['生产资金/身份/法律/文件服务','本次非S04全站验收']},null,2).replace(/session=[a-f0-9]{64}/g,'session=REDACTED'));
 await browser.close();await center.close();console.log(JSON.stringify({out,status:failure?'FAIL':'PASS',checks:checks.length}));
}
