import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {startTestCenter} from './s07-host.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../../..');
const out=path.join(here,'evidence/S07');
const {chromium}=createRequire(import.meta.url)('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const source=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06-A-AUDIT/evidence/retained-ledger.json')));
const final=JSON.parse(fs.readFileSync(path.join(root,'docs/V1.1/S06/evidence/final-20261205/debt-browser-result.json')));
const result={scenario:'S07-00 controlled source-loss import; original paid facts are not new transactions',checks:[],pageErrors:[],consoleErrors:[]};
const host=await startTestCenter({enabled:true,issuerDist:path.join(root,'apps/issuer/dist'),vmDist:path.resolve(root,'../s07-vm-ux-final/apps/investor-portal/dist')});
const base=host.scenes.find(s=>s.kind==='debt').origin;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on('dialog',d=>d.accept());
page.on('pageerror',e=>result.pageErrors.push(e.message));
page.on('console',m=>{if(m.type()==='error')result.consoleErrors.push(m.text())});
async function importState(state){
 const local=[['rwa-issuer-state-v4',JSON.stringify(state)],...Object.entries(source.business).filter(([k])=>k.startsWith('rwa-mock-order:')||['rwa-v11-joint-listings','rwa-v11-joint-applications'].includes(k)).map(([k,v])=>[k,JSON.stringify(v)])];
 const file=path.join(out,'history-precondition.tmp');
 fs.writeFileSync(file,JSON.stringify({version:1,local,session:[]}));
 await page.goto(base+'/test-console?session='+host.token);
 await page.locator('#import-file').setInputFiles(file);
 await page.getByText(/已导入 \d+ 个状态键/).waitFor();
 await page.locator('#enable').click();fs.unlinkSync(file);
 await page.goto(base+'/revenue');
 await page.waitForFunction(()=>localStorage.getItem('rwa-v11-joint-history-status')!==null);
}
async function login(channel,email){
 await page.goto(base+channel+'/account');
 await page.getByLabel('邮箱地址',{exact:true}).fill(email);
 await page.getByRole('button',{name:'获取验证码',exact:true}).click();
 await page.getByLabel('六位验证码',{exact:true}).fill('246810');
 await page.getByRole('checkbox',{name:'首次建号时确认已查看必要协议与隐私政策',exact:true}).check();
 await page.getByRole('button',{name:'验证并登录',exact:true}).click();
 await page.getByText(email+' · ',{exact:false}).first().waitFor();
}
try{
 const seed=structuredClone(final.issuer);seed.holderSnapshots=[];
 const before=JSON.stringify(seed.distributionPayments);
 await importState(seed);
 for(const [channel,email,holder] of [['/v/dubai-debt-b','alice.debt@example.test','HOL-3002'],['/m','carol.debt@example.test','HOL-3001']]){
  await login(channel,email);
  await page.goto(base+channel+'/investments/returns/'+encodeURIComponent('joint-claim:DST-1003:'+holder));
  const text=await page.locator('body').innerText();
  assert.match(text,/已支付/);assert.match(text,/200,000/);assert.match(text,/待核实/);
  assert.equal(await page.getByRole('button',{name:'领取本金',exact:true}).count(),0);
  await page.reload();
  assert.match(await page.locator('body').innerText(),/200,000/);
  await page.screenshot({path:path.join(out,channel==='/m'?'history-m-paid.png':'history-v-paid.png'),fullPage:true});
  result.checks.push({channel,case:'original paid principal retained, unknown basis, reload and no new Claim',pass:true});
 }
 await page.goto(base+'/revenue');
 assert.equal(await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('rwa-issuer-state-v4')).distributionPayments)),before);
 result.checks.push({case:'read-only views do not change original payments',pass:true});
 const unknown=structuredClone(seed);
 unknown.distributionPayments=unknown.distributionPayments.map(p=>p.batchId==='DST-1003'?{...p,status:'Unknown'}:p);
 for(const b of unknown.distributions)if(b.id==='DST-1003')for(const l of b.items){l.claimState='unknown';l.status='Unknown';}
 await importState(unknown);await login('/m','carol.debt@example.test');
 await page.goto(base+'/m/investments/returns/'+encodeURIComponent('joint-claim:DST-1003:HOL-3001'));
 assert.match(await page.locator('body').innerText(),/结果待核实/);
 assert.equal(await page.getByRole('button',{name:'领取本金',exact:true}).count(),0);
 await page.screenshot({path:path.join(out,'history-m-unknown.png'),fullPage:true});
 result.checks.push({case:'original Unknown remains unknown with no replacement request',pass:true});
 const missing=structuredClone(seed);missing.holders=[];
 await importState(missing);await login('/m','carol.debt@example.test');
 await page.goto(base+'/m/investments/returns/'+encodeURIComponent('joint-claim:DST-1003:HOL-3001'));
 assert.match(await page.locator('body').innerText(),/历史记录暂不可用/);
 assert.doesNotMatch(await page.locator('body').innerText(),/200,000/);
 await page.screenshot({path:path.join(out,'history-m-unavailable.png'),fullPage:true});
 result.checks.push({case:'missing ownership shows unavailable, discloses no financial record',pass:true});
 result.status='PASS';
}catch(e){result.status='FAIL';result.failure=e.stack;result.diagnostic=await page.evaluate(()=>({claims:JSON.parse(localStorage.getItem('rwa-v11-joint-claim-events')||'[]'),orders:Object.keys(localStorage).filter(k=>k.startsWith('rwa-mock-order:')).map(k=>JSON.parse(localStorage.getItem(k)))}));await page.screenshot({path:path.join(out,'history-failure.png'),fullPage:true});process.exitCode=1;}
finally{result.chrome=browser.version();fs.writeFileSync(path.join(out,'history-browser.json'),JSON.stringify(result,null,2));await browser.close();await host.close();console.log(JSON.stringify(result));}
