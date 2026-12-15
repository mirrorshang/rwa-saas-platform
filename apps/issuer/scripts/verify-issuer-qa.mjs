import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
// Run against the local Issuer candidate host with Playwright and Chrome available.
// ISSUER_URL selects a loopback origin. ISSUER_SHOTS optionally saves evidence outside the repo.
const {chromium}=createRequire(import.meta.url)('playwright');
const url=new URL(process.env.ISSUER_URL || 'http://127.0.0.1:5195');
assert.equal(url.hostname,'127.0.0.1');
const browser=await chromium.launch({headless:true,channel:process.env.ISSUER_BROWSER || 'chrome'});
const cases=process.argv.slice(2);
async function check(name, run) {
 if(cases.length&&!cases.includes(name))return;
 const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 const errors=[];
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 const p=await ctx.newPage();
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(3500);
 const goto=async(mode='')=>{await p.goto(url.origin+'/issuer'+(mode?'?closureDemo='+mode:''),{timeout:25000});};
 const txt=t=>p.getByText(t,{exact:true}).first();
 const click=async t=>txt(t).click();
 const field=i=>p.locator('input:visible,textarea:visible,select:visible').nth(i);
 const fill=(i,v)=>field(i).fill(v);
 const select=(i,index)=>field(i).selectOption({index});
 const has=async t=>p.getByText(t).first().waitFor({state:'visible'});
 const shot=async label=>{if(process.env.ISSUER_SHOTS)await p.screenshot({animations:"disabled",path:path.join(process.env.ISSUER_SHOTS,name+'-'+label+'.png')});};
 try{
  await run({p,goto,txt,click,field,fill,select,has,shot});
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
 }catch(e){
  console.error('FAIL',name,p.url(),e.message,errors);
  console.error((await p.locator('body').innerText()).slice(-320));
  await shot('failed');process.exitCode=1;
 }finally{await ctx.close();}
}
try{
await check('delivery',async({goto,click,fill,has,shot})=>{
 await goto('exception');await click('投资者与认购');await fill(0,'ORD-3001');await click('ORD-3001');
 await has('ORD-3001 · 结果待核实');await has('Mint数量与原Token记录冲突');await shot('order');
 await click('查看原登记');await has('交付待核实');await has('登记有效');await shot('holder');
});
await check('rent',async({p,goto,click,fill,select,has,shot})=>{
 await goto('normal');await click('上报实际租金');
 await p.getByText('上报实际租金',{exact:true}).last().click();
 await fill(6,'800');await fill(7,'200');await select(8,1);await click('保存租金上报');
 await click('核对收益来源');await has('确认收益');await has('600 USDT');await has('PF-RENT-PROOF');await shot('review');
 await click('取消');await click('核对收益来源');await click('返回修改');
 await p.locator('input[type=number]').first().fill('900');await click('保存修改');
 await click('核对收益来源');await has('700 USDT');await click('确认收益');
 await click('核对并试算');await has('17.5 USDT');await shot('preview');
});

async function onboard({goto,fill,click,p,field}) {
 await goto();await fill(0,'issuer.qa@example.test');await click('获取验证码');
 await fill(1,'246810');await click('登录并体验新企业');await click('创建并认证企业');
 await assist(p,click,'填充企业资料');
 for(let i=0;i<4;i++)await click('保存并继续');
 await field(0).check();await field(1).check();await click('提交认证申请');
 await click('套餐订阅');await click('订阅 Standard');
}
async function assist(p,click,action){
 await p.getByRole('button',{name:/演示助手/}).last().click();
 await click(action);await p.getByText('×',{exact:true}).last().click();
}
async function site({fill,click}) {
 await fill(1,'测试住宅');await fill(2,'demo-homes');await click('保存配置');
}
await check('portal',async ui=>{
 await onboard(ui);await ui.click('投资者门户');await site(ui);
 await ui.has('已保存网站地址');await ui.shot('saved');
 assert.equal(await ui.txt('打开投资者网站').isEnabled(),true);
 assert.equal(await ui.txt('复制网站地址').isEnabled(),true);
 await ui.fill(1,'新名称');assert.equal(await ui.txt('复制网站地址').isEnabled(),false);
 await ui.click('取消修改');assert.equal(await ui.field(1).inputValue(),'测试住宅');
});
await check('draft',async ui=>{
 const {p,click,has,fill,field,select,shot}=ui;
 await onboard(ui);await click('资产与发行');await click('创建资产');
 await assist(p,click,'填充当前资产模板');await click('保存资产草稿');
 await has('资产详情');await has('当前缺项');await shot('asset');
 await click('编辑资产资料');
 const png=await p.screenshot({clip:{x:0,y:0,width:400,height:240}});
 await p.locator('input[type=file]').last().setInputFiles({name:'demo.png',mimeType:'image/png',buffer:png});
 await has('demo.png');await p.getByRole('button',{name:/保存.*(资产|修改)/}).last().click();
 await click('完成资料检查');await click('配置权益结构');await assist(p,click,'填充当前权益模板');
 for(const [index,date] of [[16,'2027-01-01'],[9,'2027-01-01'],[10,'2027-01-31'],[11,'2027-02-28']])await fill(index,date);
 await select(12,2);await select(13,1);await select(14,1);await click('保存权益草稿');
 await has('权益结构详情');await shot('rights');await click('完成权益检查');await click('发行管理');
 await p.getByRole('button',{name:/新建.*发行/}).click();await assist(p,click,'填充发行方案');
 await fill(7,'2026-12-15');await fill(8,'2026-12-30');
 await p.getByRole('button',{name:/保存.*发行.*草稿/}).click();
 await has('发行档案详情');const original=p.url();await shot('offering');
 await click('配置投资者门户');await p.reload();await site(ui);
 await has('当前适用条件全部通过');assert.equal(p.url(),original);await shot('corrected');
 await field(0).check();await click('确认并发起演示发行');await click('完成演示发行');
 await has('已发布 · 固定发行档案');await click('进入项目运营');await has('认购中');
});

await check('history',async({goto,click,has,shot,p})=>{
 await goto();await click('体验 V1.1 标准验收数据');await click('核对并试算');
 await has('无需履约');await has('已逾期');
 assert.ok(!(await p.locator('.po-plan').allInnerTexts()).join('').includes('2026-11-01'));
 await p.getByText('无需履约',{exact:true}).first().scrollIntoViewIfNeeded();
 await shot('past');
});
await check('table',async({goto,click,p,shot})=>{
 await goto();await click('体验 V1.1 标准验收数据');await click('Token 管理');await click('交易记录');
 const notes=p.getByText('申请金额 · 未计实付',{exact:true});
 await notes.first().waitFor();
 for(const width of [1280,1366,1440,1920]){
  await p.setViewportSize({width,height:800});await notes.first().scrollIntoViewIfNeeded();await shot(String(width));
  const fits=await notes.evaluateAll(rows=>rows.every(el=>{
   const range=document.createRange();range.selectNodeContents(el);
   const cell=el.closest('td').getBoundingClientRect();
   return [...range.getClientRects()].every(r=>r.left>=cell.left&&r.right<=cell.right);
  }));
  assert.ok(fits,'refund note overflows at '+width);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
});
}finally{await browser.close();}
