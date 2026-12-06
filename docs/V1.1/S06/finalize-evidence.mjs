import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const vm=path.resolve(root,'../s06-final-vm-closure');
const out=path.join(root,'docs/V1.1/S06/evidence/final-20261205');
const git=(cwd,...args)=>execFileSync('git',['-C',cwd,...args],{encoding:'utf8',maxBuffer:20e6}).trim();
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const assets=[];
for(const end of ['issuer','vm']){
 const dir=path.join(out,'build',end),html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 assets.push({end,file:'index.html',sha256:sha(Buffer.from(html))});
 for(const file of new Set([...html.matchAll(/(?:src|href)="[^"]*?assets\/([^"]+)"/g)].map(m=>m[1]))){
  const bytes=fs.readFileSync(path.join(dir,'assets',file));
  assets.push({end,file,bytes:bytes.length,sha256:sha(bytes)});
 }
}
const residential=JSON.parse(fs.readFileSync(path.join(out,'residential-browser-result.json')));
const debt=JSON.parse(fs.readFileSync(path.join(out,'debt-browser-result.json')));
fs.writeFileSync(path.join(out,'build-provenance.json'),JSON.stringify({
 issuerSource:'95fb0ce2ee0c7beead55a1ce96d16ed0d7e384f6',vmSource:git(vm,'rev-parse','HEAD'),assets,
 residentialEvidenceSource:{issuer:residential.head,vm:residential.vmHead},
 debtEvidenceSource:{issuer:debt.issuerHead,vm:debt.vmHead},
 residentialReuseDiff:git(vm,'diff','30e3468ab19a1f709dc128f2b8246dce53865a42','HEAD','--','apps/investor-portal/src'),
 note:'Residential evidence remains bound to its original SHA. Final VM differs only in principal button label; current debt browser and VM tests cover the final commit. VM logs correspond to checks-followup.json.'
},null,2));
const files=fs.readdirSync(out).filter(name=>fs.statSync(path.join(out,name)).isFile()&&name!=='evidence-manifest.json');
fs.writeFileSync(path.join(out,'evidence-manifest.json'),JSON.stringify({
 generatedAt:new Date().toISOString(),
 files:files.map(file=>{const bytes=fs.readFileSync(path.join(out,file));return{file,bytes:bytes.length,sha256:sha(bytes)};})
},null,2));
console.log(JSON.stringify({assets:assets.length,files:files.length}));
