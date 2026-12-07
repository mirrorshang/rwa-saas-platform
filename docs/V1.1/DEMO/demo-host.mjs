import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cedarDemoState, seedCedarMListings } from '../../../apps/issuer/src/cedarDemoState.ts';
import { serializeIssuerState } from '../../../apps/issuer/src/issuerModule01.ts';
import { publishJointState } from '../../../apps/issuer/src/jointTestState.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(here, '../../..');
const issuerDist = path.join(project, 'apps/issuer/dist');
const investorDist = path.join(project, 'apps/investor-portal/dist');
const marker = '<meta name="rwa-demo-host" content="v1.1">';
const baseline = cedarDemoState();
const seedValues = new Map();
const seedStorage = { getItem: key => seedValues.get(key) || null, setItem: (key, value) => seedValues.set(key, value) };
seedCedarMListings(seedStorage);
publishJointState(seedStorage, baseline);
const bootstrap = `<script>(function(){try{
  const seed=${JSON.stringify(Object.fromEntries(seedValues))};
  const baseline=JSON.parse(${JSON.stringify(serializeIssuerState(baseline))});
  for(const [key,value] of Object.entries(seed)){
    const current=localStorage.getItem(key);
    if(!current||key==='rwa-v11-joint-publications'&&current==='[]')localStorage.setItem(key,value);
  }
  const tenantKey='rwa-v11-demo-issuer:cedar-demo';
  const old=JSON.parse(localStorage.getItem(tenantKey)||'null');
  if(!old||old.scenario==='杉衡资本预置演示'&&!old.publications?.length){
    localStorage.setItem(tenantKey,JSON.stringify(baseline));
    if(localStorage.getItem('rwa-v11-demo-issuer-active')==='cedar-demo')localStorage.setItem('rwa-issuer-state-v4',JSON.stringify(baseline));
  }
  if(localStorage.getItem('rwa-v11-demo-cedar-disclosure-version')!=='3'){
    const assetById=new Map(baseline.assets.map(asset=>[asset.id,asset]));
    const publicationById=new Map(baseline.publications.map(publication=>[publication.id,publication]));
    const upgrade=value=>{
      if(!value||!value.publications?.some(row=>publicationById.has(row.id)))return value;
      return {...value,
        assets:value.assets.map(asset=>{const fresh=assetById.get(asset.id);return fresh?{...asset,value:fresh.value,details:{...asset.details,...fresh.details},publicFields:[...new Set([...(fresh.publicFields||[]),...(asset.publicFields||[])])],assetSchemaVersion:2,moneySchemaVersion:fresh.moneySchemaVersion,files:fresh.files}:asset}),
        offerings:value.offerings.map(offering=>{const fresh=baseline.offerings.find(row=>row.id===offering.id);return fresh&&offering.confirmationSnapshot?{...offering,confirmationSnapshot:{...offering.confirmationSnapshot,asset:fresh.confirmationSnapshot.asset}}:offering}),
        publications:value.publications.map(publication=>{const fresh=publicationById.get(publication.id);return fresh?{...publication,confirmedOffering:{...publication.confirmedOffering,asset:fresh.confirmedOffering.asset}}:publication})};
    };
    for(const key of [tenantKey,...(localStorage.getItem('rwa-v11-demo-issuer-active')==='cedar-demo'?['rwa-issuer-state-v4']:[])]){
      const saved=JSON.parse(localStorage.getItem(key)||'null');
      if(saved)localStorage.setItem(key,JSON.stringify(upgrade(saved)));
    }
    const key='rwa-v11-joint-publications';
    const current=JSON.parse(localStorage.getItem(key)||'[]');
    const fresh=JSON.parse(seed[key]||'[]');
    const byOffering=new Map(fresh.map(row=>[row.dto?.source?.offeringId,row]));
    const upgraded=current.map(row=>{
      const replacement=row.dto?.issuer?.slug==='cedar'?byOffering.get(row.dto?.source?.offeringId):null;
      return replacement?{...row,dto:replacement.dto}:row;
    });
    localStorage.setItem(key,JSON.stringify([...upgraded,...fresh.filter(row=>!upgraded.some(old=>old.dto?.source?.offeringId===row.dto?.source?.offeringId&&old.dto?.issuer?.slug==='cedar'))]));
    localStorage.setItem('rwa-v11-demo-cedar-disclosure-version','3');
  }
}catch(error){console.error('演示数据准备失败',error)}})();</script>`;
const mime = { '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon', '.woff2':'font/woff2', '.json':'application/json' };
for (const dir of [issuerDist, investorDist]) {
  if (!fs.existsSync(path.join(dir, 'index.html'))) throw new Error(`缺少构建文件：${dir}。请先运行 start-demo.ps1`);
}

const port = Number(process.env.RWA_DEMO_PORT || 8765);
const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405); return response.end(); }
  const pathname = new URL(request.url || '/', 'http://localhost').pathname;
  if (pathname === '/') { response.writeHead(302, { Location:'/issuer' }); return response.end(); }
  let dir;
  let asset;
  if (pathname.startsWith('/issuer/assets/')) { dir = issuerDist; asset = pathname.slice('/issuer/'.length); }
  else if (pathname.startsWith('/investor/assets/')) { dir = investorDist; asset = pathname.slice('/investor/'.length); }
  else if (pathname === '/issuer' || pathname.startsWith('/issuer/') || /^\/(dashboard|assets|instruments|offerings|issuance-readiness|portal|investors|funds|token|revenue|reports|company)(\/|$)/.test(pathname)) dir = issuerDist;
  else if (/^\/(m|v)(\/|$)/.test(pathname)) dir = investorDist;
  else { response.writeHead(404); return response.end('Not found'); }
  if (asset) {
    const target = path.resolve(dir, asset);
    if (!target.startsWith(dir + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) { response.writeHead(404); return response.end('Not found'); }
    response.writeHead(200, { 'Content-Type':mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control':'no-store' });
    return response.end(fs.readFileSync(target));
  }
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace('</head>', `${marker}${bootstrap}</head>`);
  response.writeHead(200, { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow' });
  response.end(html);
});
server.listen(port, '127.0.0.1', () => console.log(`RWA V1.1 本机演示：http://127.0.0.1:${port}/issuer · /v/cedar · /m`));
