import { createHolderSnapshot } from "../../../apps/issuer/src/issuerModule03.ts";
import { createDebtInterestBatch, createDebtPrincipalBatch, confirmDebtBatch } from "../../../apps/issuer/src/issuerModule05.ts";
import { payMockDistributionLine } from "../../../apps/issuer/src/issuerModule04.ts";
import fs from "node:fs";
import { serializeIssuerState } from "../../../apps/issuer/src/issuerModule01.ts";
const original=JSON.parse(fs.readFileSync(new URL("../S06-A-AUDIT/evidence/retained-ledger.json",import.meta.url))).issuer;
export function createS06BFixture(kind) {
 let s=structuredClone(original);
 s.debtCompletions=[];s.holders=s.holders.map(h=>{const a=s.allocations.find(a=>a.id===h.allocationId);return {...h,rights:a.rights,tokens:a.quantity,registration:"登记有效",reconciliation:"一致",lock:"锁定中"}});
 s.tokens=s.tokens.filter(t=>t.operation==="Mint / 交付");
 if(kind!=="disposal")for(const k of ["holderSnapshots","distributions","distributionPayments","investorIncomes"])s[k]=[];
 if(kind==="partial"){const id=s.holders[0].orderId;s.holders=s.holders.slice(0,1);for(const k of ["orders","allocations","tokens","payments"])s[k]=s[k].filter(r=>r.orderId===id||r.id===id);}
 if(kind==="late-delivery"){s.tokens.find(t=>t.orderId===s.holders[0].orderId).time="2027-01-02T12:00:00+08:00";s.sandboxClock="2027-02-02";}
 if(kind==="transfer" || kind==="transferred-disposal" || kind==="full-transfer-disposal"){const [a,b]=s.holders;const orderId=a.orderId;s.orders=s.orders.filter(o=>o.id===orderId);s.allocations=s.allocations.filter(o=>o.orderId===orderId);s.payments=s.payments.filter(o=>o.orderId===orderId);s.tokens=s.tokens.filter(o=>o.orderId===orderId);Object.assign(s.orders[0],{requested:4000,confirmed:4000,amount:400000});Object.assign(s.payments[0],{expected:400000,received:400000});Object.assign(s.allocations[0],{quantity:4000,rights:400000});s.tokens[0].amount=4000;Object.assign(b,{orderId:"S06B-TRANSFER-1",allocationId:undefined,registrationEventId:"S06B-TRANSFER-1",effectiveAt:"2027-06-01T12:00:00+08:00"});s.tokens.push({id:"S06B-TRANSFER-1",offeringId:a.offeringId,orderId,sourceHolderId:a.id,targetHolderId:b.id,sequence:1,operation:"Transfer / 转让",amount:2000,status:"模拟确认",time:b.effectiveAt,tx:"SANDBOX-S06B-TRANSFER"});}
 if(kind==="template"){const asset=structuredClone(s.assets[0]),i=structuredClone(s.instruments[0]);asset.id="AST-S06B-TEMPLATE";asset.code=asset.id;asset.name="S06-B 模板恢复资产";asset.files=asset.files.map(f=>({...f,id:"S06B-"+f.id}));i.id="INS-S06B-TEMPLATE";i.assetId=asset.id;i.name="S06-B 模板恢复债权";i.used=0;i.status="Draft";i.files=i.files.map(f=>({...f,id:"S06B-"+f.id}));i.mappingBasisFileId="S06B-"+i.mappingBasisFileId;s.assets.push(asset);s.instruments.push(i);}

 if(kind==="full-transfer-disposal"){s.holders[0].rights=0;s.holders[0].tokens=0;s.holders[1].rights=400000;s.holders[1].tokens=4000;s.tokens.find(t=>t.id==="S06B-TRANSFER-1").amount=4000;}
 if(kind==="transferred-disposal" || kind==="full-transfer-disposal"){
  for(const event of [...s.debtInterestEvents]){
   s=createHolderSnapshot(s,"OFF-3001",event.recordDate,"2027-12-01").state;
   const made=createDebtInterestBatch(s,event.id);if(!made.changed)throw Error(made.error);s=made.state;
   const batch=s.distributions.at(-1);s=confirmDebtBatch(s,batch.id).state;
   for(const line of batch.items)s=payMockDistributionLine(s,batch.id,line.holderId,batch.id+":"+line.holderId,"success","2027-12-01").state;
  }
  s=createHolderSnapshot(s,"OFF-3001","2027-12-01","2027-12-01").state;s=createDebtPrincipalBatch(s,"OFF-3001").state;
  const batch=s.distributions.at(-1);s=confirmDebtBatch(s,batch.id).state;
  for(const line of batch.items)s=payMockDistributionLine(s,batch.id,line.holderId,batch.id+":"+line.holderId,"success","2027-12-01").state;
 }
 if(!["full-transfer-disposal","transferred-disposal","partial","late-delivery","transfer","template","disposal"].includes(kind))throw Error("Unsupported fixture");
 return JSON.parse(serializeIssuerState(s));
}
