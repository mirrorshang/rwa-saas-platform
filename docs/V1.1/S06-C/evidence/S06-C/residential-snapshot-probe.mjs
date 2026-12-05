import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const root='D:/360MoveData/Users/82623/Documents/ChatGPT/RWA SAAS/.worktrees/s06c-unified-distribution-safety/';
const issuerSource=process.argv[2]||root+'docs/V1.1/S06-B-FINAL-AUDIT/evidence/residential-browser-result.json';
const offeringId=process.argv[3]||'OFF-3001';
const recordDate=process.argv[4]||'2026-12-15';
const m03=await import(pathToFileURL(root+'apps/issuer/src/issuerModule03.ts'));
const m04=await import(pathToFileURL(root+'apps/issuer/src/issuerModule04.ts'));
const m01=await import(pathToFileURL(root+'apps/issuer/src/issuerModule01.ts'));
const hist=await import(pathToFileURL(root+'apps/issuer/src/holderHistory.ts'));
const {emptyState}=await import(pathToFileURL(root+'apps/issuer/src/data.ts'));
const raw=JSON.parse(fs.readFileSync(issuerSource,'utf8'));
const source=raw.issuer||raw;
function base(){
  const state=structuredClone(source);
  for(const key of ['holderSnapshots','distributions','distributionPayments','investorIncomes','rentReports','debtSchedules','debtInterestEvents','debtCompletions'])state[key]=[];
  return state;
}
function run(kind){
  let state=base(), checks=[];
  const op=(name,result)=>{checks.push({name,changed:result.changed,error:result.error||null});if(result.changed)state=result.state;return result};
  op('create snapshot',m03.createHolderSnapshot(state,offeringId,recordDate,'2026-12-16T00:00:00+08:00'));
  const snapshot=state.holderSnapshots.find(row=>row.offeringId===offeringId&&row.recordDate===recordDate);
  if(!snapshot)return {kind,checks,setupBlocked:true};
  const originalLines=structuredClone(snapshot.lines);
  if(kind==='missing-mint-history')state.tokens=state.tokens.filter(token=>token.operation!=='Mint / 交付');
  else {snapshot.lines[0].rights=150000;snapshot.lines[1].rights=50000}
  try{hist.verifyHolderSnapshot(state,snapshot);checks.push({name:'verifyHolderSnapshot',accepted:true})}catch(error){checks.push({name:'verifyHolderSnapshot',accepted:false,error:String(error)})}
  const loaded=m01.parseIssuerState(m01.serializeIssuerState(state),'v4',emptyState);
  checks.push({name:'parse after corruption',source:loaded.source,issue:loaded.issue||null});
  const offering=state.offerings.find(row=>row.id===offeringId);
  const asset=state.assets.find(row=>row.id===offering.assetId);
  const currency=asset?.details?.netRentCurrency||asset?.details?.monthlyRentCurrency||'AED';
  const report=op('create rent report',m04.createRentReport(state,{offeringId,period:recordDate.slice(0,7),recordDate,sourceAmount:8500,sourceCurrency:currency,exchangeRate:4.25,deductionsU:0,proofFile:{id:'AUDIT-PROOF',name:'audit-proof.pdf',category:'收益依据',status:'可引用'},at:'2026-12-16T00:00:00+08:00'}));
  const reportId=state.rentReports.at(-1)?.id;
  op('confirm rent report',m04.confirmRentReport(state,reportId,'2026-12-16T00:00:00+08:00'));
  const batch=op('create rent batch',m04.createRentBatch(state,reportId,'2026-12-16T00:00:00+08:00','claim'));
  const batchId=state.distributions.at(-1)?.id;
  op('confirm rent batch',m04.confirmRentBatch(state,batchId));
  op('fund claim batch',m04.fundClaimBatch(state,batchId,'2026-12-16T00:00:00+08:00'));
  const holderId=originalLines[0].holderId;
  op('claim request',m04.recordClaimRequest(state,batchId,holderId,'AUDIT-CLAIM-'+kind,'2026-12-16T00:00:00+08:00'));
  op('claim paid',m04.recordClaimOutcome(state,batchId,holderId,'AUDIT-CLAIM-'+kind,'paid','2026-12-16T00:00:00+08:00'));
  return {kind,source:issuerSource,offeringId,recordDate,originalLines,corruptedLines:snapshot.lines,checks,items:state.distributions.at(-1)?.items,payments:state.distributionPayments,incomes:state.investorIncomes,validation:m01.validateIssuerState(state)};
}
console.log(JSON.stringify({note:'只读内存探针；不写原始账本或业务源码',results:[run('missing-mint-history'),run('corrupted-snapshot')]},null,2));

