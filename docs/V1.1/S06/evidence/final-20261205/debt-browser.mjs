import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {startTestCenter} from '../../../S06-A/s06a-test-host.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../../../..');
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const source=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json')));
// Explicit imported precondition: historical published offering and two delivered orders.
// No batch, snapshot, payment or Claim result is imported into this new scenario.
const seed=structuredClone(source.issuer);
for(const key of ['holderSnapshots','distributions','distributionPayments','investorIncomes','rentReports','debtSchedules','debtInterestEvents','debtCompletions'])seed[key]=[];
seed.tokens=seed.tokens.filter(t=>t.operation==='Mint / 交付');
seed.holders=seed.holders.map(h=>({...h,rights:seed.allocations.find(a=>a.id===h.allocationId).rights,tokens:seed.allocations.find(a=>a.id===h.allocationId).quantity,registration:'登记有效',settledAt:undefined}));
seed.sandboxClock='2027-12-01';
const local=[['rwa-issuer-state-v4',JSON.stringify(seed)],...Object.entries(source.business)
 .filter(([key])=>key.startsWith('rwa-mock-order:')||['rwa-v11-joint-listings','rwa-v11-joint-applications'].includes(key))
 .map(([key,value])=>[key,JSON.stringify(value)])];
fs.writeFileSync(path.join(here,'debt-precondition.json'),JSON.stringify({version:1,local,session:[]},null,2));
const result={issuerHead:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),vmHead:process.env.VM_SOURCE_SHA,
 started:new Date().toISOString(),precondition:'Imported published offering and delivered orders; all post-investment facts created below by formal pages.',actions:[],assertions:[],consoleErrors:[],pageErrors:[],failedRequests:[],httpErrors:[]};
const host=await startTestCenter({enabled:true,issuerDist:path.join(here,'build/issuer'),vmDist:path.join(here,'build/vm')});
const base=host.scenes.find(s=>s.kind==='debt').origin;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
page.setDefaultTimeout(12000);
page.on('dialog',d=>d.accept());
page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});
page.on('pageerror',e=>result.pageErrors.push(e.message));
page.on('requestfailed',r=>result.failedRequests.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText}));
page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({path:new URL(r.url()).pathname,status:r.status()})});
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')));
const issuer=()=>page.goto(base+'/revenue');
const button=name=>page.getByRole('button',{name,exact:true});
async function capture(name){
 await page.screenshot({path:path.join(here,name+'.png'),fullPage:true});
 const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
 result.actions.push({name,url:new URL(page.url()).pathname,text:await page.locator('body').innerText(),layout});
 assert.ok(layout.scroll<=layout.width,`${name}: horizontal overflow`);
}
async function check(name,fn){await fn();result.assertions.push({name,pass:true});console.log('PASS '+name)}
async function login(channel,email){
 await page.goto(base+channel+'/account');
 await page.getByLabel('邮箱地址',{exact:true}).fill(email);
 await button('获取验证码').click();
 await page.getByLabel('六位验证码',{exact:true}).fill('246810');
 await page.getByRole('checkbox',{name:'首次建号时确认已查看必要协议与隐私政策',exact:true}).check();
 await button('验证并登录').click();
 await page.getByText(email+' · ',{exact:false}).first().waitFor();
}
async function detail(channel,batch,holder){await page.goto(base+channel+'/investments/returns/'+encodeURIComponent(`joint-claim:${batch}:${holder}`));}
async function outcome(batch,holder,email,label,expected){
 await issuer();
 await page.waitForFunction(({batch,holder})=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributions.find(b=>b.id===batch)?.items.find(l=>l.holderId===holder)?.claimRequestId,{batch,holder});
 await page.goto(base+'/test-console');
 await page.locator('#claims .card').filter({hasText:email}).locator('button:enabled').filter({hasText:label}).click();
 await issuer();
 await page.waitForFunction(({batch,holder,expected})=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributions.find(b=>b.id===batch)?.items.find(l=>l.holderId===holder)?.claimState===expected,{batch,holder,expected});
}
async function confirmAndFund(batch){
 await button('确认合法批次').click(); await button('确认分配批次').click();
 await page.goto(base+'/test-console');
 await page.locator('#claim-batches .card').filter({hasText:batch}).getByRole('button',{name:'注入备付已核验',exact:true}).click();
 await issuer();
 await page.waitForFunction(id=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributions.find(b=>b.id===id)?.fundingStatus==='已备付',batch);
}
try{
 await page.goto(base+'/test-console?session='+host.token);
 await page.locator('#import-file').setInputFiles(path.join(here,'debt-precondition.json'));
 await page.getByText(/已导入 \d+ 个状态键/).waitFor(); await page.locator('#enable').click();
 await issuer();
 await button('生成债权付息计划').click();
 await check('formal page generated 12 Actual/365 events total 48000',async()=>{const s=await state();assert.equal(s.debtInterestEvents.length,12);assert.equal(Math.round(s.debtInterestEvents.reduce((n,e)=>n+e.amount,0)*1e6),48000e6)});
 await capture('debt-schedule');
 await login('/v/dubai-debt-b','alice.debt@example.test'); await login('/m','carol.debt@example.test');
 const people=[{channel:'/v/dubai-debt-b',email:'alice.debt@example.test'},{channel:'/m',email:'carol.debt@example.test'}];
 for(const person of people){const investor=seed.investors.find(i=>i.requestKey===`joint:${person.channel}:${person.email}`);person.holder=seed.holders.find(h=>h.investorId===investor.id).id;}
 for(let index=0;index<2;index++){
  await issuer();
  const period=index===0?'2026-12':'2027-01',row=page.locator('tr').filter({hasText:period+' · 31 天'});
  await row.getByRole('button',{name:'固定 Record Date 快照',exact:true}).click();
  await row.getByRole('button',{name:'创建月息批次',exact:true}).click();
  await page.getByLabel('本批支付安排',{exact:false}).selectOption('claim');
  await page.locator('.create-form').getByRole('button',{name:'创建月息批次',exact:true}).click();
  await row.getByRole('button',{name:'查看批次',exact:true}).click();
  const batch=`DST-${1001+index}`; await confirmAndFund(batch);
  for(let i=0;i<people.length;i++){
   const person=people[i];await detail(person.channel,batch,person.holder);
   await button('领取收益').click();
   await check(`${batch}/${person.channel} processing prevents repeat`,async()=>assert.equal(await button('领取收益').count(),0));
   if(i===index){
    await outcome(batch,person.holder,person.email,'领取结果未知','unknown');
    await detail(person.channel,batch,person.holder);await page.reload();
    await check(`${batch}/${person.channel} Unknown blocks repeat`,async()=>{assert.match(await page.locator('body').innerText(),/待核实/);assert.equal(await button('领取收益').count(),0)});
    await capture(`debt-${index}-${i}-unknown`);
    await outcome(batch,person.holder,person.email,'领取支付成功','paid');
   }else await outcome(batch,person.holder,person.email,'领取处理失败','failed');
   await detail(person.channel,batch,person.holder);await page.reload();
   await check(`${batch}/${person.channel} final state persists without another Claim`,async()=>{assert.match(await page.locator('body').innerText(),i===index?/已支付/:/领取失败/);assert.equal(await button('领取收益').count(),0)});
   await capture(`debt-${index}-${i}-final`);
  }
 }
 await page.goto(base+'/revenue?tab='+encodeURIComponent('到期与退出'));
 await button('固定到期日持有人快照').click();
 await button('创建到期本金偿还批次').click();
 await page.getByLabel('本批支付安排',{exact:false}).selectOption('claim');
 await page.locator('.create-form').getByRole('button',{name:'创建本金偿还批次',exact:true}).click();
 await button('查看本金批次').click(); await confirmAndFund('DST-1003');
 for(const person of people){
  await detail(person.channel,'DST-1003',person.holder);
  await check(`${person.channel} current principal source and 200000 basis`,async()=>{const text=await page.locator('body').innerText();assert.match(text,/发行企业已固定本次本金依据/);assert.match(text,/200,000/);assert.match(text,/发行企业固定债权计划与持有人快照/)});
  await capture(person.channel==='/m'?'debt-m-principal-current':'debt-v-principal-current');
  await button('领取本金').click();
  await outcome('DST-1003',person.holder,person.email,'领取支付成功','paid');
  await detail(person.channel,'DST-1003',person.holder);await page.reload();
  await check(`${person.channel} principal paid and duplicate blocked`,async()=>{assert.match(await page.locator('body').innerText(),/发行企业已记录本次本金支付/);assert.equal(await button('领取本金').count(),0)});
  await capture(person.channel==='/m'?'debt-m-principal-paid':'debt-v-principal-paid');
 }
 await issuer();
 await check('principal paid exactly 400000 without income duplication',async()=>{const s=await state();const payments=s.distributionPayments.filter(p=>p.batchId==='DST-1003');assert.equal(payments.length,2);assert.equal(payments.reduce((n,p)=>n+p.amount,0),400000);assert.equal(s.investorIncomes.filter(i=>i.batchId==='DST-1003').length,0);result.issuer=s});
 result.status='PASS';
}catch(error){result.status='FAIL';result.failure=error.stack;await capture('debt-failure');process.exitCode=1}
finally{result.chrome=browser.version();result.finished=new Date().toISOString();fs.writeFileSync(path.join(here,'debt-browser-result.json'),JSON.stringify(result,null,2));await browser.close();await host.close();console.log(JSON.stringify({status:result.status,assertions:result.assertions.length,failure:result.failure}))}
