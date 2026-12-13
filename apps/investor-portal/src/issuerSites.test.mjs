import test from 'node:test';
import assert from 'node:assert/strict';
import {readSavedSite} from './issuerSites.ts';
test('site routing requires the exact saved tenant and never substitutes a default issuer',()=>{
 const rows=[{schemaVersion:1,issuerId:'TENANT-A',slug:'alpha-site',name:'Alpha',logo:'',publications:[],issues:[]}];
 const storage={getItem:()=>JSON.stringify(rows)};
 assert.equal(readSavedSite(storage,'alpha-site').issuerId,'TENANT-A');
 assert.equal(readSavedSite(storage,'other-site'),undefined);
 assert.equal(readSavedSite(storage,'harbor'),undefined);
 rows.push({...rows[0],issuerId:'TENANT-B'});
 assert.throws(()=>readSavedSite(storage,'alpha-site'),/冲突/);
});
