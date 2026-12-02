import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {openBrowser,issuerRoot,sleep} from './s02-s03-browser-kit.mjs';import {startTestCenter} from './s03-test-host.mjs';
const out=path.join(issuerRoot,'docs/V1.1/evidence/JOINT-20261202',`final-ui-${Date.now()}`);const center=await startTestCenter({enabled:true});const b=await openBrowser(out,{base:center.scenes[0].origin,allowedOrigins:center.scenes.map(s=>s.origin)});let failure;
try{
 await b.goto(center.launch);for(const width of [1280,1440,1920]){await b.width(width);const p=await b.capture('center-'+width);assert.equal(p.overflow,false);assert.equal(await b.evaluate("document.querySelectorAll('#center-recipe option').length"),13)}
 await b.goto(center.scenes.find(s=>s.kind==='operations').origin+'/test-console');await b.press('启用联合测试');await b.goto(center.scenes.find(s=>s.kind==='operations').origin+'/m/account');
 const input=async(selector,value)=>{await b.evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`);await sleep(80)};
 await input('#account-email','s03-error@example.test');await b.press('获取验证码');await input('#account-code','000000');await b.press('验证并登录');
 const page=await b.capture('invalid-code');assert.match(page.text,/请输入已取得的六位验证码/);assert.doesNotMatch(page.text,/Mock|模拟|测试控制台/);assert.equal(page.overflow,false);
 assert.equal(await b.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('rwa-mock-account:')).length"),0);
 for(const route of ['/issuer?test=1','/m/account?demo=1','/demo']){await b.goto(route);const p=await b.capture('normal-'+route.split('?')[0].replaceAll('/','-'));assert.equal(await b.evaluate("!!document.querySelector('.demo-console,.demo-business,.mock-code')"),false);assert.doesNotMatch(p.text,/演示控制台|测试控制台|Mock/)}
 assert.equal(b.errors.length,0);
}catch(e){failure=e.stack;console.error(failure);process.exitCode=1}
finally{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({status:failure?'FAIL':'PASS',failure,pages:b.pages,errors:b.errors,steps:b.steps},null,2).replace(/session=[a-f0-9]{64}/g,'session=REDACTED'));await b.close();await center.close();console.log(JSON.stringify({out,status:failure?'FAIL':'PASS',pages:b.pages.length}))}
