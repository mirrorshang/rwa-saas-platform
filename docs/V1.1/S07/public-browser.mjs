import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startTestCenter} from './s07-host.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../..'),out=path.join(here,'evidence/S07');
const {chromium}=createRequire(import.meta.url)('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const result={started:new Date().toISOString(),pages:[],checks:[],pageErrors:[],consoleErrors:[],httpErrors:[],failedRequests:[]};
const host=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:path.resolve(root,'../s07-vm-ux-final/apps/investor-portal/dist')});
const base=host.scenes.find(s=>s.kind==='operations').origin;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultTimeout(10000);page.on('pageerror',e=>result.pageErrors.push(e.message));page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});page.on('response',r=>{if(r.status()>=400)result.httpErrors.push({path:new URL(r.url()).pathname,status:r.status()})});page.on('requestfailed',r=>result.failedRequests.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText}));
let n=0;
async function visit(label,route,width=1440){
 await page.setViewportSize({width,height:width===1280?800:width===1920?1080:900});
 await page.goto(base+route);await page.waitForTimeout(80);
 const data=await page.evaluate(()=>({text:document.body.innerText,scroll:document.documentElement.scrollWidth,width:innerWidth,links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))}));
 assert.ok(data.scroll<=width,`${label} horizontal overflow`);
 assert.doesNotMatch(data.text,/\b(Mock|Demo|Fixture|Sandbox)\b|fictional-/i,`${label} leaks internal fixture copy`);
 assert.doesNotMatch(data.links.join('\n'),/^data:text\/plain/im,`${label} exposes synthetic file link`);
 const screenshot=`public-${String(++n).padStart(2,'0')}-${label}-${width}.png`;await page.screenshot({path:path.join(out,screenshot),fullPage:true});
 result.pages.push({label,route,width,screenshot,scroll:data.scroll});console.log('PASS '+label+' '+width);
}
try{
 await page.goto(base+'/test-console?session='+host.token);
 for(const channel of ['/v/harbor','/m']){
  const prefix=channel==='/m'?'M':'V';
  for(const [label,suffix] of [['home',''],['opportunities','/opportunities'],['residence-detail','/opportunities/residence-01'],['subscription-quote','/subscribe/residence-01/quote'],['subscription-documents','/subscribe/residence-01/documents'],['subscription-payment','/subscribe/residence-01/payment'],['subscription-progress','/subscribe/residence-01/progress'],['preview-office','/opportunities/office-01']]){
   await visit(prefix+'-'+label,channel+suffix);
  }
  for(const width of [1280,1920])for(const suffix of ['', '/opportunities','/opportunities/residence-01'])await visit(prefix+'-core',channel+suffix,width);
  result.checks.push({channel,case:'public pages omit internal fixture labels and synthetic file links',pass:true});
 }
 result.status='PASS';
}catch(e){result.status='FAIL';result.failure=e.stack;process.exitCode=1}
finally{result.chrome=browser.version();result.finished=new Date().toISOString();fs.writeFileSync(path.join(out,'public-browser.json'),JSON.stringify(result,null,2));await browser.close();await host.close();console.log(JSON.stringify({status:result.status,pages:result.pages.length,failure:result.failure}));}
