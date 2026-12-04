const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(__dirname,'../../..'),issuer=path.join(root,'apps/issuer'),out=path.join(__dirname,'evidence/S06-B');fs.mkdirSync(out,{recursive:true});
const jobs=[
 ['issuer-tests',issuer,['--test',...fs.readdirSync(path.join(issuer,'src')).filter(n=>n.endsWith('.test.mjs')).map(n=>'src/'+n)]],
 ['console-tests',root,['--test','docs/V1.1/joint-test-console.test.mjs']],
 ['typescript',issuer,['node_modules/typescript/bin/tsc','--noEmit']],
 ['build',issuer,['node_modules/vite/bin/vite.js','build']]
];
const archive=path.join(out,"attempt-"+Date.now());if(fs.existsSync(path.join(out,"checks.json"))){fs.mkdirSync(archive);for(const name of fs.readdirSync(out))if(/^(issuer-tests|console-tests|typescript|build|checks)\.(txt|json)$/.test(name))fs.copyFileSync(path.join(out,name),path.join(archive,name));}
const result=[];
for(const [name,cwd,args] of jobs){const startedAt=new Date().toISOString(),p=cp.spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:180000,windowsHide:true});fs.writeFileSync(path.join(out,name+'.txt'),p.stdout+p.stderr);const stats=Object.fromEntries(['tests','pass','fail','skipped','cancelled','todo'].map(k=>[k,Number((p.stdout.match(new RegExp('(?:ℹ|#) '+k+' (\\d+)'))||[])[1]||0)]));result.push({name,command:'node '+args.join(' '),cwd,startedAt,exitCode:p.status,error:p.error?.message,...stats});console.log(JSON.stringify(result.at(-1)));}fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));if(result.some(r=>r.exitCode!==0))process.exitCode=1;
