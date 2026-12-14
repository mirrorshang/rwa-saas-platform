import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {acceptanceSandbox} from '../src/acceptanceSandbox.ts';
import {ensureProjects,serializeIssuerState,parseIssuerState} from '../src/issuerModule01.ts';
import {emptyState} from '../src/data.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'.candidate-cache',process.env.REVIEW_UI_EVIDENCE||'offering-review-ui');
await fs.mkdir(output,{recursive:true});
const s=acceptanceSandbox(),draft=structuredClone(s.offerings.find(o=>o.id==='SBO-RE-NEXT'));
Object.assign(draft,{id:'OFF-UI-REVIEW',round:'第 99 期',name:'Sandbox 发行复核精简测试',returnDisclosure:{kind:'发行方预期年化收益率',minPercent:4.5,priceAtCalculation:draft.price,calculatedAt:'',period:'',incomeBasis:'净收益',includesAppreciation:false,calculationNotes:'',assumptions:'',feesAndTaxes:'',evidence:'',risks:draft.riskDisclosure}});
s.offerings.push(draft);
const raw=serializeIssuerState(ensureProjects(s));assert.equal(parseIssuerState(raw,'v4',emptyState).source,'v4');
const {chromium}=await import(process.env.ISSUER_PLAYWRIGHT_MODULE||'file:///C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(({raw})=>{if(localStorage.getItem('rwa-v11-demo-issuer-active'))return;localStorage.setItem('rwa-v11-demo-issuer-active','offering-ui-isolated');localStorage.setItem('rwa-issuer-state-v4',raw);localStorage.setItem('rwa-v11-demo-business-date','2026-12-12');},{raw});
const page=await context.newPage();page.setDefaultTimeout(10000);
const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const cases=[];
const click=name=>page.getByRole('button',{name,exact:true}).click();
const run=async(id,fn)=>{try{await fn();cases.push({id,status:'PASS'});console.log(id+' PASS');}catch(error){cases.push({id,status:'FAIL',error:String(error)});console.log(id+' FAIL '+error);}};
let sha;
try{
 await page.goto('http://127.0.0.1:5195/offerings/OFF-UI-REVIEW');
 await page.getByRole('heading',{name:'Offering 详情',exact:true}).waitFor();
 sha=await page.locator('meta[name="issuer-candidate-sha"]').getAttribute('content');
 if(process.env.ISSUER_EXPECTED_SHA)assert.equal(sha,process.env.ISSUER_EXPECTED_SHA);
 await run('summary-and-two-widths',async()=>{
  assert.equal(await page.locator('.offering-cover img').count(),1);
  assert.equal(await page.locator('.property-image-grid').count(),0);
  assert.equal(await page.locator('.offering-review-panel').count(),0);
  assert.equal(await page.getByRole('button',{name:'查看投资者公开资料',exact:true}).count(),1);
  assert.equal(await page.getByText('平台执行服务状态',{exact:true}).count(),0);
  for(const width of [1280,1440]){
   await page.setViewportSize({width,height:1000});
   await page.locator('.offering-associations').scrollIntoViewIfNeeded();
   assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
   const field=page.locator('.offering-review-fields > div').first();
   assert.ok((await field.locator('dd').boundingBox()).y>(await field.locator('dt').boundingBox()).y);
   const typography=await page.evaluate(()=>{
    const style=selector=>{const s=getComputedStyle(document.querySelector(selector));return {size:s.fontSize,family:s.fontFamily};};
    return {label:style('.offering-review-fields dt'),value:style('.offering-review-fields dd'),standardLabel:style('.detail-grid small'),standardValue:style('.detail-grid b'),title:style('.offering-association-content h4'),action:style('.offering-reference-action'),standardAction:style('.offering-public-entry .btn')};
   });
   assert.deepEqual(typography.label,typography.standardLabel);
   assert.deepEqual(typography.value,typography.standardValue);
   assert.deepEqual(typography.title,typography.standardValue);
   assert.deepEqual(typography.action,typography.standardAction);
   const buttons=await page.locator('.offering-reference-action').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().bottom));
   assert.ok(Math.abs(buttons[0]-buttons[1])<1,'summary actions align along the same baseline');
   assert.ok((await page.locator('.offering-cover').boundingBox()).height<=80,'cover stays a compact thumbnail');
   await page.screenshot({path:path.join(output,'summary-'+width+'.png')});
  }
 });
 await run('versioned-drawers-public-permission',async()=>{
  await click('查看本期引用的资产资料');const asset=page.getByRole('dialog',{name:'本期引用的资产资料',exact:true});
  await asset.waitFor();assert.ok((await asset.innerText()).includes('参考月净租金'));assert.equal(await asset.locator('.property-image-grid img').count(),3);
  await asset.getByRole('button',{name:'查看房产大图 1',exact:true}).click();await page.getByRole('dialog',{name:'房产大图',exact:true}).waitFor();await click('关闭大图');
  await page.screenshot({path:path.join(output,'asset-drawer-1440.png')});
  await click('关闭资料');assert.equal(await page.getByRole('button',{name:'查看本期引用的资产资料',exact:true}).evaluate(e=>document.activeElement===e),true);
  await click('查看本期引用的权益条款');await page.getByRole('dialog',{name:'本期引用的权益条款',exact:true}).waitFor();await page.keyboard.press('Escape');
  await click('查看投资者公开资料');const preview=page.getByRole('dialog',{name:'投资者公开资料',exact:true});await preview.waitFor();
  assert.equal(await preview.getByText('Sandbox-权属证明-SBA-RE-1-F-0.pdf',{exact:true}).count(),0);
  assert.ok((await preview.innerText()).includes('主要投资风险'));await click('关闭资料');
  await page.goto('http://127.0.0.1:5195/offerings/SBO-RE-A');await click('查看本期引用的资产资料');
  assert.ok((await page.getByRole('dialog',{name:'本期引用的资产资料',exact:true}).innerText()).includes('已发布固定快照'));await click('关闭资料');
 });
 await run('capital-blockers-specific-actions',async()=>{
  await page.goto('http://127.0.0.1:5195/offerings/SBO-EQ-DRAFT');
  const issue=page.locator('.offering-check-issue');
  assert.equal(await issue.locator('li').count(),2);
  assert.equal(await page.getByRole('button',{name:'完善回报测算',exact:true}).count(),0);
  await issue.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'capital-blockers-1440.png')});
  await click('核对股本及引用版本');await page.getByRole('heading',{name:'资产详情',exact:true}).waitFor();
  await page.goto('http://127.0.0.1:5195/offerings/SBO-EQ-DRAFT');
  await click('查看关联发行');assert.equal(new URL(page.url()).searchParams.get('instrument'),'SBI-SBA-EQ-1');
 });
 await run('single-checklist-correct-return-and-declaration',async()=>{
  await page.goto('http://127.0.0.1:5195/offerings/OFF-UI-REVIEW');
  const checks=page.locator('#offering-condition-checks');assert.equal(await checks.count(),1);
  assert.match(await checks.innerText(),/5\/6项已通过/);
  assert.equal(await page.locator('.offering-passed').getAttribute('open'),null);
  const final=page.locator('section').filter({has:page.getByRole('heading',{name:'06 企业责任声明与最终操作',exact:true})});
  assert.equal(await final.locator('.offering-check-issue').count(),0);
  await final.getByRole('button',{name:'查看并处理',exact:true}).click();
  await page.locator('.offering-declaration input').check();assert.equal(await page.getByRole('button',{name:'确认并发起演示发行',exact:true}).isEnabled(),false);
  await click('完善回报测算');await page.getByLabel('发行方预期年化回报').selectOption('未提供');await click('保存修改');
  await page.getByRole('heading',{name:'Offering 详情',exact:true}).waitFor();
  assert.match(await checks.innerText(),/6\/6项已通过/);assert.equal(await page.locator('.offering-declaration input').isChecked(),false);
  await page.setViewportSize({width:1280,height:1000});await checks.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'checks-final-1280.png')});
 });
 await run('console',async()=>assert.deepEqual(errors,[]));
}finally{await fs.writeFile(path.join(output,'results.json'),JSON.stringify({at:new Date().toISOString(),sha,cases,errors,scope:'fresh isolated browser, controlled fixture; user storage not accessed'},null,2));await browser.close();}
if(cases.some(c=>c.status==='FAIL'))process.exitCode=1;
