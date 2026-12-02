import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {openBrowser,issuerRoot,sleep} from './s02-s03-browser-kit.mjs';
import {startTestCenter} from './s03-test-host.mjs';
const out=path.join(issuerRoot,'docs/V1.1/evidence/S03-20261202',`center-${Date.now()}`);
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
 await browser.goto(center.launch);record('A到G场景目录可选择',await browser.evaluate("document.querySelectorAll('#center-recipe option').length===13"));await click('启用联合测试');await click('准备住宅关联资料');
 let state=(await stored('rwa-issuer-state-v4'))[0];record('住宅初始化保留草稿与未审核',state.assets.length===1&&state.kybStatus==='草稿'&&state.offerings.length===0);
 await open('issuer');await frameShot('01-issuer-module');
 record('Issuer 旧模块完整出现',/KYB 审核模拟/.test(frames.at(-1).text)&&/逐期模拟剩余债权月息/.test(frames.at(-1).text)&&/场景快照/.test(frames.at(-1).text));
 await click('已通过',true);await click('Standard',true);
 state=(await stored('rwa-issuer-state-v4'))[0];record('原 KYB 与套餐数据准备控件可操作',state.kybStatus==='已通过'&&state.plan==='Standard');
 const residential=JSON.stringify(state);await click('关闭模块');
 await visit('debt');await click('启用联合测试');await click('准备债权关联资料');
 state=(await stored('rwa-issuer-state-v4'))[0];record('债权初始化保留独立草稿',state.assets.length===1&&state.assets[0].category==='债权与应收款'&&state.offerings.length===0);await browser.capture('02-debt-draft');
 await browser.send('Page.handleJavaScriptDialog',{accept:true}).catch(()=>{});
 await browser.evaluate("window.confirm=()=>true;document.getElementById('reset').click()");
 record('重置清理当前场景',!(await stored('rwa-issuer-state-v4')).length);
 await visit('residential');record('债权重置不影响住宅',JSON.stringify((await stored('rwa-issuer-state-v4'))[0])===residential);
 for(const route of ['/issuer?test=1','/m/account?demo=1','/demo','/test-controls/issuer','/test-controls/investor']){
  await visit('residential',route);record('旧入口或独立模块直达不暴露控件 '+route,!(await browser.evaluate("!!document.querySelector('.demo-console,.demo-business,.mock-code')")));
 }
 await visit('operations');await click('启用联合测试');
 for(const [scope,name] of [['/m','m'],['/v/harbor','v'],['/v/cedar','debt']]){
  const offeringId=name==='debt'?'debt-01':'residence-01';
  await visit('operations',scope+'/account');await input('#account-email',`s03-${name}@example.test`);await click('获取验证码');await input('#account-code','246810');await browser.evaluate("document.querySelector('.check-row input').click()");await click('验证并登录');
  await visit('operations',scope+'/account/kyc');await click('提交身份认证申请');await browser.capture(name+'-kyc-pending');
  await visit('operations');await click('审核通过');await click('钱包就绪');
  await visit('operations',scope+'/subscribe/'+offeringId+'/documents');
  const count=await browser.evaluate("document.querySelectorAll('.legal-doc>button').length");record(name+'四步文件阶段可用',count>0);
  for(let i=0;i<count;i++){await browser.evaluate(`document.querySelectorAll('.legal-doc>button')[${i}].click()`);await sleep(60);await browser.evaluate("document.querySelector('.legal-body input').click()");await sleep(60)}
  await click('确认文件信息并创建待付款订单');
  await browser.evaluate("document.querySelectorAll('input[type=checkbox]').forEach(e=>{if(!e.checked)e.click()})");await sleep(80);
  await click('记录 USDT 付款请求');
  let order=(await stored('rwa-mock-order:')).find(o=>o.channelPath===scope);record(name+'正式页面建立原付款请求',order?.payment==='broadcast'&&!!order.paymentReference);
  await visit('operations');await browser.evaluate(`document.querySelector('button[data-order-id="${order.id}"][data-action="unknown"]').click()`);
  const unknown=(await stored('rwa-mock-order:')).find(o=>o.id===order.id);record(name+'Unknown保留原请求',unknown.payment==='unknown'&&unknown.requestId===order.requestId);
  await browser.evaluate(`document.querySelector('button[data-order-id="${order.id}"][data-action="matched"]').click()`);
  for(const action of ['allocation','registration','delivery'])await browser.evaluate(`document.querySelector('button[data-order-id="${order.id}"][data-action="${action}"]').click()`);
  order=(await stored('rwa-mock-order:')).find(o=>o.id===order.id);record(name+'独立付款配售登记交付',order.delivery==='confirmed'&&order.requestId===unknown.requestId);
  await visit('operations',scope+'/investments?tab=holdings');await browser.capture(name+'-holding');
 }
 await visit('operations');await open('investor');await frameShot('03-investor-module');
 record('投资者旧控制能力完整出现',/订单异常/.test(frames.at(-1).text)&&/收益与本金事件模拟/.test(frames.at(-1).text)&&/模拟签名验证/.test(frames.at(-1).text));
 // Wallet controls have moved off normal account pages.
 await input('input[placeholder="0x + 40 位十六进制"]','0x2222222222222222222222222222222222222222',true);await click('创建演示挑战',true);
 await click('关闭模块');await open('investor');await click('模拟签名验证',true);await click('关闭模块');await open('investor');await click('设为示例默认钱包 自有',true);
 record('自有钱包挑战、验证和切换保留', (await stored('rwa-mock-account:')).find(a=>a.email==='s03-m@example.test').defaultWallet==='own');
 await input('#demo-method','claim',true);await click('创建 Mock 事件',true);
 for(const state of ['confirmed','funded','claimable']){await input('#demo-result',state,true);await click('应用事件 Mock 结果',true)}
 let event=(await stored('rwa-mock-distribution:')).find(e=>e.channelPath==='/m');record('收益分配可由统一模块准备',event.state==='claimable');
 await visit('operations','/m/investments/returns/'+encodeURIComponent(event.id));await click('领取收益');
 event=(await stored('rwa-mock-distribution:')).find(e=>e.id===event.id);const claimId=event.requestId;record('正常页 Claim 保留原请求',event.state==='processing'&&!!claimId);await browser.capture('04-claim-processing');
 await visit('operations');await open('investor');await click('记录 Mock Claim 失败',true);
 event=(await stored('rwa-mock-distribution:')).find(e=>e.id===event.id);record('Claim失败保留原请求',event.state==='failed'&&event.requestId===claimId);
 await click('执行 Mock Claim',true);record('失败 Claim 无静默重试',(await stored('rwa-mock-distribution:')).find(e=>e.id===event.id).requestId===claimId);
 // Switch to the independent V debt account; explicit test principal basis is not a legal mapping.
 await input('.demo-account select','/v/cedar',true);await click('关闭模块');await open('investor');
 await input('#demo-principal-source','S03 explicit fictional debt basis',true);await input('#demo-principal-amount','1000',true);await click('建立 Mock 本金依据',true);
 await input('#demo-kind','principal',true);await input('#demo-method','push',true);
 for(const [amount,remaining] of [['250',75000],['750',0]]){
  await input('#demo-amount',amount,true);await click('创建 Mock 事件',true);await input('#demo-result','paid',true);await click('应用事件 Mock 结果',true);
  const bases=await stored('rwa-mock-principal-basis:');
  record('本金偿还 '+amount+' 保持独立台账',bases.some(b=>b.remainingCents===remaining));
 }
 await browser.evaluate("document.querySelector('#center-module').contentDocument.querySelector('.demo-principal').scrollIntoView({block:'center'})");await frameShot('05-principal-complete');
 // Check the separate local Claim Unknown / paid path, preserving its original request.
 await input('.demo-account select','/m',true);
 await input('#demo-method','claim',true);await click('创建 Mock 事件',true);
 for(const value of ['confirmed','funded','claimable']){await input('#demo-result',value,true);await click('应用事件 Mock 结果',true)}
 const nextEvent=(await stored('rwa-mock-distribution:')).find(e=>e.channelPath==='/m'&&e.state==='claimable');
 record('渠道切换后局部事件仍属于本人',!!nextEvent);
 await visit('operations','/m/investments/returns/'+encodeURIComponent(nextEvent.id));await click('领取收益');
 const nextRequest=(await stored('rwa-mock-distribution:')).find(e=>e.id===nextEvent.id).requestId;
 await visit('operations');await open('investor');await input('#demo-event',nextEvent.id,true);await input('#demo-result','unknown',true);await click('应用事件 Mock 结果',true);
 await visit('operations','/m/investments/returns/'+encodeURIComponent(nextEvent.id));
 record('Unknown 不再次显示领取按钮',await browser.evaluate("document.body.innerText.includes('结果待核实')&&![...document.querySelectorAll('button')].some(b=>b.textContent==='领取收益')"));await browser.capture('06-claim-unknown');
 await visit('operations');await open('investor');await input('#demo-event',nextEvent.id,true);await input('#demo-result','paid',true);await click('应用事件 Mock 结果',true);
 const paid=(await stored('rwa-mock-distribution:')).find(e=>e.id===nextEvent.id);record('原Claim核实已付未改变请求',paid.state==='paid'&&paid.requestId===nextRequest);
 await click('关闭模块');record('操作与结果日志已记录',(await stored('rwa-v11-joint-audit'))[0].some(row=>row.action==='result'));

 record('零运行异常',browser.errors.length===0);
} catch(e){failure=e.stack;process.exitCode=1;console.error(failure);try{await browser.capture('failure')}catch{}}
finally{
 const audit=await stored('rwa-v11-joint-audit').catch(()=>[]);
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({status:failure?'FAIL':'PASS',failure,checks,frames,pages:browser.pages,errors:browser.errors,steps:browser.steps,audit,notVerified:['生产资金/身份/法律/文件服务','本次非S04全站验收']},null,2).replace(/session=[a-f0-9]{64}/g,'session=REDACTED'));
 await browser.close();await center.close();console.log(JSON.stringify({out,status:failure?'FAIL':'PASS',checks:checks.length}));
}
