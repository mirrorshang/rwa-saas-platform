import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const url = process.argv[2] || 'http://127.0.0.1:8766/issuer';
const width = Number(process.argv[3] || 1440);
const cdpPort = Number(process.env.RWA_CDP_PORT || 9226);
const tabFile = process.env.RWA_BROWSER_TARGET_FILE || path.join(os.tmpdir(), `rwa-saas-equity-target-${cdpPort}.txt`);
const targetId = process.argv.find(arg=>arg.startsWith('--target='))?.slice('--target='.length);
const target = process.argv.includes('--reuse') || targetId
  ? (await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json()).find(row=>row.id===(targetId||fs.readFileSync(tabFile,'utf8')))
  : await (await fetch(`http://127.0.0.1:${cdpPort}/json/new?` + encodeURIComponent(url), { method: 'PUT' })).json();
if(!target)throw new Error('remembered tab unavailable');
fs.mkdirSync(path.dirname(tabFile),{recursive:true});
fs.writeFileSync(tabFile,target.id);
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let id = 0;
const pending = new Map();
socket.addEventListener('message', event => { const data = JSON.parse(event.data); if (data.id && pending.has(data.id)) { const {resolve,reject} = pending.get(data.id); pending.delete(data.id); data.error ? reject(new Error(data.error.message)) : resolve(data.result); } });
const send = (method, params = {}) => new Promise((resolve, reject) => { const next = ++id; pending.set(next, {resolve,reject}); socket.send(JSON.stringify({ id: next, method, params })); });
if (process.argv.includes('--accept-dialog')) socket.addEventListener('message', event => {
  if (JSON.parse(event.data).method === 'Page.javascriptDialogOpening') void send('Page.handleJavaScriptDialog', { accept: true });
});
const evaluate = async expression => (await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true})).result.value;
await send('Runtime.enable');
await send('Page.enable');
if((process.argv.includes('--reuse') || targetId) && !process.argv.includes('--stay')) await send('Page.navigate',{url});
await send('Emulation.setDeviceMetricsOverride', {width,height:900,deviceScaleFactor:1,mobile:false});
await new Promise(resolve => setTimeout(resolve, 1600));
for (const action of process.argv.slice(3).filter(arg=>/^--(click|row|check|checkall|select|fill|file)=/.test(arg))) {
  const [kind,payload] = action.slice(2).split(/=(.*)/s).filter((_,index)=>index<2);
  const split = payload.indexOf('=');
  const label = ['click','check','checkall','row'].includes(kind) ? payload : payload.slice(0,split);
  const value = ['click','check','checkall','row'].includes(kind) ? '' : payload.slice(split+1);
  const changed = await evaluate(`(() => {
    const kind=${JSON.stringify(kind)},label=${JSON.stringify(label)},value=${JSON.stringify(value)};
    if(kind==='click'||kind==='row') {const elements=kind==='row'?[...document.querySelectorAll('tr')]:[...document.querySelectorAll('button,a')];const element=elements.find(x=>x.innerText.trim()===label)||elements.find(x=>x.innerText.trim().includes(label));if(!element)return false;element.click();return true;}
    if(kind==='check'){const element=[...document.querySelectorAll('label')].find(x=>x.innerText.includes(label))?.querySelector('input[type=checkbox]');if(!element)return false;if(!element.checked)element.click();return true;}
    if(kind==='checkall'){const elements=[...document.querySelectorAll('label')].filter(x=>x.innerText.includes(label)).map(x=>x.querySelector('input[type=checkbox]')).filter(Boolean);if(!elements.length)return false;for(const element of elements)if(!element.checked)element.click();return true;}
    const row=[...document.querySelectorAll('label')].find(x=>x.innerText.includes(label));
    const selector=kind==='select'?'select':kind==='file'?'input[type=file]':'input,textarea';
    const element=row?.querySelector(selector)||(row?.htmlFor?document.getElementById(row.htmlFor):null)||[...document.querySelectorAll(selector)].find(x=>x.getAttribute('aria-label')?.includes(label)||x.parentElement?.innerText.includes(label));
    if(!element)return false;
    if(kind==='file'){const transfer=new DataTransfer();transfer.items.add(new File(['%PDF-1.4\\n%%EOF'],value,{type:'application/pdf'}));element.files=transfer.files;element.dispatchEvent(new Event('change',{bubbles:true}));return true;}
    const setter=Object.getOwnPropertyDescriptor(element.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:element.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype,'value')?.set;
    setter.call(element,value);element.dispatchEvent(new Event(kind==='select'?'change':'input',{bubbles:true}));return true;
  })()`);
  if (!changed) throw new Error(`${kind} missing: ${label}; controls=${JSON.stringify(await evaluate(`([...document.querySelectorAll('input,select,textarea')].map(x=>({outer:x.outerHTML.slice(0,250),parent:x.parentElement?.innerText.slice(0,80)})))`))}`);
  await new Promise(resolve=>setTimeout(resolve,kind==='click'?900:300));
}
const info = await evaluate(`(() => ({url:location.href,title:document.title,text:document.body.innerText.slice(0,6000),buttons:[...document.querySelectorAll('button')].map(x=>x.innerText.trim()).filter(Boolean).slice(0,100),links:[...document.querySelectorAll('a')].map(x=>({text:x.innerText.trim(),href:x.getAttribute('href')})).filter(x=>x.text).slice(0,100),overflow:document.documentElement.scrollWidth>innerWidth}))()`);
console.log(JSON.stringify(info,null,2));
if(process.argv.includes('--controls')) console.log(JSON.stringify(await evaluate(`([...document.querySelectorAll('input,select,textarea')].map(x=>({tag:x.tagName,type:x.type,value:x.value,options:x.options?[...x.options].map(o=>({value:o.value,text:o.textContent})):undefined,parent:x.closest('label')?.innerText.slice(0,100)})))`),null,2));
if(process.argv.includes('--listing-state')) console.log(JSON.stringify(await evaluate(`(() => ({applications:JSON.parse(localStorage.getItem('rwa-v11-joint-applications')||'[]'),decisions:JSON.parse(localStorage.getItem('rwa-v11-joint-listings')||'[]')}))()`),null,2));
const screenshot = process.argv.find(arg=>arg.startsWith('--screenshot='))?.slice('--screenshot='.length);
if (screenshot) {
  await send('Page.bringToFront');
  const image = await Promise.race([send('Page.captureScreenshot', {format:'png',captureBeyondViewport:false}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('screenshot timed out')),10000))]);
  fs.mkdirSync((await import('node:path')).dirname(screenshot),{recursive:true});
  fs.writeFileSync(screenshot,Buffer.from(image.data,'base64'));
}
socket.close();
