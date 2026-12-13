import test from 'node:test';
import assert from 'node:assert/strict';
import {acceptanceSandbox} from './acceptanceSandbox.ts';
import {saveIssuerSite,readIssuerSites,publishIssuerSite} from './issuerSite.ts';
import {savedSiteOfferings} from '../../investor-portal/src/issuerSites.ts';

test('saved site aliases only this tenant public publications without copying its internal ledger',()=>{
 const state=acceptanceSandbox(),m=new Map(),storage={getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};
 const result=saveIssuerSite(state,{name:'本企业投资站',slug:'acceptance-site',logo:''},storage);
 assert.equal(result.error,undefined);
 const sites=readIssuerSites(storage);
 assert.equal(sites[0].issuerId,state.company.registration);
 assert.equal(sites[0].name,'本企业投资站');
 assert.ok(sites[0].publications.length);
 assert.ok(sites[0].publications.every(row=>row.dto.issuer.slug==='acceptance-site'));
 assert.ok(!JSON.stringify(sites).includes(state.investors[0].name));
 const first=savedSiteOfferings(sites[0],{residence:'',debt:''});
 assert.ok(first.length);
 assert.ok(first.find(o=>o.category==='住宅物业').siteImages.length);
 const envelope=sites[0].publications.find(e=>e.dto.source.offeringId==='SBO-RE-A');
 envelope.sale.paused=true;envelope.sale.effectiveEnd='2027-03-28';
 const paused=savedSiteOfferings(sites[0],{residence:'',debt:''}).find(o=>o.id.endsWith('--SBO-RE-A'));
 assert.equal(paused.status,'暂停');assert.equal(paused.closesAt,'2027-03-28');assert.equal(paused.maxUnits,0);
 const other=structuredClone(state);other.company.registration='SECOND-TENANT';
 assert.match(saveIssuerSite(other,{name:'另一企业',slug:'acceptance-site',logo:''},storage).error,/占用/);
 other.portal.saved=false;assert.equal(publishIssuerSite(storage,other),false);
});
