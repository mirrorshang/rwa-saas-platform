import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const ROOT='D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/v11-vm';
const BASE=process.env.VM_BASE||'http://127.0.0.1:5212';
const OUT=path.join(ROOT,'docs/V1.1/evidence/FINAL-FIX-F03');
fs.mkdirSync(OUT,{recursive:true});
const log=[];
const note=x=>{const row={at:new Date().toISOString(),...x};log.push(row);console.log(JSON.stringify(row));};
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--hide-scrollbars',
  '--remote-debugging-port=9462',`--user-data-dir=${path.join(os.tmpdir(),'vm-f03-audit-profile')}`,'--window-size=1440,1000','about:blank'
],{stdio:'ignore'});
for(let i=0;i<80;i++){
  try{if((await fetch('http://127.0.0.1:9462/json/version')).ok)break;}catch{}
  if(i===79)throw new Error('Chrome CDP unavailable');await sleep(250);
}
const target=await(await fetch('http://127.0.0.1:9462/json/new?about:blank',{method:'PUT'})).json();
const socket=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
let seq=0,consoleErrors=[];
const pending=new Map();
socket.onmessage=event=>{
  const msg=JSON.parse(event.data);
  if(msg.id&&pending.has(msg.id)){const{resolve,reject}=pending.get(msg.id);pending.delete(msg.id);msg.error?reject(new Error(JSON.stringify(msg.error))):resolve(msg.result);return;}
  if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')consoleErrors.push(msg.params.args.map(x=>x.value??x.description??'').join(' '));
  if(msg.method==='Runtime.exceptionThrown')consoleErrors.push(msg.params.exceptionDetails?.exception?.description??'exception');
};
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
await send('Page.enable');await send('Runtime.enable');
async function evaluate(expression){
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??'evaluate failed');
  return r.result.value;
}
async function goto(url){
  await send('Page.navigate',{url});
  for(let i=0;i<120;i++){if(await evaluate('document.readyState')==='complete')break;await sleep(100);}
  await sleep(550);
}
async function shot(name){
  const m=await send('Page.getLayoutMetrics'),s=m.cssContentSize??m.contentSize;
  const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:Math.ceil(s.width),height:Math.ceil(s.height),scale:1}});
  const file=path.join(OUT,name+'.png');fs.writeFileSync(file,Buffer.from(r.data,'base64'));return file;
}
async function select(id,value){
  const ok=await evaluate(`(()=>{const x=document.querySelector(${JSON.stringify(id)});if(!x)return false;const set=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;set.call(x,${JSON.stringify(value)});x.dispatchEvent(new Event('change',{bubbles:true}));return x.value===${JSON.stringify(value)};})()`);
  if(!ok)throw new Error('Missing select '+id+'='+value);await sleep(180);
}
async function input(id,value){
  const ok=await evaluate(`(()=>{const x=document.querySelector(${JSON.stringify(id)});if(!x)return false;const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(x,${JSON.stringify(value)});x.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`);
  if(!ok)throw new Error('Missing input '+id);await sleep(180);
}
async function button(label,times=1){
  const ok=await evaluate(`(()=>{const x=Array.from(document.querySelectorAll('#distribution-controls button,[data-testid="distribution-controls"] button')).find(x=>x.innerText.includes(${JSON.stringify(label)}));if(!x)return false;for(let i=0;i<${times};i++)x.click();return true;})()`);
  if(!ok)throw new Error('Missing button '+label);await sleep(350);
}
async function snapshot(caseId,stage){
  const data=await evaluate(`(async()=>{
    const {readAllDistributions,readPrincipalBasis,paidIncomeCents,paidPrincipalCents,ownHoldings}=await import('/src/postInvestment.ts');
    const {readAllOrders}=await import('/src/subscription.ts');
    const {activeAccount}=await import('/src/account.ts');
    const {offerings}=await import('/src/data.ts');
    const channel={kind:'m'},account=activeAccount(channel),items=readAllDistributions().filter(x=>x.id.startsWith('f03-'));
    return {url:location.pathname+location.search,events:items.map(x=>({id:x.id,kind:x.kind,state:x.state,requestId:x.requestId||null,failureReason:x.failureReason||null,transactionReference:x.transactionReference||null,principalBasisId:x.principalBasisId||null})),basis:readPrincipalBasis('f03-order'),paidIncomeCents:paidIncomeCents(items),paidPrincipalCents:paidPrincipalCents(items),holdingCount:ownHoldings(readAllOrders(),account,channel,offerings).length,status:document.querySelector('[data-testid="distribution-controls"] [role="status"]')?.innerText||null};
  })()`);
  const screenshot=await shot(caseId+'-'+stage);
  note({case:caseId,stage,...data,consoleErrors:[...consoleErrors],screenshot});consoleErrors=[];return data;
}
try{
  await goto(BASE+'/m');
  await evaluate('localStorage.clear();sessionStorage.clear()');
  const seeded=await evaluate(`(async()=>{
    const {newAccount,saveAccount}=await import('/src/account.ts');
    const {saveOrder}=await import('/src/subscription.ts');
    const {offerings}=await import('/src/data.ts');
    const {createDemoDistribution,applyDemoDistributionState,saveDistribution}=await import('/src/postInvestment.ts');
    const channel={kind:'m'},now='2026-11-29T05:00:00.000Z',offering=offerings.find(x=>x.id==='debt-01');
    const account=newAccount(channel,'f03.audit@example.test',now,'f03-account');saveAccount(channel,account);
    const order={id:'f03-order',requestId:'f03-subscription',accountId:account.id,channelPath:'/m',issuerId:offering.issuerId,offeringId:offering.id,units:10,priceCents:offering.priceCents,amountCents:10*offering.priceCents,createdAt:now,updatedAt:now,expiresAt:now,documents:offering.documents.map(x=>({...x})),mockConfirmedAt:now,legalSignatureValid:false,payment:'matched',allocation:'confirmed',registration:'confirmed',delivery:'pending',exception:'none',refund:'none'};
    saveOrder(order);
    const holding={order,offering};
    for(const [id,kind,amount,state] of [['f03-income-a','interest',1000,'claimable'],['f03-income-b','interest',700,'claimable'],['f03-principal','principal',5000,'confirmed'],['f03-income-f','interest',800,'claimable']]){
      const item=createDemoDistribution(account,channel,holding,kind,kind==='principal'?'push':'claim',amount,0,now,id).item;
      if(!item)throw new Error('fixture event failed '+id);
      saveDistribution(applyDemoDistributionState(item,state,now));
    }
    return {accountId:account.id,orderId:order.id,offeringId:offering.id,eventIds:['f03-income-a','f03-income-b','f03-principal','f03-income-f']};
  })()`);
  note({fixture:seeded,description:'isolated browser Mock account/order/events; no actual subscription or payment'});
  await goto(BASE+'/demo');
  const beforeA=await snapshot('F03-A','before');
  await select('#demo-event','f03-income-a');
  await evaluate(`(()=>{const b=document.querySelector('#demo-claim');b.click();b.click();return true;})()`);
  await sleep(350);
  const afterA=await snapshot('F03-A','after');
  const a=afterA.events.find(x=>x.id==='f03-income-a');
  if(a?.state!=='processing'||!a.requestId||beforeA.holdingCount!==afterA.holdingCount)throw new Error('F03-A duplicate Claim');
  await evaluate(`(async()=>{const {readAllOrders,saveOrder}=await import('/src/subscription.ts');const x=readAllOrders().find(x=>x.id==='f03-order');saveOrder({...x,exception:'reorg'});})()`);
  await goto(BASE+'/demo');
  await select('#demo-event','f03-income-b');
  const beforeB=await snapshot('F03-B','before');
  await evaluate(`document.querySelector('#demo-claim').click()`);
  await sleep(300);
  const afterB=await snapshot('F03-B','after');
  const b=afterB.events.find(x=>x.id==='f03-income-b');
  if(b?.state!=='claimable'||b.requestId||afterB.holdingCount!==beforeB.holdingCount||afterB.paidIncomeCents!==beforeB.paidIncomeCents)throw new Error('F03-B/F anomalous Claim');
  await evaluate(`(async()=>{const {readAllOrders,saveOrder}=await import('/src/subscription.ts');const x=readAllOrders().find(x=>x.id==='f03-order');saveOrder({...x,exception:'none'});})()`);
  await goto(BASE+'/demo');
  await select('#demo-event','f03-principal');
  await select('#demo-result','paid');
  const beforeC=await snapshot('F03-C','before');
  await button('应用事件 Mock 结果');
  const afterC=await snapshot('F03-C','after');
  if(afterC.events.find(x=>x.id==='f03-principal')?.state==='paid'||afterC.basis||afterC.paidPrincipalCents!==beforeC.paidPrincipalCents)throw new Error('F03-C principal paid without basis');
  await input('#demo-principal-source','Mock Debt Contract F03');
  await input('#demo-principal-amount','100.00');
  await button('建立 Mock 本金依据');
  const basisReady=await snapshot('F03-D','basis-ready');
  if(basisReady.basis?.remainingCents!==10000)throw new Error('F03-D basis setup');
  await button('应用事件 Mock 结果');
  const firstPaid=await snapshot('F03-D','first-paid');
  await button('应用事件 Mock 结果');
  const repeatedPaid=await snapshot('F03-D','repeated-paid');
  if(firstPaid.paidPrincipalCents!==5000||repeatedPaid.paidPrincipalCents!==5000||repeatedPaid.basis?.remainingCents!==5000||repeatedPaid.basis?.repaidCents!==5000)throw new Error('F03-D duplicate principal payment');
  await select('#demo-event','f03-income-a');
  await select('#demo-result','paid');
  await button('应用事件 Mock 结果');
  const afterE=await snapshot('F03-E','paid-totals');
  if(afterE.paidIncomeCents!==1000||afterE.paidPrincipalCents!==5000||afterE.holdingCount!==1)throw new Error('F03-E totals');
  await goto(BASE+'/m/investments?tab=returns');
  const view=await evaluate(`({url:location.pathname+location.search,text:document.body.innerText,overflow:document.documentElement.scrollWidth-innerWidth})`);
  const screenshot=await shot('F03-E-investor-returns');
  note({case:'F03-E',stage:'investor-returns',url:view.url,incomeVisible:view.text.includes('10.00 U'),principalVisible:view.text.includes('50.00 U'),overflow:view.overflow,consoleErrors:[...consoleErrors],screenshot});
  if(!view.text.includes('10.00 U')||!view.text.includes('50.00 U')||view.overflow>0)throw new Error('F03-E investor totals view');
  await goto(BASE+'/m/investments/returns/f03-income-f');
  const beforeF=await snapshot('F03-F','investor-before');
  const clicked=await evaluate(`(()=>{const button=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('发起 Mock Claim'));if(!button)return false;button.click();return true})()`);
  if(!clicked)throw new Error('F03-F investor Claim button missing');
  await sleep(350);
  const processingF=await snapshot('F03-F','investor-processing');
  const requestId=processingF.events.find(x=>x.id==='f03-income-f')?.requestId;
  if(!requestId||processingF.events.find(x=>x.id==='f03-income-f')?.state!=='processing')throw new Error('F03-F investor claim did not process');
  await goto(BASE+'/demo');
  await select('#demo-event','f03-income-f');
  await input('#demo-claim-failure-reason','Mock payout processing failed');
  await button('记录 Mock Claim 失败');
  const failedF=await snapshot('F03-F','mock-failure-recorded');
  await goto(BASE+'/m/investments/returns/f03-income-f');
  const finalF=await snapshot('F03-F','investor-after-refresh');
  const investorText=await evaluate('document.body.innerText');
  const failed=finalF.events.find(x=>x.id==='f03-income-f');
  if(failed?.state!=='failed'||failed.requestId!==requestId||!investorText.includes('领取失败')||!investorText.includes(requestId)||investorText.includes('发起 Mock Claim')||finalF.paidIncomeCents!==beforeF.paidIncomeCents||finalF.paidPrincipalCents!==beforeF.paidPrincipalCents||finalF.holdingCount!==beforeF.holdingCount)throw new Error('F03-F failed Claim presentation or accounting');
}catch(error){
  note({error:String(error),url:await evaluate('location.pathname').catch(()=>null),text:await evaluate('document.body.innerText.slice(-1200)').catch(()=>null)});
  await shot('failure').catch(()=>{});process.exitCode=1;
}finally{
  fs.writeFileSync(path.join(OUT,'run-log.json'),JSON.stringify({log},null,2)+'\n');
  socket.close();chrome.kill();
}
