import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {startTestCenter} from './s07-host.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../..'),out=path.join(here,'evidence/S07');
const {chromium}=createRequire(import.meta.url)('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const source=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json')));
const final=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06/evidence/final-20261205/debt-browser-result.json')));
const result={started:new Date().toISOString(),issuerHead:execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim(),vmHead:execFileSync('git',['-C',path.resolve(root,'../s07-vm-ux-final'),'rev-parse','HEAD'],{encoding:'utf8'}).trim(),pages:[],checks:[],pageErrors:[],consoleErrors:[],httpErrors:[],failedRequests:[]};
const host=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:path.resolve(root,'../s07-vm-ux-final/apps/investor-portal/dist')});
const base=host.scenes.find(s=>s.kind==='debt').origin;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(10000);page.on('dialog',d=>d.accept());
page.on('pageerror',e=>result.pageErrors.push({route:new URL(page.url()).pathname,error:e.message}));
page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push({route:new URL(page.url()).pathname,error:m.text().replaceAll(base,'{local}')})});
page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({route:new URL(r.url()).pathname,status:r.status()})});
page.on('requestfailed',r=>result.failedRequests.push({route:new URL(r.url()).pathname,error:r.failure()?.errorText}));
let serial=0;
async function capture(name,route,side='Issuer',size=1440){
 if(route)await page.goto(base+route);
 await page.setViewportSize({width:size,height:size===1280?800:size===1920?1080:900});
 await page.waitForTimeout(100);
 const data=await page.evaluate(()=>({
  title:document.querySelector('main h1,.page-title,h1')?.textContent||document.title,
  text:document.body.innerText,width:innerWidth,scroll:document.documentElement.scrollWidth,
  overflows:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&getComputedStyle(e).position!=='fixed'&&!e.closest('.table-scroll, .table-wrap, .data-table-wrap')}).slice(0,8).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent?.slice(0,60)})),
  links:[...document.querySelectorAll('a[href]')].map(e=>e.getAttribute('href')).filter(Boolean)
 }));
 const screenshot=`${String(++serial).padStart(3,'0')}-${name}-${size}.png`;
 await page.screenshot({path:path.join(out,screenshot),fullPage:true});
 const row={side,version:'V1.1',name,route:new URL(page.url()).pathname+new URL(page.url()).search,size,screenshot,...data,pass:data.scroll<=size};
 result.pages.push(row);console.log(`${row.pass?'PASS':'LAYOUT'} ${side} ${name} ${size}`);
 return row;
}
async function login(channel,email){
 const dest=channel+'/investments?tab=holdings';
 await page.goto(base+channel+'/account?from='+encodeURIComponent(dest));
 await page.getByLabel('邮箱地址',{exact:true}).fill(email);
 await page.getByRole('button',{name:'获取验证码',exact:true}).click();
 await page.getByLabel('六位验证码',{exact:true}).fill('246810');
 await page.getByRole('checkbox',{name:'首次建号时确认已查看必要协议与隐私政策',exact:true}).check();
 await page.getByRole('button',{name:'验证并登录',exact:true}).click();
 await page.waitForURL(base+dest);
 result.checks.push({side:channel,case:'email login returns to original investment page',pass:true});
}
try{
 const local=[['rwa-issuer-state-v4',JSON.stringify(final.issuer)],...Object.entries(source.business).filter(([k])=>k.startsWith('rwa-mock-order:')||['rwa-v11-joint-listings','rwa-v11-joint-applications'].includes(k)).map(([k,v])=>[k,JSON.stringify(v)])];
 const seedFile=path.join(out,'page-precondition.tmp');fs.writeFileSync(seedFile,JSON.stringify({version:1,local,session:[]}));
 await page.goto(base+'/test-console?session='+host.token);
 await page.locator('#import-file').setInputFiles(seedFile);await page.getByText(/已导入 \d+ 个状态键/).waitFor();
 await page.locator('#enable').click();fs.unlinkSync(seedFile);
 await page.goto(base+'/revenue');await page.waitForFunction(()=>localStorage.getItem('rwa-v11-joint-history-status')!==null);
 const issuerTabs=[['dashboard',''],['assets','资产管理'],['assets','权益结构'],['assets','发行管理'],['portal',''],['investors','投资者管理'],['investors','认购订单'],['investors','持有人管理'],['funds','收款与对账'],['funds','退款与异常'],['funds','募集款结算'],['token','合约管理'],['token','Token 操作'],['token','链上记录与对账'],['revenue','存续管理'],['revenue','收益分配'],['revenue','到期与退出'],['reports','业务报表'],['reports','操作记录'],['company','企业资料与 KYB'],['company','钱包管理'],['company','套餐订阅']];
 for(const [module,tab] of issuerTabs)await capture('issuer-'+module+'-'+(tab||'home'),'/'+module+(tab?'?tab='+encodeURIComponent(tab):''));
 const s=final.issuer;
 for(const [type,id] of [['assets',s.assets[0].id],['instruments',s.instruments[0].id],['offerings',s.offerings[0].id],['issuance-readiness',s.offerings[0].id]])await capture('issuer-'+type+'-detail','/'+type+'/'+id);
 await page.goto(base+'/assets');
 const create=page.getByRole('button',{name:'创建资产',exact:true});
 if(await create.count()){await create.click();await capture('issuer-asset-editor',null);await page.goto(base+'/assets');}
 for(const [channel,email,side,holder] of [['/v/dubai-debt-b','alice.debt@example.test','V','HOL-3002'],['/m','carol.debt@example.test','M','HOL-3001']]){
  await capture(side+'-login',channel+'/account',side);await login(channel,email);
  const order=Object.values(source.business).find(o=>o?.channelPath===channel&&o?.requestId);
  const routes=[['home',''],['opportunities','/opportunities'],['company','/issuers/dubai-debt-b'],['debt-detail','/opportunities/dubai-debt-b--OFF-3001'],
   ['account','/account'],['profile','/account/profile'],['kyc','/account/kyc'],['wallets','/account/wallets'],['security','/account/security'],['tickets','/account/tickets'],
   ['orders','/investments'],['holdings','/investments?tab=holdings'],['returns','/investments?tab=returns'],
   ['order-detail','/investments/orders/'+encodeURIComponent(order.id)],['holding-detail','/investments/holdings/'+encodeURIComponent(order.id)],
   ['interest','/investments/returns/'+encodeURIComponent('joint-claim:DST-1001:'+holder)],['principal','/investments/returns/'+encodeURIComponent('joint-claim:DST-1003:'+holder)],
   ['support','/support'],['messages','/messages'],['disclosures','/disclosures'],['document','/disclosures/dubai-debt-b--OFF-3001/0'],['terms','/terms'],['privacy','/privacy'],
   ['unauthorized','/investments/orders/not-owned']];
  for(const [name,suffix] of routes){
   const row=await capture(side+'-'+name,channel+suffix,side);
   if(['messages','disclosures','tickets'].includes(name)){
    const pattern=name==='messages'?/\/messages\/.+/:name==='tickets'?/\/account\/tickets\/.+/:/\/disclosures\/announcements\/.+/;
    const link=row.links.find(l=>pattern.test(l));if(link)await capture(side+'-'+name+'-detail',link,side);
   }
  }
  await page.goto(base+channel+'/opportunities');
  await page.getByLabel('搜索项目或资产',{exact:true}).fill('不存在的项目S07');
  assert.match(await page.locator('body').innerText(),/没有符合条件/);await capture(side+'-no-results',null,side);
  await page.getByRole('button',{name:'清空筛选',exact:true}).first().click();assert.match(await page.locator('body').innerText(),/Dubai/);
  result.checks.push({side,case:'search no results and clear filters',pass:true});
  await page.goto(base+channel+'/support');await page.getByRole('button',{name:'提交工单',exact:true}).click();
  assert.ok(await page.locator('[role=alert]').count());await capture(side+'-support-validation',null,side);
  await page.getByLabel('问题描述',{exact:true}).fill('S07 页面验收：核对原订单展示及进度说明。');
  await page.getByRole('button',{name:'提交工单',exact:true}).click();
  await page.waitForURL(/\/account\/tickets\//);await capture(side+'-ticket-detail',null,side);
  await page.getByLabel('回复或补件说明',{exact:true}).fill('已核对页面，请继续按原业务记录处理。');
  await page.getByRole('button',{name:'提交回复',exact:true}).click();
  await page.reload();assert.match(await page.locator('body').innerText(),/已核对页面/);
  result.checks.push({side,case:'ticket validation, submit, reply and reload',pass:true});
  for(const name of ['home','debt-detail','principal','order-detail','wallets']){
   const suffix=routes.find(r=>r[0]===name)[1];for(const width of [1280,1920])await capture(side+'-'+name,channel+suffix,side,width);
  }
 }
 // Public residential and future-template pages run without the isolated joint state.
 await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
 await page.reload();
 for(const channel of ['/v/harbor','/m']){
  for(const [name,suffix] of [['residential','/opportunities/residence-01'],...['quote','documents','payment','progress'].map(step=>['subscribe-'+step,'/subscribe/residence-01/'+step])])await capture((channel==='/m'?'M':'V')+'-'+name,channel+suffix,channel==='/m'?'M':'V');
 }
 for(const [channel,id] of [['/v/harbor','office-preview'],['/v/harbor','retail-preview'],['/v/harbor','industrial-preview'],['/v/cedar','equity-01']])await capture('V-preview-'+id,channel+'/opportunities/'+id,'V');
 for(const route of ['/assets','/issuance-readiness/'+s.offerings[0].id,'/revenue?tab='+encodeURIComponent('到期与退出')])for(const width of [1280,1920])await capture('issuer-core-'+route.split('/')[1].split('?')[0],route,'Issuer',width);
 result.status=result.pageErrors.length||result.pages.some(p=>!p.pass)?'FAIL':'PASS';
}catch(e){result.status='FAIL';result.failure=e.stack;await capture('runner-failure',null);}
finally{result.finished=new Date().toISOString();result.chrome=browser.version();fs.writeFileSync(path.join(out,'pages-browser.json'),JSON.stringify(result,null,2));await browser.close();await host.close();console.log(JSON.stringify({status:result.status,pages:result.pages.length,checks:result.checks,failure:result.failure}));if(result.status!=='PASS')process.exitCode=1;}
