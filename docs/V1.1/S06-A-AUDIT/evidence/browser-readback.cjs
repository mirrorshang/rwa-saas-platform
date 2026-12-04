const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const out=__dirname,root=path.resolve(out,'../../../..');
(async()=>{
 const {startTestCenter}=await import(pathToFileURL(path.join(root,'docs/V1.1/S06-A/s06a-test-host.mjs')).href);
 const host=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:'C:/Users/82623/.codex/worktrees/s05-vm-audit/RWA SAAS/.audit-build/vm',debtPort:60196});
 const context=await chromium.launchPersistentContext(path.join(out,'private-profile-copy'),{channel:'chrome',headless:true,viewport:{width:1440,height:1000}});
 const page=await context.newPage(), log={chrome:context.browser().version(),scenes:host.scenes,mode:'independent-render-readback-and-residential-smoke',steps:[],console:[],pageErrors:[],requestFailures:[]};
 page.on('console',m=>{if(m.type()==='error')log.console.push(m.text());});page.on('pageerror',e=>log.pageErrors.push(e.message));page.on('requestfailed',r=>log.requestFailures.push({url:r.url(),error:r.failure()?.errorText}));
 const debt=host.scenes.find(s=>s.kind==='debt').origin,residential=host.scenes.find(s=>s.kind==='residential').origin;
 const save=()=>fs.writeFileSync(path.join(out,'browser-readback.json'),JSON.stringify(log,null,2));
 const snap=async(name)=>{await page.screenshot({path:path.join(out,name+'.png'),fullPage:true});log.steps.push({name,url:page.url(),body:await page.locator('body').innerText()});save();};
 try {
  await page.goto(debt+'/test-console?session='+host.token);
  await page.goto(debt+'/revenue?tab='+encodeURIComponent('到期与退出'));await snap('AUD-01-debt-settled');
  await page.getByRole('button',{name:'查看本金批次',exact:true}).click();await snap('AUD-02-principal-lines');
  await page.goto(debt+'/investors?tab='+encodeURIComponent('持有人名册'));await snap('AUD-03-holder-history');
  await page.goto(debt+'/token');await page.getByRole('button',{name:'Token 操作',exact:true}).click();await snap('AUD-04-token-history');
  await page.goto(residential+'/test-console?session='+host.token);
  await page.getByRole('button',{name:'启用联合测试',exact:true}).click();
  await page.getByRole('button',{name:'准备住宅关联资料',exact:true}).click(); await page.getByRole('link',{name:'核对 Issuer 草稿',exact:true}).waitFor();
  await page.goto(residential+'/');await snap('AUD-05-residential-home-smoke');
  await page.goto(residential+'/assets');await snap('AUD-06-residential-asset-smoke');
 } catch(e){log.error=e.stack;save();throw e;} finally {save();await context.close();await host.close();}
 console.log(JSON.stringify({steps:log.steps.map(x=>({name:x.name,url:x.url})),pageErrors:log.pageErrors,consoleErrors:log.console.length}));
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
