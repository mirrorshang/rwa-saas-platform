const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('C:/Users/82623/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const root = path.resolve(__dirname, '../../../..');
const source = path.resolve(root, '../s06a-debt-closure-remediation/docs/V1.1/S06-A/evidence/S06-A/chrome-profile-s06a-02');
const profile = path.join(__dirname, 'private-source-readback-02');
(async () => {
  // Read the retained profile through a COPY. The source profile is never opened or written.
  fs.cpSync(source, profile, { recursive: true });
  const server = http.createServer((req,res) => { res.writeHead(200, {'Content-Type':'text/html','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'"}); res.end('<!doctype html><title>Read-only retained ledger audit</title><p>Read-only audit of copied Sandbox profile.</p>'); });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(60196,'127.0.0.1',resolve);});
  let ctx;
  try {
    ctx = await chromium.launchPersistentContext(profile, {channel:'chrome',headless:true,args:['--no-first-run','--no-default-browser-check']});
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:60196/audit-ledger-read');
    const data = await page.evaluate(() => {
      const keys = Object.keys(localStorage).filter(k=>k.startsWith('rwa-'));
      const raw = localStorage.getItem('rwa-issuer-state-v4');
      const business = Object.fromEntries(keys.filter(k => k.startsWith('rwa-mock-order:') || k.startsWith('rwa-mock-distribution:') || /^rwa-v11-joint-(listings|applications|publications|income|claim-events|claim-outcomes|claim-funding)$/.test(k)).map(k => [k, JSON.parse(localStorage.getItem(k))])); return { keys, issuer: raw ? JSON.parse(raw) : null, business };
    });
    const result = {at:new Date().toISOString(),sourceProfile:source,mode:'copied-profile-read-only-no-business-operations',chrome:ctx.browser().version(),...data};
    fs.writeFileSync(path.join(__dirname,'retained-ledger.json'), JSON.stringify(result,null,2));
    console.log(JSON.stringify({chrome:result.chrome,keys:data.keys,collections:data.issuer&&Object.fromEntries(Object.entries(data.issuer).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length]))}));
  } finally { if(ctx) await ctx.close(); await new Promise(r=>server.close(r)); }
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
