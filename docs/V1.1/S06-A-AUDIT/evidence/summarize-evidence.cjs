const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const out=__dirname,root=path.resolve(out,'../../../..');
const files=['docs/V1.1/S06/evidence/S06/combined-session.json','docs/V1.1/S06/evidence/S06/debt-session.json','docs/V1.1/S06-A/evidence/S06-A/debt-closure-session.json','docs/V1.1/S06-A/evidence/S06-A/debt-closure-session-02.json'];
const summary=files.map(file=>{const j=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));return {file,actions:j.actions.length,first:j.actions[0]?.at,last:j.actions.at(-1)?.at,consoleCounts:Object.entries((j.consoleErrors||[]).reduce((a,e)=>(a[e.text]=(a[e.text]||0)+1,a),{})),httpErrors:j.httpErrors,failedRequests:j.failedRequests,selected:j.actions.map((a,i)=>({index:i,at:a.at,step:a.step,command:a.command,url:a.state?.url})).filter(a=>a.command&&(JSON.stringify(a.command).match(/扫描|nth=|逐期模拟剩余|更新清偿|到期 Token|确认 Sandbox|FILE-179635|上传/)||a.step==='screenshot'))};});
fs.writeFileSync(path.join(out,'historical-log-index.json'),JSON.stringify(summary,null,2));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const index=[];
for(const dir of ['docs/V1.1/S06','docs/V1.1/S06-A']){for(const name of fs.readdirSync(path.join(root,dir)).filter(n=>n.endsWith('.md'))){const f=dir+'/'+name;index.push({file:f,sha256:sha(path.join(root,f))});}}
for(const name of fs.readdirSync(path.join(root,'docs/V1.1/S06-A/evidence/S06-A')).filter(n=>n.endsWith('.png'))){const f='docs/V1.1/S06-A/evidence/S06-A/'+name;index.push({file:f,sha256:sha(path.join(root,f))});}
for(const f of files)index.push({file:f,sha256:sha(path.join(root,f))});
fs.writeFileSync(path.join(out,'source-evidence-sha256.json'),JSON.stringify(index,null,2));
const a=JSON.parse(fs.readFileSync(path.join(out,'ledger-analysis.json'),'utf8'));
const heading='| 期间 | 天数 | Record Date | 应付/已付 U | 批次 | 快照 | Carol U | Alice U | 支付方式 | 付款 ID |\n|---|---:|---|---:|---|---|---:|---:|---|---|\n';
const rows=a.ledger.map(r=>'| '+[r.period,r.days,r.recordDate,r.actual.toFixed(6),r.batch,r.snapshot,r.lines.find(l=>l.holder==='HOL-3001').amount.toFixed(6),r.lines.find(l=>l.holder==='HOL-3002').amount.toFixed(6),r.method==='claim'?'Claim，均 paid':'直接支付，均已付',r.lines.flatMap(l=>l.payments.map(p=>p.id)).sort().join(', ')].join(' | ')+' |').join('\n');
fs.writeFileSync(path.join(out,'interest-ledger-table.md'),heading+rows+'\n');
console.log(JSON.stringify({reportsAndEvidenceHashed:index.length,logs:summary.map(x=>({file:x.file,actions:x.actions})),tableRows:a.ledger.length}));
