import { createS06BFixture } from "./s06b-fixtures.mjs";
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createJointScenario } from '../joint-test-scenarios.mjs';
import { samplePdf } from '../joint-test-pdf.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const workspace=path.resolve(here,'../../..');
const issuerRuntime=workspace;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const bootstrap=`<meta name="rwa-test-host" content="isolated-v1"><script>
(()=>{const key='rwa-v11-joint-audit',set=Storage.prototype.setItem,remove=Storage.prototype.removeItem;
const log=(action,detail)=>{try{const rows=JSON.parse(localStorage.getItem(key)||'[]');set.call(localStorage,key,JSON.stringify([...rows,{at:new Date().toISOString(),route:location.pathname,action,detail}].slice(-2000)))}catch{}};
Storage.prototype.setItem=function(k,v){const before=this.getItem(k);set.call(this,k,v);if(k!==key&&String(k).startsWith('rwa-')&&before!==String(v))log('state-write',k)};
Storage.prototype.removeItem=function(k){const before=this.getItem(k);remove.call(this,k);if(k!==key&&before!==null&&String(k).startsWith('rwa-'))log('state-remove',k)};
window.addEventListener('error',e=>log('error',e.message));
document.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)setTimeout(()=>{log('control',b.textContent.trim().slice(0,160));const result=[...document.querySelectorAll('[role=status],.toast,.form-error,.banner.danger')].map(e=>e.textContent.trim()).filter(Boolean).join(' / ');if(result)log('result',result.slice(0,1200))},250)},true);
window.rwaTestLog=log;})();</script>`;

export async function startTestCenter({enabled=false, issuerDist=path.join(issuerRuntime,'apps/issuer/dist'), vmDist, residentialPort=0, debtPort=0}={}) {
 if(!enabled)throw Error('Explicit local-test opt-in required');
 for(const dir of [issuerDist,vmDist])if(!fs.existsSync(path.join(dir,'index.html')))throw Error('Missing independent build: '+dir);
 const require=createRequire(path.join(issuerRuntime,'apps/issuer/package.json'));
 const {build}=await import(pathToFileURL(require.resolve('vite')).href);
 const bundle=await build({configFile:false,logLevel:'error',root:issuerRuntime,build:{write:false,minify:false,lib:{entry:path.join(issuerRuntime,'docs/V1.1/s03-console-bridge.ts'),formats:['iife'],name:'RwaBridge'}}});
 const bridge=(Array.isArray(bundle)?bundle[0]:bundle).output.find(item=>item.type==='chunk').code;
 const token=randomBytes(32).toString('hex'), scenes=[],servers=[];
 for(const kind of ['residential','debt','operations','exceptions']) {
  const server=http.createServer((req,res)=>{
   const port=server.address().port,origin=`http://127.0.0.1:${port}`;
   const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; form-action 'none'; object-src 'none'; base-uri 'self'"};
   const reply=(status,content,type='text/plain',extra={})=>{res.writeHead(status,{...headers,'Content-Type':type,...extra});res.end(content)};
   if(req.headers.host!==`127.0.0.1:${port}`||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')return reply(403,'Local test origin required');
   if(req.method!=='GET')return reply(405,'Read-only local host');
   const url=new URL(req.url,origin),pathname=url.pathname;
   if(pathname==='/test-console'&&url.searchParams.get('session')===token)return reply(303,'','text/plain',{'Set-Cookie':`rwa_test=${token}; HttpOnly; SameSite=Strict; Path=/`,'Location':'/test-console'});
   const authenticated=(req.headers.cookie||'').split(';').some(v=>v.trim()===`rwa_test=${token}`);
   if(!authenticated)return reply(403,'Launch the isolated test center with its session URL');
   if(pathname.startsWith('/api/'))return reply(503,'{"error":"No production services in test host"}','application/json');
   if(pathname.startsWith('/s06b-fixture/'))return reply(200,JSON.stringify(createS06BFixture(pathname.split('/').at(-1))),'application/json');
   if(pathname==='/test-center-manifest')return reply(200,JSON.stringify({kind,scenes:scenes.map(scene=>({...scene,url:scene.origin+'/test-console?session='+token}))}),'application/json');
   if(pathname==='/test-bridge.js')return reply(200,bridge,'text/javascript');
   if(/^\/test-scenarios\/(residential|debt)$/.test(pathname))return reply(200,JSON.stringify(createJointScenario(pathname.split('/').at(-1))),'application/json');
   const sample=/^\/test-documents\/(residential|debt)\/([^/]+\.pdf)$/.exec(pathname);
   if(sample){const scenario=createJointScenario(sample[1]);const document=scenario.manifest.documents.find(d=>d.name===decodeURIComponent(sample[2]));return document?reply(200,samplePdf(scenario.manifest,document),'application/pdf'):reply(404,'Missing sample');}
   if(pathname==='/test-console'){
     let html=fs.readFileSync(path.join(here,'../joint-test-console.html'),'utf8');
     html=html.replace('<script>','<script src="/test-bridge.js"></script><script>');
     html=html.replace('</body>',"<section style=\"padding:20px;border:2px solid #476\"><h2>S06-B 合法场景准备（仅测试）</h2><button data-kind=\"partial\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 partial</button> <button data-kind=\"late-delivery\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 late-delivery</button> <button data-kind=\"transfer\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 transfer</button> <button data-kind=\"template\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 template</button> <button data-kind=\"disposal\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 disposal</button><p id=\"s06b-result\"></p></section><script>async function prepareS06B(kind){const r=await fetch(\"/s06b-fixture/\"+kind);const s=await r.json();localStorage.setItem(\"rwa-issuer-state-v4\",JSON.stringify(s));localStorage.setItem(\"rwa-v11-joint-enabled\",\"1\");document.getElementById(\"s06b-result\").textContent=\"S06-B 场景已准备：\"+kind;}</script>"+'</body>');
     html=html.replace('</body>',"<button data-kind=\"transferred-disposal\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 transferred-disposal</button></body>");
     html=html.replace('</body>',"<button data-kind=\"full-transfer-disposal\" onclick=\"prepareS06B(this.dataset.kind)\">S06-B 准备 full-transfer-disposal</button></body>");
     return reply(200,html.replace('</head>',bootstrap+'</head>'),'text/html; charset=utf-8');
   }
   let root, appRoute=pathname;
   if(pathname.startsWith('/investor/')||/^\/(m|v|demo)(\/|$)/.test(pathname)||pathname==='/test-controls/investor')root=vmDist;
   else if(pathname==='/'||pathname==='/issuer'||pathname.startsWith('/issuer/')||pathname==='/test-controls/issuer'||/^\/(issuer|dashboard|assets|instruments|offerings|issuance-readiness|portal|investors|funds|token|revenue|reports|company)(\/|$)/.test(pathname))root=issuerDist;
   else return reply(404,'Not found');
   if(pathname.startsWith('/issuer/'))appRoute=pathname.slice('/issuer'.length);
   if(pathname==='/issuer')appRoute='/';
   const relative=appRoute.replace(/^\/(investor)\//,'').replace(/^\/+/,''),target=path.resolve(root,relative||'index.html');
   if(target!==root&&!target.startsWith(root+path.sep))return reply(403,'Invalid path');
   if((/^\/(investor\/)?assets\//.test(appRoute)||/^\/favicon\.png$/.test(appRoute))&&fs.existsSync(target)&&fs.statSync(target).isFile()) {
    return reply(200,fs.readFileSync(target),mime[path.extname(target)]||'application/octet-stream');
   }   let html=fs.readFileSync(path.join(root,'index.html'),'utf8').replace('<head>','<head><base href="/">').replace('</head>',bootstrap+'</head>');
   return reply(200,html,'text/html; charset=utf-8');
  });
  await new Promise(resolve=>server.listen(kind==='residential'?residentialPort:kind==='debt'?debtPort:0,'127.0.0.1',resolve));servers.push(server);
  scenes.push({kind,origin:`http://127.0.0.1:${server.address().port}`});
 }
 return {scenes,launch:scenes[0].origin+'/test-console?session='+token,token,close:()=>Promise.all(servers.map(s=>new Promise(resolve=>s.close(resolve))))};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dist=path.join(issuerRuntime,'apps/issuer/dist'); const center=await startTestCenter({enabled:process.env.RWA_LOCAL_TEST_ONLY==='1',issuerDist:dist,vmDist:dist,residentialPort:Number(process.env.RWA_S06_RESIDENTIAL_PORT||0)});
 console.log('Isolated local test center (do not publish): '+center.launch);
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await center.close();process.exit(0)});
}
