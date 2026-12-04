const fs=require('fs'),path=require('path'),readline=require('readline'),{pathToFileURL}=require('url');
const {chromium}=require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const root=path.resolve(__dirname,'../../..'),out=path.join(__dirname,'evidence/S06-B'),log={steps:[],console:[],pageErrors:[],requestFailures:[],httpErrors:[]};
const save=()=>fs.writeFileSync(path.join(out,'browser-session.json'),JSON.stringify(log,null,2));
(async()=>{
 const {startTestCenter}=await import(pathToFileURL(path.join(__dirname,'s06b-test-host.mjs')).href);
 const host=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:path.resolve(root,'../s06b-vm-regression/apps/investor-portal/dist')});
 const context=await chromium.launchPersistentContext(path.join(out,'private-chrome-profile'),{channel:'chrome',headless:true,viewport:{width:1440,height:1000},args:['--no-first-run','--no-default-browser-check']});
 const page=await context.newPage();log.chrome=context.browser().version();log.scenes=host.scenes;
 page.on('console',m=>log.console.push({type:m.type(),text:m.text()}));page.on('response',r=>{if(r.status()>=400)log.httpErrors.push({url:r.url().replace(/session=[a-f0-9]+/g,'session=REDACTED'),status:r.status()})});page.on('pageerror',e=>log.pageErrors.push(e.message));page.on('requestfailed',r=>log.requestFailures.push({url:r.url(),error:r.failure()?.errorText}));
 const record=async(cmd)=>{const body=await page.locator('body').innerText();const entry={at:new Date().toISOString(),command:cmd,url:page.url().replace(/session=[a-f0-9]+/g,'session=REDACTED'),body};if(cmd.op==='read'||cmd.op==='snapshot'||cmd.op==='repeatDisabled'){entry.business=await page.evaluate(()=>JSON.parse(localStorage.getItem('rwa-issuer-state-v4')||'null'));}entry.controls=await page.locator('button').evaluateAll(nodes=>nodes.map(n=>({text:n.textContent.trim(),disabled:n.disabled}))); entry.inputs=await page.locator('input').evaluateAll(nodes=>nodes.map(n=>({value:n.value,type:n.type,checked:n.checked})));log.steps.push(entry);save();return entry;};
 console.log(JSON.stringify({ready:true,chrome:log.chrome,scenes:host.scenes}));
 for await(const line of readline.createInterface({input:process.stdin,terminal:false})){try{const c=JSON.parse(line);if(c.op==='close'){save();await context.close();await host.close();console.log('closed');process.exit(0)}
 if(c.op==='fixture'){const origin=host.scenes.find(x=>x.kind===(c.scene||'debt')).origin;await page.goto(origin+'/test-console?session='+host.token);await page.getByRole('button',{name:'S06-B 准备 '+c.kind,exact:true}).click();await page.getByText('S06-B 场景已准备：'+c.kind,{exact:true}).waitFor();}
 if(c.op==='goto'){const origin=host.scenes.find(x=>x.kind===(c.scene||'debt')).origin;await page.goto(origin+c.path);}
 if(c.op==='repeatDisabled'){const b=page.getByRole('button',{name:c.name,exact:true});if(!await b.isDisabled())throw Error('Repeat operation unexpectedly enabled');let blocked=false;try{await b.click({timeout:300})}catch{blocked=true}if(!blocked)throw Error('Disabled operation executed');}
 if(c.op==='role')await page.getByRole(c.role||'button',{name:c.name,exact:c.exact??true}).click({timeout:8000});
 if(c.op==='click')await page.locator(c.selector).click({timeout:8000});
 if(c.op==='fill')await page.getByLabel(c.label,{exact:c.exact??false}).fill(c.value,{timeout:8000});
 if(c.op==='select')await page.getByLabel(c.label,{exact:c.exact??false}).selectOption(c.value,{timeout:8000});
 if(c.op==='check')await page.getByRole('checkbox',{name:c.name,exact:false}).check({timeout:8000});
 if(c.op==='snapshot')await page.waitForTimeout(400);
 if(c.op==='snapshot')await page.screenshot({path:path.join(out,c.name+'.png'),fullPage:true});
 if(c.op==='wait')await page.waitForTimeout(Math.min(c.ms||300,2000));
 const r=await record(c);console.log(JSON.stringify({ok:true,url:r.url,body:r.body.slice(-14000),business:r.business?{snapshots:r.business.holderSnapshots,distributions:r.business.distributions.filter(b=>b.eventType==='债权本金'),holders:r.business.holders,tokens:r.business.tokens,instruments:r.business.instruments.map(i=>({id:i.id,type:i.type,status:i.status,terms:i.terms,templateDrafts:i.templateDrafts}))}:undefined}));
 }catch(e){log.steps.push({error:e.stack});save();console.log(JSON.stringify({ok:false,error:e.message}));}}
})().catch(e=>{log.fatal=e.stack;save();console.error(e);process.exitCode=1});
