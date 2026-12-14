import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {acceptanceSandbox} from '../src/acceptanceSandbox.ts';
import {ensureProjects,serializeIssuerState} from '../src/issuerModule01.ts';
import {transitionOffering} from '../src/offeringLifecycle.ts';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.join(root,'.candidate-cache',process.env.ROUND1_EVIDENCE||'manual-round1');
await fs.mkdir(output,{recursive:true});
const {chromium}=await import(process.env.ISSUER_PLAYWRIGHT_MODULE||'file:///C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const browser=await chromium.launch({headless:true,executablePath:process.env.ISSUER_CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const results=[],consoleErrors=[];
let siteUrl;
const html=await (await fetch('http://127.0.0.1:5195/issuer')).text();
const sha=html.match(/name="issuer-candidate-sha" content="([a-f0-9]+)"/)?.[1];
if(process.env.ISSUER_EXPECTED_SHA)assert.equal(sha,process.env.ISSUER_EXPECTED_SHA);
const click=(p,name)=>p.getByRole('button',{name,exact:true}).click();
const body=p=>p.locator('body').innerText();
function fixture(){
 const s=acceptanceSandbox();
 // A controlled analogue of the recorded OFF-3001: same missing return-basis trigger,
 // sourced from the valid standard draft. Never reads or changes the user's browser data.
 const draft=structuredClone(s.offerings.find(o=>o.id==='SBO-RE-NEXT'));
 draft.id='OFF-3001';draft.round='第 99 期';draft.name='北京朝阳住宅租金收益首期';
 draft.returnDisclosure={kind:'发行方预期年化收益率',minPercent:4.5,priceAtCalculation:draft.price,calculatedAt:'',period:'',incomeBasis:'净收益',includesAppreciation:false,calculationNotes:'',assumptions:'',feesAndTaxes:'',evidence:'',risks:draft.riskDisclosure};
 s.offerings.push(draft);return ensureProjects(s);
}
async function session(state=fixture()){
 const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});
 context.on('page',p=>{p.on('pageerror',e=>consoleErrors.push(String(e)));p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text()+' '+m.location().url);});p.on('response',r=>{if(r.status()>=400)console.log('HTTP '+r.status()+' '+r.url());});});
 const raw=serializeIssuerState(state);
 await context.addInitScript(({raw})=>{
   if(location.origin!=='http://127.0.0.1:5195'||localStorage.getItem('rwa-v11-demo-issuer-active'))return;
   localStorage.setItem('rwa-v11-demo-issuer-active','round1-isolated-test');
   localStorage.setItem('rwa-issuer-state-v4',raw);
   localStorage.setItem('rwa-v11-demo-business-date','2026-12-12');
 },{raw});
 const page=await context.newPage();page.setDefaultTimeout(10000);
 await page.goto('http://127.0.0.1:5195/issuer');
 try{await page.getByRole('button',{name:'资产与发行',exact:true}).waitFor();}catch(error){console.log('SESSION BODY '+await body(page));throw error;}
 return {context,page};
}
async function run(id,fn){
 if(process.env.ROUND1_CASES&&!process.env.ROUND1_CASES.split(',').includes(id))return;
 try{await fn();results.push({id,status:'PASS'});console.log(id+' PASS');}
 catch(error){results.push({id,status:'FAIL',error:String(error)});console.log(id+' FAIL '+error);}
}
try{
 // Produce local, visibly labelled Sandbox raster files; these are actual uploads.
 const art=await browser.newPage({viewport:{width:160,height:120}});
 await art.setContent('<html><body style="margin:0;background:#ef6b32;color:white;font:20px sans-serif">Sandbox<br>Property A</body></html>');
 const imageA=await art.screenshot();await fs.writeFile(path.join(output,'property-a.png'),imageA);
 await art.setContent('<html><body style="margin:0;background:#245c71;color:white;font:20px sans-serif">Sandbox<br>Property B</body></html>');
 const imageB=await art.screenshot();await fs.writeFile(path.join(output,'property-b.png'),imageB);await art.close();
 await run('ASSET-reference-period-images',async()=>{
   const {context,page}=await session();
   try{
    await page.goto('http://127.0.0.1:5195/assets/SBA-RE-2');await click(page,'编辑资产资料');
    await page.getByLabel('合同月租金（USDT，选填）').fill('');
    await page.getByLabel('参考月净租金（USDT）').fill('');
    await page.getByLabel('净租金参考期间').fill('');
    assert.equal(await page.getByText('净租金核对日期',{exact:true}).count(),0);
    while(await page.getByRole('button',{name:'移除',exact:true}).count())await page.getByRole('button',{name:'移除',exact:true}).first().click();
    await page.getByText('缺少房产图片；可保存草稿，补图后才能通过资料检查及新发行。',{exact:true}).waitFor();
    await click(page,'保存资产草稿');await page.goto('http://127.0.0.1:5195/assets/SBA-RE-2');await click(page,'完成资料检查');
    assert.match(await body(page),/参考月净租金/);assert.match(await body(page),/净租金参考期间/);assert.match(await body(page),/房产图片/);
    await click(page,'编辑资产资料');
    await page.getByLabel('参考月净租金（USDT）').fill('0');await page.getByLabel('净租金参考期间').fill('2026-11');
    await page.getByLabel('租金收取周期').selectOption('按季度');
    const input=page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
    await input.setInputFiles([{name:'property-a.png',mimeType:'image/png',buffer:imageA},{name:'property-b.png',mimeType:'image/png',buffer:imageB}]);
    await page.locator('.property-image-grid figure').nth(1).getByRole('button',{name:'上移',exact:true}).click();
    assert.match(await page.locator('.property-image-grid figure').first().innerText(),/封面.*property-b.png/s);
    await click(page,'保存资产草稿');await page.goto('http://127.0.0.1:5195/assets/SBA-RE-2');await click(page,'完成资料检查');
    assert.ok((await body(page)).includes('资产资料检查通过'));
    assert.ok((await body(page)).includes('USDT 0'));assert.ok((await body(page)).includes('按季度'));
    for(const cycle of ['按月','按半年','按年']){
      await click(page,'编辑资产资料');await page.getByLabel('租金收取周期').selectOption(cycle);await page.getByLabel('参考月净租金（USDT）').fill('400');
      await click(page,'保存资产草稿');await page.goto('http://127.0.0.1:5195/assets/SBA-RE-2');assert.ok((await body(page)).includes(cycle));
    }
    await page.screenshot({path:path.join(output,'asset-details-1440.png'),fullPage:true});
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')));
    assert.equal(saved.assets.find(a=>a.id==='SBA-RE-2').details.monthlyRentAmount,'');
    assert.equal(saved.instruments.find(i=>i.assetId==='SBA-RE-1').terms.frequency,'每季度');
   }finally{await context.close();}
 });
 await run('OFFERING-review-correction-declaration',async()=>{
   const {context,page}=await session();
   try{
    for(const [id,words]of [['OFF-3001',['参考月净租金','净租金参考期间','投资者分配 / 付息周期']],['SBO-DEBT-A',['底层合同原始本金','计息规则','本金偿还方式']],['SBO-EQ-NEW',['股份发行主体','表决权','股息安排']]]){
      await page.goto('http://127.0.0.1:5195/offerings/'+id);
      for(const word of words)assert.ok((await body(page)).includes(word),id+': '+word);
      assert.equal(await page.getByText('本期生命周期',{exact:true}).count(),0);
    }
    await page.goto('http://127.0.0.1:5195/offerings/OFF-3001');
    assert.ok(await page.locator('.property-image-grid img').count()>=3);
    await page.getByRole('button',{name:'查看房产大图 1',exact:true}).first().click();await page.getByRole('dialog',{name:'房产大图',exact:true}).waitFor();await click(page,'关闭大图');
    const final=page.locator('section').filter({has:page.getByRole('heading',{name:'07 企业责任声明与最终操作',exact:true})});
    assert.match(await final.innerText(),/5\/6项已通过/);
    for(const word of ['测算','期间','依据'])assert.ok((await final.innerText()).includes(word));
    await page.locator('.offering-declaration input').check();assert.equal(await page.getByRole('button',{name:'确认并发起演示发行',exact:true}).isEnabled(),false);
    await final.getByRole('button',{name:'完善回报测算及发行设置',exact:true}).click();
    await page.getByLabel('发行方预期年化回报').selectOption('未提供');await click(page,'保存修改');
    await page.getByRole('heading',{name:'Offering 详情',exact:true}).waitFor();
    assert.match(await final.innerText(),/6\/6项已通过/);
    assert.equal(await page.locator('.offering-declaration input').isChecked(),false);
    assert.equal(await page.getByRole('button',{name:'确认并发起演示发行',exact:true}).isEnabled(),false);
    for(const width of [1280,1440]){
      await page.setViewportSize({width,height:1000});await final.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'offering-final-'+width+'.png')});
      assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
    }
    await page.locator('.offering-declaration input').check();await click(page,'确认并发起演示发行');
    await page.getByRole('heading',{name:'发行进度与操作',exact:true}).waitFor();assert.ok((await body(page)).includes('已提交'));
    await page.reload();assert.ok((await body(page)).includes('发行进度与操作'));
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')));
    assert.equal(state.issuanceTasks.filter(t=>t.offeringId==='OFF-3001').length,1);
   }finally{await context.close();}
 });
 await run('PORTAL-logo-copy-real-V-tenant',async()=>{
   let s=fixture();s=transitionOffering(s,'SBO-RE-A','deadline',{reason:'Round1受控截止场景',actor:'Sandbox',at:'2026-12-12T08:00:00Z',end:'2027-03-28'}).state;
   s=transitionOffering(s,'SBO-RE-A','pause',{reason:'Round1受控暂停场景',actor:'Sandbox',at:'2026-12-12T09:00:00Z'}).state;
   const {context,page}=await session(s);
   try{
    await click(page,'投资者门户');
    assert.equal(await page.locator('.preview-mini').count(),0);assert.equal(await page.getByRole('button',{name:'打开完整预览',exact:true}).count(),0);
    await page.getByLabel('企业Logo（PNG、JPG、WebP）').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:imageA});
    await page.getByLabel('网站展示名称').fill('Round1 澄光企业投资网站');
    await page.getByLabel('企业专属URL前缀').fill('round1-chengguang');
    assert.equal(await page.getByRole('button',{name:'打开投资者网站',exact:true}).isEnabled(),false);
    await click(page,'保存配置');await page.reload();
    await page.getByRole('img',{name:'企业Logo预览',exact:true}).waitFor();
    siteUrl=await page.locator('.site-address').innerText();assert.equal(siteUrl,'http://127.0.0.1:5195/v/round1-chengguang');
    await click(page,'复制网站地址');assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),siteUrl);
    const opened=context.waitForEvent('page');await click(page,'打开投资者网站');const v=await opened;
    await v.waitForURL(siteUrl);await v.getByRole('link',{name:'Round1 澄光企业投资网站 首页',exact:true}).waitFor();
    assert.equal(await v.locator('meta[name="investor-site-app"]').getAttribute('content'),'apps/investor-portal');
    await v.getByRole('img',{name:'Round1 澄光企业投资网站 Logo',exact:true}).waitFor();
    assert.equal(await v.getByText('城市住宅收益参与计划',{exact:true}).count(),0);
    await v.goto(siteUrl+'/opportunities');
    const link=v.locator('a').filter({hasText:'Sandbox SBO-RE-A'}).first();await link.click();
    try{await v.getByRole('heading',{name:/Sandbox SBO-RE-A/}).waitFor({timeout:10000});}catch(error){console.log('V DETAIL '+v.url()+' '+await body(v));throw error;}
    assert.match(await body(v),/2027-03-28/);assert.ok((await body(v)).includes('暂停'));
    assert.ok(await v.locator('.asset-visual img').count()>0);
    await v.screenshot({path:path.join(output,'actual-V-project-1440.png'),fullPage:true});
    await v.goto('http://127.0.0.1:5195/v/other-unconfigured-tenant');await v.getByRole('heading',{name:'企业网站暂不可访问',exact:true}).waitFor();
    assert.equal(await v.locator('.offering-card').count(),0);
    await page.getByLabel('网站展示名称').fill('未保存名称');await click(page,'取消修改');assert.equal(await page.getByLabel('网站展示名称').inputValue(),'Round1 澄光企业投资网站');
    await page.getByLabel('企业专属URL前缀').fill('admin');assert.equal(await page.getByRole('button',{name:'保存配置',exact:true}).isEnabled(),false);await click(page,'取消修改');
    await click(page,'移除Logo');await click(page,'保存配置');assert.equal(await page.getByRole('img',{name:'企业Logo预览',exact:true}).count(),0);
   }finally{await context.close();}
 });
 await run('CONSOLE',async()=>assert.deepEqual(consoleErrors,[]));
}finally{
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({at:new Date().toISOString(),sha,origin:'http://127.0.0.1:5195/',siteUrl,results,consoleErrors,scope:'independent browser contexts; controlled standard fixture analogue; user storage untouched'},null,2));
 await browser.close();
}
if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
