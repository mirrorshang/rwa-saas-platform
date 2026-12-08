const { chromium } = require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '../../../..');
const out = path.join(__dirname, 'attempt2'); fs.mkdirSync(out,{recursive:true});
let center, context, page;
const errors = [], failedRequests = [], actions = [];
const clean = s => String(s).replace(/session=[a-f0-9]{64}/gi, 'session=REDACTED');
const summarize = async () => ({ url: clean(page.url()), text: (await page.locator('body').innerText()).slice(0, 12000) });
const log = async (kind, detail) => { const item={at:new Date().toISOString(),kind,detail:typeof detail==='string'?clean(detail):detail}; actions.push(item); fs.writeFileSync(path.join(out,'browser-log.json'),JSON.stringify({actions,errors,failedRequests},null,2)); return item; };
(async()=>{
 const hostPath=path.join(root,'docs/V1.1/evidence/S04-A/verify02-host-fixed.mjs');
 const {startTestCenter}=await import(pathToFileURL(hostPath).href);
 center=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:path.join(root,'apps/issuer/dist')});
 const profile=path.join(out,'chrome-profile');
 context=await chromium.launchPersistentContext(profile,{channel:'chrome',headless:true,viewport:{width:1440,height:1000},args:['--no-first-run','--no-default-browser-check']});
 page=context.pages()[0]||await context.newPage();
 page.on('console',m=>{if(m.type()==='error')errors.push({at:new Date().toISOString(),text:m.text()})});
 page.on('requestfailed',r=>failedRequests.push({at:new Date().toISOString(),url:clean(r.url()),failure:r.failure()?.errorText}));
 await page.goto(center.launch);
 const config={version:context.browser().version(),channel:'chrome',headless:true,executable:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-first-run','--no-default-browser-check'],profile,scenes:center.scenes};
 fs.writeFileSync(path.join(out,'environment.json'),JSON.stringify(config,null,2));
 console.log(JSON.stringify({ready:true,config}));
 const rl=readline.createInterface({input:process.stdin,terminal:false});
 for await(const line of rl){let cmd;try{cmd=JSON.parse(line)}catch(e){console.log(JSON.stringify({error:'Invalid JSON'}));continue}try{
  if(cmd.op==='close'){await log('close','requested');await context.close();await center.close();console.log(JSON.stringify({closed:true}));process.exit(0)}
  if(cmd.op==='goto')await page.goto(cmd.url.replace('{residential}',center.scenes[0].origin).replace('{operations}',center.scenes[2].origin));
  if(cmd.op==='click')await page.locator(cmd.selector).click({timeout:10000});
  if(cmd.op==='role')await page.getByRole(cmd.role,{name:cmd.name,exact:cmd.exact??true}).click({timeout:10000});
  if(cmd.op==='fill')await page.getByLabel(cmd.label,{exact:cmd.exact??true}).fill(cmd.value,{timeout:10000});
  if(cmd.op==='select')await page.getByLabel(cmd.label,{exact:cmd.exact??true}).selectOption(cmd.value,{timeout:10000});
  if(cmd.op==='selectSelector')await page.locator(cmd.selector).selectOption(cmd.value,{timeout:10000});
  if(cmd.op==='checkall')for(const b of await page.locator(cmd.selector||'input[type=checkbox]').all())if(await b.isEnabled())await b.check();
  if(cmd.op==='check')await page.getByRole('checkbox',{name:cmd.name,exact:cmd.exact??true}).setChecked(cmd.value??true,{timeout:10000});
  if(cmd.op==='upload')await page.locator(cmd.selector||'input[type=file]').setInputFiles(cmd.file,{timeout:10000});
  if(cmd.op==='screenshot')await page.screenshot({path:path.join(out,cmd.name+'.png'),fullPage:true});
  let state=await summarize();await log(cmd.op,{cmd:{...cmd,file:cmd.file?path.basename(cmd.file):undefined},state});console.log(JSON.stringify({ok:true,state:{url:state.url,text:state.text.slice(-4000)},errors:errors.length,failedRequests:failedRequests.length}));
 }catch(e){await log('error',{cmd,message:e.message});console.log(JSON.stringify({ok:false,error:e.message,state:await summarize().catch(()=>null),errors:errors.length,failedRequests:failedRequests.length}));}}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
