import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'file:///C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {finalFulfillmentScenarios} from '../src/finalFulfillmentScenarios.ts';
import {tokenProductDemo} from '../src/tokenDemoData.ts';
import {TOKEN_DEMO_KEY} from '../src/tokenDemoData.ts';
import {tokenTransactions,tokenContractInventory} from '../src/tokenManagementQuery.ts';
import {fulfillmentTasks} from '../src/projectFulfillment.ts';
import {batchOperationView} from '../src/distributionOperations.ts';
import {serializeIssuerState} from '../src/issuerModule01.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=process.env.INTEGRATION_EVIDENCE_DIR||path.resolve(root,'../../docs/V1.1/FRONTEND-REMEDIATION/ISSUER-V11-073-075-INTEGRATION-EVIDENCE');
await fs.mkdir(out,{recursive:true});
const origin=process.env.ISSUER_TEST_ORIGIN||'http://127.0.0.1:5198';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
const page=await context.newPage();page.setDefaultTimeout(9000);
const cases=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));
const go=p=>page.goto(origin+p);
const click=name=>page.getByRole('button',{name,exact:true}).click();
const text=()=>page.locator('main').innerText();
const s=finalFulfillmentScenarios(),paid=s.distributions.find(b=>b.offeringId==='PFO-PAID'),open=s.distributions.find(b=>b.offeringId==='PFO-OPEN');
const group=tokenContractInventory(s).find(c=>c.offerings.some(o=>o.id==='PFO-MONTH'));
const project=(id,section='fulfillment')=>go('/revenue?tab=项目运营&offering='+id+'&section='+section+'&piScenario=normal');
const batch=id=>go('/revenue?tab=分配记录&record=distribution-detail&id='+id+'&piScenario=normal');
const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('rwa-pi-final-v2:')).sort()));
let baseline;
await context.addInitScript(raw=>{if(!localStorage.getItem('integration-original-marker')){localStorage.setItem('integration-original-marker','preserve');localStorage.setItem('rwa-issuer-state-v4',raw);localStorage.setItem('rwa-v11-demo-issuer-active','integration-original');localStorage.setItem('rwa-v11-demo-business-date','2026-12-14');}},serializeIssuerState(tokenProductDemo()));
const run=async(id,fn)=>{try{await fn();cases.push({id,status:'PASS'});console.log(id+' PASS');}catch(e){cases.push({id,status:'FAIL',error:String(e)});console.log(id+' FAIL '+String(e));await page.screenshot({path:path.join(out,id+'-failure.jpg'),fullPage:true});}};
try{
await run('J01-rights-contract-to-correct-project',async()=>{
 await go('/token?tab=合约管理&record=contract-detail&id='+encodeURIComponent(group.id)+'&piScenario=normal');
 await page.getByRole('heading',{name:'认购合约',exact:true}).waitFor();
 baseline=await snapshot();
 const row=page.locator('tbody tr').filter({hasText:'PFO-MONTH'});
 // The original row displays the legal project name; the contract contains one associated offering.
 const actual=await row.count()?row:page.locator('tbody tr').first();
 await actual.getByText('合约信息',{exact:true}).click();await actual.getByRole('button',{name:'项目运营',exact:true}).click();
 await page.locator('.po-page').waitFor();assert.equal(new URL(page.url()).searchParams.get('offering'),'PFO-MONTH');
 assert.equal(new URL(page.url()).searchParams.get('piScenario'),'normal');
 await page.reload();assert.ok((await text()).includes('PFO-MONTH'));
 await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(100);await page.screenshot({path:path.join(out,'project-overview-1440.jpg'),fullPage:false});
});
await run('J02-materials-token-back-refresh',async()=>{
 await project('PFO-MONTH','materials');await click('查看关联Token合约');
 assert.equal(new URL(page.url()).searchParams.get('id'),group.id);
 await page.getByRole('heading',{name:'认购合约',exact:true}).waitFor();await page.goBack();
 assert.equal(new URL(page.url()).searchParams.get('offering'),'PFO-MONTH');
 assert.equal(new URL(page.url()).searchParams.get('section'),'materials');await page.reload();assert.ok((await text()).includes('本期固定档案'));
});
await run('J03-fulfillment-batch-token-original-batch',async()=>{
 await project('PFO-PAID');await click('查看批次');assert.equal(new URL(page.url()).searchParams.get('id'),paid.id);
 const paymentIds=s.distributionPayments.filter(p=>p.batchId===paid.id).map(p=>p.id);
 const transaction=tokenTransactions(s).find(t=>t.sourceRefs.some(id=>paymentIds.includes(id)));
 assert.ok(transaction);await page.getByRole('button',{name:'查看关联Token交易 · '+transaction.type+' · '+transaction.id,exact:true}).first().click();
 assert.equal(new URL(page.url()).searchParams.get('id'),transaction.id);
 await page.getByRole('button',{name:'分配批次',exact:true}).click();
 assert.equal(new URL(page.url()).searchParams.get('id'),paid.id);
 await page.reload();assert.ok((await text()).includes('01 分配概况'));
 await page.getByRole('button',{name:/查看关联Token交易/}).first().scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'batch-token-links-1440.jpg'),fullPage:false});
});
await run('J04-open-unclaimed-no-enterprise-todo-actual-money',async()=>{
 const v=batchOperationView(s,open);assert.equal(v.complete,true);assert.equal(v.paid,40);assert.equal(v.unpaid,40);
 assert.equal(fulfillmentTasks(s).some(t=>t.batchId===open.id&&!t.complete&&!t.future),false);
 await batch(open.id);let t=await text();assert.ok(t.includes('企业本批次分配操作已完成'));
 await page.getByText('实际资金支付与领取结果',{exact:true}).click();t=await text();assert.match(t,/实际已付[\s\S]*40 USDT/);assert.match(t,/实际未付[\s\S]*40 USDT/);
 await page.screenshot({path:path.join(out,'open-actual-paid-unpaid-1440.jpg'),fullPage:false});
});
await run('J05-unconfirmed-payment-not-chain-success',async()=>{
 await batch(paid.id);await page.getByRole('button',{name:/查看关联Token交易/}).first().click();const t=await text();
 assert.match(await page.locator('.token-section-heading .token-status').innerText(),/核实/);assert.ok(t.includes('仅有支付业务回执，链上来源缺失'));
});
await run('J06-two-demos-same-session-original-storage-protected',async()=>{
 await go('/token?tab=合约管理&tokenDemo=normal');await page.getByText('Token 产品演示 · 完整正常场景',{exact:true}).waitFor();
 assert.equal(await page.locator('.po-page').count(),0);assert.deepEqual(await snapshot(),baseline);
 await project('PFO-MONTH');await page.locator('.po-page').waitFor();
 await page.getByLabel('演示业务日期',{exact:true}).fill('2026-12-31');await page.waitForTimeout(120);
 assert.deepEqual(await snapshot(),baseline);assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),TOKEN_DEMO_KEY),null);
 await go('/token?tab=交易记录&tokenDemo=exceptions');await page.getByText('Token 产品演示 · 独立异常案例',{exact:true}).waitFor();
 assert.deepEqual(await snapshot(),baseline);
 await go('/revenue?tab=项目运营&piScenario=exception');await page.locator('.po-page').waitFor();
 assert.deepEqual(await snapshot(),baseline);
 await page.getByRole('link',{name:'退出投后演示',exact:true}).click();
 assert.equal(new URL(page.url()).searchParams.get('piScenario'),null);
 assert.equal(await page.getByText('投后专项测试环境 · 独立演示数据',{exact:false}).count(),0);
 assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),TOKEN_DEMO_KEY),null);
});
await run('J07-shared-dividend-same-hash-no-duplicate',async()=>{
 const demo=tokenProductDemo(),txs=tokenTransactions(demo);
 assert.equal(new Set(txs.map(t=>t.id)).size,txs.length);
 const dividends=txs.filter(t=>t.type==='股息支付');assert.ok(dividends.length);
 const d=dividends.find(t=>t.offeringIds.length>1);assert.ok(d);
 const eventKeys=d.events.map(e=>[e.source,e.sourceId,e.logIndex].join(':'));assert.equal(new Set(eventKeys).size,eventKeys.length);
 await go('/token?tab=交易记录&record=token-transaction-detail&id='+encodeURIComponent(d.id)+'&tokenDemo=normal');
 assert.ok((await text()).includes('股息支付'));assert.ok((await page.locator('.token-metrics').innerText()).includes('130 USDT'));assert.equal(await page.locator('.token-result').count(),3);
 await page.screenshot({path:path.join(out,'shared-dividend-events-1440.jpg'),fullPage:false});
});
await run('J08-browser-errors',async()=>assert.deepEqual(errors,[]));
}finally{await fs.writeFile(path.join(out,'joint-browser.json'),JSON.stringify({origin,cases,errors},null,2));await browser.close();}
if(cases.some(c=>c.status==='FAIL'))process.exitCode=1;