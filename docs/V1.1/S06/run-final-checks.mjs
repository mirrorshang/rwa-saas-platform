import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const vm=path.resolve(root,'../s06-final-vm-closure');
const out=path.join(root,'docs/V1.1/S06/evidence/final-20261205');
fs.mkdirSync(out,{recursive:true});
const git=(cwd,...args)=>spawnSync('git',['-C',cwd,...args],{encoding:'utf8'}).stdout.trim();
const commands=[
 ['issuer-tests',root+'/apps/issuer',['--test',...fs.readdirSync(root+'/apps/issuer/src').filter(f=>f.endsWith('.test.mjs')).map(f=>'src/'+f)]],
 ['console-tests',root,['--test','docs/V1.1/joint-test-console.test.mjs']],
 ['vm-tests',vm+'/apps/investor-portal',['--test',...fs.readdirSync(vm+'/apps/investor-portal/src').filter(f=>f.endsWith('.test.mjs')).map(f=>'src/'+f)]],
 ['issuer-ts',root+'/apps/issuer',['node_modules/typescript/bin/tsc','-b']],
 ['vm-ts',vm+'/apps/investor-portal',['node_modules/typescript/bin/tsc','-b']],
 ['issuer-build',root+'/apps/issuer',['node_modules/vite/bin/vite.js','build','--outDir',out+'/build/issuer']],
 ['vm-build',vm+'/apps/investor-portal',['node_modules/vite/bin/vite.js','build','--base','/investor/','--outDir',out+'/build/vm']]
];
const results=[];
const selected=process.argv.slice(2);
for(const [name,cwd,args] of commands.filter(([name])=>!selected.length||selected.includes(name))){
 const started=new Date().toISOString();
 const r=spawnSync(process.execPath,args,{cwd,encoding:'utf8',maxBuffer:20e6,timeout:180000});
 fs.writeFileSync(path.join(out,name+'.log'),(r.stdout||'')+(r.stderr||''));
 results.push({name,cwd,args,started,finished:new Date().toISOString(),exit:r.status,error:r.error?.message});
 console.log(name,r.status);
}
fs.writeFileSync(path.join(out,selected.length?'checks-followup.json':'checks.json'),JSON.stringify({issuerHead:git(root,'rev-parse','HEAD'),issuerDiff:git(root,'diff','--stat'),vmHead:git(vm,'rev-parse','HEAD'),results},null,2));
if(results.some(r=>r.exit!==0))process.exitCode=1;
