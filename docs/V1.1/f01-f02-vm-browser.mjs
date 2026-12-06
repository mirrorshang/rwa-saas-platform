import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';

const ROOT = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/v11-vm';
const ISSUER = 'D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/v11-issuer';
const BASE = process.env.VM_BASE || 'http://127.0.0.1:5212';
const F01 = path.join(ROOT, 'docs/V1.1/evidence/FINAL-FIX-F01');
const F02 = path.join(ROOT, 'docs/V1.1/evidence/FINAL-FIX-F02');
const FSPV = path.join(ROOT, 'docs/V1.1/evidence/FINAL-FIX-SPV');
for (const dir of [F01,F02,FSPV]) fs.mkdirSync(dir,{recursive:true});
const sources = [
  path.join(ISSUER,'docs/V1.1/evidence/FINAL-FIX-F01/published-offering-v1.1.json'),
  path.join(ISSUER,'docs/V1.1/evidence/FINAL-FIX-F02/published-debt-v1.1.json'),
  path.join(ISSUER,'docs/V1.1/evidence/FINAL-FIX-SPV/published-spv-income-v1.1.json')
];
const dto = sources.map(file => JSON.parse(fs.readFileSync(file,'utf8')));
const hashes = sources.map(file => createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
// Only the browser transport simulates a separate M Listing approval. The Issuer DTO remains immutable.
const fixture = dto.map(item => ({...item,channels:{...item.channels,mListingApproved:true}}));
let moduleBody = Buffer.from('export default '+JSON.stringify(fixture)+';').toString('base64');
const log = [];
const note = (entry) => { log.push({at:new Date().toISOString(),...entry}); console.log(JSON.stringify(entry)); };
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
  '--remote-debugging-port=9461',`--user-data-dir=${path.join(os.tmpdir(),'vm-f01-f02-audit-profile')}`,
  '--window-size=1440,1000','about:blank'
],{stdio:'ignore'});
async function endpoint(){
  for(let i=0;i<80;i++){
    try { const r=await fetch('http://127.0.0.1:9461/json/version'); if(r.ok)return; } catch {}
    await sleep(250);
  }
  throw new Error('Chrome CDP unavailable');
}
await endpoint();
const target=await (await fetch('http://127.0.0.1:9461/json/new?about:blank',{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
let sequence=0;
const pending=new Map();
let consoleErrors=[];
let intercepted=0;
const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));
});
socket.onmessage=event=>{
  const msg=JSON.parse(event.data);
  if(msg.id&&pending.has(msg.id)){
    const {resolve,reject}=pending.get(msg.id);pending.delete(msg.id);
    msg.error?reject(new Error(JSON.stringify(msg.error))):resolve(msg.result);return;
  }
  if(msg.method==='Fetch.requestPaused'){
    const p=msg.params;
    const matched=p.request.url.includes('published-offerings.json');
    const method=matched?'Fetch.fulfillRequest':'Fetch.continueRequest';
    const params=matched?{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'application/javascript; charset=utf-8'},{name:'Cache-Control',value:'no-store'}],body:moduleBody}:{requestId:p.requestId};
    if(matched)intercepted++;
    send(method,params).catch(error=>note({interceptError:String(error),url:p.request.url}));
  }
  if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')consoleErrors.push(msg.params.args.map(x=>x.value??x.description??'').join(' '));
  if(msg.method==='Runtime.exceptionThrown')consoleErrors.push(msg.params.exceptionDetails?.exception?.description??'exception');
};
await send('Page.enable');await send('Runtime.enable');
await send('Fetch.enable',{patterns:[{urlPattern:'*published-offerings.json*',requestStage:'Request'}]});
async function evaluate(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??'evaluate failed');
  return r.result.value;
}
async function goto(url){
  await send('Page.navigate',{url});
  for(let i=0;i<120;i++){if(await evaluate('document.readyState')==='complete')break;await sleep(100);}
  await sleep(650);
}
async function shot(dir,name){
  const m=await send('Page.getLayoutMetrics'),s=m.cssContentSize??m.contentSize;
  const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:Math.ceil(s.width),height:Math.ceil(s.height),scale:1}});
  const file=path.join(dir,name+'.png');fs.writeFileSync(file,Buffer.from(r.data,'base64'));return file;
}
async function inspect(dir,name,checks,{allowMissing=false}={}){
  const page=await evaluate(`({url:location.pathname+location.search,text:document.body.innerText,overflow:document.documentElement.scrollWidth-innerWidth})`);
  const result=Object.fromEntries(Object.entries(checks).map(([key,value])=>[key,page.text.includes(value)]));
  const screenshot=await shot(dir,name);
  note({name,url:page.url,checks:result,returnExcerpt:page.text.slice(Math.max(0,page.text.indexOf('发行方预期')-40),page.text.indexOf('发行方预期')+180),overflow:page.overflow,consoleErrors:[...consoleErrors],screenshot,intercepted});
  consoleErrors=[];
  if((Object.values(result).some(v=>!v)||page.overflow>0)&&!allowMissing)throw new Error(name+' display mismatch');
}
try{
  note({fixture:'Issuer export with browser-only M Listing approval',sources,sha256:hashes,offeringIds:dto.map(x=>x.source.offeringId)});
  await goto(BASE+'/v/galaxy-assets');
  await inspect(F01,'01-v-list-1440',{title:'朝阳住宅租金收益参与权首期'});
  await goto(BASE+'/v/galaxy-assets/opportunities/galaxy-assets--OFF-3001');
  await inspect(F01,'02-v-detail-1440',{title:'朝阳住宅租金收益参与权首期',rent:'AED 8500',period:'2026-11',checked:'2026-11-28'});
  for (const width of [1280,1920]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
    await inspect(F01,`02-v-detail-${width}`,{title:'朝阳住宅租金收益参与权首期',rent:'AED 8500'});
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await goto(BASE+'/m');
  await inspect(F01,'03-m-list-1440',{title:'朝阳住宅租金收益参与权首期'},{allowMissing:true});
  await goto(BASE+'/m/opportunities/galaxy-assets--OFF-3001');
  await inspect(F01,'04-m-detail-1440',{title:'朝阳住宅租金收益参与权首期',rent:'AED 8500',period:'2026-11',checked:'2026-11-28'},{allowMissing:true});
  await goto(BASE+'/v/galaxy-assets/opportunities/galaxy-assets--OFF-3002');
  await inspect(F02,'01-v-detail-1440',{title:'Dubai Corporate Debt Test Offering',fixed:'12%',expectedRange:'8–10%',monthly:'每月付息'});
  await goto(BASE+'/m/opportunities/galaxy-assets--OFF-3002');
  await inspect(F02,'02-m-detail-1440',{title:'Dubai Corporate Debt Test Offering',fixed:'12%',expectedRange:'8–10%',monthly:'每月付息'},{allowMissing:true});
  await goto(BASE+'/v/galaxy-spv/opportunities/galaxy-spv--OFF-3001');
  await inspect(FSPV,'01-v-spv-detail-1440',{title:'朝阳 SPV 租金收益参与权首期',issuer:'权益发行主体',responsible:'收益责任主体'});
  const missingDto={...dto[0],asset:{...dto[0].asset,facts:dto[0].asset.facts.filter(x=>!['netRentAmount','netRentPeriod','netRentCheckedAt'].includes(x.key))}};
  moduleBody=Buffer.from('export default '+JSON.stringify([missingDto,dto[1]])+';').toString('base64');
  const beforeMissing=intercepted;
  await goto(BASE+'/v/galaxy-assets/opportunities/galaxy-assets--OFF-3001');
  await inspect(F01,'05-v-missing-net-rent-1440',{label:'核实净租金',missing:'未提供'});
  const missingText=await evaluate('document.body.innerText');
  note({name:'missing-net-rent-control',url:await evaluate('location.pathname'),removedFactKeys:['netRentAmount','netRentPeriod','netRentCheckedAt'],hasPriorNetRent:missingText.includes('AED 8500'),interceptedBefore:beforeMissing,interceptedAfter:intercepted});
  if(missingText.includes('8500')||intercepted<=beforeMissing)throw new Error('missing rent was auto-filled or DTO not reimported');
  if(intercepted<1)throw new Error('DTO was not imported into V/M browser');
}catch(error){
  note({error:String(error),page:await evaluate('location.pathname').catch(()=>null),text:await evaluate('document.body.innerText.slice(0,1000)').catch(()=>null)});
  process.exitCode=1;
}finally{
  for(const [dir,names] of [[F01,['01-v-list-1440','02-v-detail-1440','02-v-detail-1280','02-v-detail-1920','03-m-list-1440','04-m-detail-1440','05-v-missing-net-rent-1440','missing-net-rent-control']],[F02,['01-v-detail-1440','02-m-detail-1440']],[FSPV,['01-v-spv-detail-1440']]]){
    fs.writeFileSync(path.join(dir,'vm-run-log.json'),JSON.stringify({sourceHashes:hashes,fixtureNote:'M Listing approval changed only in CDP response',intercepted,log:log.filter(x=>!x.name||names.includes(x.name))},null,2)+'\n');
  }
  socket.close();chrome.kill();
}
