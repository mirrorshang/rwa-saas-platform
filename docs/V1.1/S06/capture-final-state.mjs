import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..'),repo=path.resolve(root,'../..');
const git=(at,...args)=>execFileSync('git',['-C',at,...args],{encoding:'utf8',maxBuffer:20e6}).trim();
const trees=git(repo,'worktree','list','--porcelain').split('\n\n').map(block=>{
 const lines=block.split('\n'),location=lines.find(l=>l.startsWith('worktree '))?.slice(9);
 if(!location)return null;
 const diff=git(location,'diff','--binary','HEAD');
 return {path:location,head:git(location,'rev-parse','HEAD'),branch:git(location,'branch','--show-current'),
  status:git(location,'status','--short'),trackedDiffSha256:createHash('sha256').update(diff).digest('hex')};
}).filter(Boolean);
const vm=path.resolve(root,'../s06-final-vm-closure');
const equivalence={
 vmComparedToS05:git(vm,'diff','--name-only','91b2a94d31c91561293e4cb98c91d6a509438204','HEAD','--','apps/investor-portal/src'),
 issuerChangesFromC:git(root,'diff','--name-only','5e4cd7f2654114bca461363651be9c1014ea1f46','HEAD','--','apps/issuer/src'),
 preservedFrozenPathsDiff:git(root,'diff','--name-only','b5a67656c7806d9ea977f6dcc9ad2be603b5ab1d','HEAD','--','docs/V1.0','prototypes','apps/website'),
 cBranches:git(repo,'branch','-a','--contains','5e4cd7f2654114bca461363651be9c1014ea1f46')
};
fs.writeFileSync(path.join(root,'docs/V1.1/S06/evidence/final-20261205/worktree-and-source-state.json'),JSON.stringify({at:new Date().toISOString(),trees,equivalence},null,2));
console.log(JSON.stringify({worktrees:trees.length,vmSourceIdenticalToS05:!equivalence.vmComparedToS05,frozenDiff:equivalence.preservedFrozenPathsDiff}));
