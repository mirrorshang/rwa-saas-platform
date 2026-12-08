import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../..');
const issuer=path.join(root,'apps/issuer');
const vm=path.resolve(root,'../s06b-final-audit-vm/apps/investor-portal');
const tests=directory=>fs.readdirSync(path.join(directory,'src')).filter(name=>name.endsWith('.test.mjs')).map(name=>'src/'+name);
const commands=[
  ['issuer-tests',issuer,['--test',...tests(issuer)]],
  ['console-tests',root,['--test','docs/V1.1/joint-test-console.test.mjs']],
  ['issuer-typescript',issuer,['node_modules/typescript/bin/tsc','--noEmit']],
  ['issuer-build',issuer,['node_modules/vite/bin/vite.js','build','--outDir',path.join(here,'build/issuer')]],
  ['vm-tests',vm,['--test',...tests(vm)]],
  ['vm-typescript',vm,['node_modules/typescript/bin/tsc','--noEmit']],
  ['vm-build',vm,['node_modules/vite/bin/vite.js','build','--base','/investor/','--outDir',path.join(here,'build/vm')]],
];
const results=[];
for(const [name,cwd,args] of commands){
  const started=new Date().toISOString();
  const execution=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:180000,maxBuffer:16000000});
  const output=(execution.stdout||'')+(execution.stderr||'');
  fs.writeFileSync(path.join(here,name+'.log'),output);
  const summary={name,cwd,args,started,finished:new Date().toISOString(),exitCode:execution.status,error:execution.error?.message,head:spawnSync('git',['-C',cwd,'rev-parse','HEAD'],{encoding:'utf8'}).stdout.trim()};
  for(const key of ['tests','pass','fail','skipped','cancelled','todo'])summary[key]=Number(output.match(new RegExp('(?:#|ℹ) '+key+' (\\d+)'))?.[1]||0);
  results.push(summary);
  console.log(JSON.stringify(summary));
}
fs.writeFileSync(path.join(here,'independent-checks.json'),JSON.stringify(results,null,2));
if(results.some(result=>result.exitCode!==0))process.exitCode=1;
