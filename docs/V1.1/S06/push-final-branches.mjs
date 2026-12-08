import fs from 'node:fs';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const out=path.join(root,'docs/V1.1/S06/evidence/final-20261205');
const targets=[
 {end:'issuer',cwd:root,branch:'feat/v1.1-issuer-investment-disclosure-and-spv'},
 {end:'vm',cwd:path.resolve(root,'../s06-final-vm-closure'),branch:'feat/v1.1-vm-investment-disclosure-and-spv'}
];
const results=await Promise.all(targets.map(target=>new Promise(resolve=>{
 const head=execFileSync('git',['-C',target.cwd,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const ancestry=spawn('git',['-C',target.cwd,'merge-base','--is-ancestor','origin/'+target.branch,'HEAD']);
 ancestry.on('close',code=>{
  if(code!==0){resolve({...target,head,exit:code,error:'Not a fast forward; push not started'});return;}
  const started=new Date().toISOString();
  const args=['-c','http.version=HTTP/1.1','push','origin','HEAD:refs/heads/'+target.branch];
  const child=spawn('git',args,{cwd:target.cwd,windowsHide:true,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}});
  let output='',timedOut=false;
  child.stdout.on('data',bytes=>output+=bytes);child.stderr.on('data',bytes=>output+=bytes);
  const timer=setTimeout(()=>{
   timedOut=true;
   try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}
  },45000);
  child.on('close',exit=>{
   clearTimeout(timer);
   fs.writeFileSync(path.join(out,target.end+'-push.log'),output);
   const result={...target,head,args,started,finished:new Date().toISOString(),exit,timedOut};
   console.log(JSON.stringify(result));resolve(result);
  });
  child.on('error',error=>{clearTimeout(timer);resolve({...target,head,started,exit:null,error:error.message});});
 });
})));
fs.writeFileSync(path.join(out,'git-delivery-attempts.json'),JSON.stringify({
 note:'Earlier issuer pushes failed with connection reset and github.com:443 connection failure; an earlier stalled VM push was stopped. These final attempts are bounded, normal fast-forward pushes without force.',
 results
},null,2));
if(results.some(r=>r.exit!==0||r.timedOut||r.error))process.exitCode=1;
