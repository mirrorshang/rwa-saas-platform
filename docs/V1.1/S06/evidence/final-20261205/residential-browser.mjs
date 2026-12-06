import fs from 'node:fs';
if(!process.env.ISSUER_SOURCE_SHA)throw Error('ISSUER_SOURCE_SHA required');
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startTestCenter} from '../../../S06-A/s06a-test-host.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../../..');
const require=createRequire(import.meta.url);
const {chromium}=require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const history=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06/evidence/S06/combined-session.json'),'utf8'));
const result={head:process.env.ISSUER_SOURCE_SHA,vmHead:'30e3468ab19a1f709dc128f2b8246dce53865a42',started:new Date().toISOString(),actions:[],assertions:[],errors:[],consoleErrors:[],failedRequests:[],httpErrors:[]};
const host=await startTestCenter({enabled:true,issuerDist:path.join(here,'build/issuer'),vmDist:path.join(here,'build/vm')});
const base=host.scenes.find(scene=>scene.kind==='residential').origin;
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
const page=await context.newPage();
page.setDefaultTimeout(10000);
page.on('dialog',dialog=>dialog.accept());
page.on('pageerror',error=>result.errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')result.consoleErrors.push(message.text())});
page.on('requestfailed',request=>result.failedRequests.push({path:new URL(request.url()).pathname,error:request.failure()?.errorText}));
page.on('response',response=>{if(response.status()>=400)result.httpErrors.push({path:new URL(response.url()).pathname,status:response.status()})});
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')));
async function capture(name){
  await page.screenshot({path:path.join(here,name+'.png'),fullPage:true});
  const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(layout.scroll<=layout.width,`${name}: horizontal overflow`);
  result.actions.push({name,url:new URL(page.url()).pathname+new URL(page.url()).search,text:await page.locator('body').innerText(),layout});
}
async function run(command,index){
  const target=command.op.startsWith('frame')?page.frameLocator('#center-module'):page;
  const exact=command.exact!==false;
  if(command.op==='goto')await page.goto(command.url.replace('{residential}',base));
  else if(['role','frameRole'].includes(command.op))await target.getByRole(command.role,{name:command.name,exact}).click();
  else if(['fill','frameFill'].includes(command.op))await target.getByLabel(command.label,{exact}).fill(command.value);
  else if(command.op==='select')await target.getByLabel(command.label,{exact}).selectOption(command.value);
  else if(['click','frameClick'].includes(command.op))await target.locator(command.selector).click();
  else if(command.op==='check')await target.getByRole('checkbox',{name:command.name,exact}).check();
  else if(command.op==='checkall'){for(const check of await page.locator('input[type=checkbox]:visible').all())await check.check();}
  else if(command.op==='wait')await page.waitForTimeout(command.ms);
  else if(command.op==='screenshot')return;
  else throw Error('Unsupported '+command.op);
  await page.waitForTimeout(150);
  result.actions.push({index,command,url:new URL(page.url()).pathname,text:await page.locator('body').innerText()});
}
async function check(name,fn){await fn();result.assertions.push({name,pass:true});console.log('PASS '+name);}
try{
  await page.goto(base+'/test-console?session='+host.token);
  await page.locator('#import-file').setInputFiles(path.join(root,'docs/V1.1/S06/evidence/S06/residential-export.json'));
  await page.getByText(/已导入 \d+ 个状态键/).waitFor();
  await page.locator('#enable').click();
  for(const index of [9,10,11,13,17,28])await run(history.actions[index].command,index);
  await page.goto(base+'/test-console');
  for(let index=47;index<=128;index++){
    const action=history.actions[index];
    if(action.command&&action.step!=='error')await run(action.command,index);
  }
  await check('two delivered residential orders and two holders',async()=>{
    const current=await state();
    assert.equal(current.orders.filter(order=>order.status==='已完成').length,2);
    assert.equal(current.holders.length,2);
  });
  for(let index=140;index<=192;index++){
    const action=history.actions[index];
    if(action.command&&action.step!=='error')await run(action.command,index);
  }
  const detail=(channel,holder)=>base+channel+'/investments/returns/'+encodeURIComponent('joint-claim:DST-1001:'+holder);
  const issuer=base+'/revenue?tab='+encodeURIComponent('收益分配');
  const consoleUrl=base+'/test-console';
  async function outcome(account,label){
    await page.goto(issuer);
    const holderId=account.startsWith('alice')?'HOL-3001':'HOL-3002';
    await page.waitForFunction(holder=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributions[0].items.find(row=>row.holderId===holder)?.claimRequestId,holderId);
    await page.goto(consoleUrl);
    await page.locator('#claims .card').filter({hasText:account}).getByRole('button',{name:label,exact:true}).click();
    await page.goto(issuer);
    await page.waitForFunction(({holderId,expected})=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributions[0].items.find(row=>row.holderId===holderId)?.claimState===expected,{holderId,expected:label==='领取结果未知'?'unknown':'paid'});
    await page.waitForTimeout(300);
  }
  await check('funded historical residential split 1000 U each',async()=>{
    const current=await state();
    const batch=current.distributions.find(row=>row.id==='DST-1001');
    assert.equal(batch.gross,2000);
    assert.equal(batch.fundingStatus,'已备付');
    assert.deepEqual(batch.items.map(row=>row.amount),[1000,1000]);
  });
  await outcome('alice.residential@example.test','领取结果未知');
  await page.goto(detail('/v/dubai-property-a','HOL-3001'));
  await check('V Unknown blocks another Claim',async()=>{
    await page.getByText('待核实',{exact:true}).first().waitFor();
    assert.match(await page.locator('body').innerText(),/待核实/);
    assert.equal(await page.getByRole('button',{name:'领取收益',exact:true}).count(),0);
  });
  await capture('residential-v-unknown');
  await outcome('alice.residential@example.test','领取支付成功');
  await page.goto(detail('/v/dubai-property-a','HOL-3001'));
  await page.reload();
  await check('V paid persists and blocks another Claim',async()=>{
    assert.match(await page.locator('body').innerText(),/已支付/);
    assert.equal(await page.getByRole('button',{name:'领取收益',exact:true}).count(),0);
  });
  await capture('residential-v-paid');
  await page.goto(detail('/m','HOL-3002'));
  await page.getByRole('button',{name:'领取收益',exact:true}).click();
  await check('M processing blocks another Claim',async()=>{
    assert.equal(await page.getByRole('button',{name:'领取收益',exact:true}).count(),0);
  });
  await outcome('carol.residential@example.test','领取支付成功');
  await page.goto(detail('/m','HOL-3002'));
  await page.reload();
  await check('M paid persists and blocks another Claim',async()=>{
    assert.match(await page.locator('body').innerText(),/已支付/);
    assert.equal(await page.getByRole('button',{name:'领取收益',exact:true}).count(),0);
  });
  await capture('residential-m-paid');
  await page.goto(issuer);
  await page.getByText('DST-1001',{exact:true}).click();
  await capture('residential-issuer-reconciled');
  await check('two unique payments, two incomes, sum 2000, reload stable',async()=>{
    const before=await state();
    const payments=before.distributionPayments.filter(row=>row.batchId==='DST-1001');
    assert.equal(payments.length,2);
    assert.equal(new Set(payments.map(row=>row.intentId)).size,2);
    assert.equal(payments.reduce((total,row)=>total+row.amount,0),2000);
    assert.equal(before.investorIncomes.length,2);
    await page.reload();
    assert.deepEqual((await state()).distributionPayments,before.distributionPayments);
    result.issuer=await state();
  });
  result.status='PASS';
}catch(error){
  result.status='FAIL';
  result.failure=error.stack;
  await capture('residential-failure');
  process.exitCode=1;
}finally{
  result.finished=new Date().toISOString();
  result.chrome=browser.version();
  fs.writeFileSync(path.join(here,'residential-browser-result.json'),JSON.stringify(result,null,2));
  await browser.close();
  await host.close();
  console.log(JSON.stringify({status:result.status,assertions:result.assertions,failure:result.failure}));
}
