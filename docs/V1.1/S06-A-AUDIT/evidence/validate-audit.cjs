const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=__dirname,dir=path.dirname(out);
const reports=['S06-A-INDEPENDENT-CODE-AUDIT.md','S06-A-DEBT-LEDGER-AUDIT.md','S06-A-RECORD-DATE-SNAPSHOT-AUDIT.md','S06-A-EXCEPTION-RISK-CLASSIFICATION.md','S06-A-REGRESSION-VERIFICATION.md','S06-A-PRODUCT-ACCEPTANCE-RECOMMENDATION.md'];
const checks=[];
for(const report of reports){const content=fs.readFileSync(path.join(dir,report),'utf8');assert(content.length>500,report);assert(!content.includes('<!-- INTEREST_TABLE -->'));for(const m of content.matchAll(/\]\(([^)]+)\)/g)){const target=m[1].split('#')[0];if(!/^https?:/.test(target))assert(fs.existsSync(path.resolve(dir,target)),report+': missing '+target);}checks.push(report);}
for(const f of fs.readdirSync(out).filter(f=>f.endsWith('.json')))JSON.parse(fs.readFileSync(path.join(out,f),'utf8'));
const x=JSON.parse(fs.readFileSync(path.join(out,'ledger-analysis.json'),'utf8'));
assert.equal(x.summary.events,12);assert.equal(x.summary.days,365);assert.equal(x.summary.interest,48000);assert.equal(x.summary.paidInterest,48000);assert.equal(x.summary.principal,400000);assert.equal(x.summary.eventChecks,true);assert.equal(x.summary.paymentBatchHolderUnique,true);
assert.equal(x.probes.partial.overpay,200000);assert.equal(x.probes.partial.confirmation,true);assert.equal(x.probes.partial.payment,true);assert.deepEqual(x.probes.partial.validationAfter,[]);
assert.equal(x.probes.historical.nativeTokenDelivery.tokensBefore,0);assert.equal(x.probes.historical.nativeTokenDelivery.tokensInBackdatedSnapshot,2000);
const hash=JSON.parse(fs.readFileSync(path.join(out,'source-evidence-sha256.json'),'utf8'));assert(hash.every(r=>r.contentEqualIgnoringCRLF));
const browser=JSON.parse(fs.readFileSync(path.join(out,'browser-readback.json'),'utf8'));assert.equal(browser.steps.length,6);assert.equal(browser.pageErrors.length,0);assert(browser.steps[4].body.includes('Dubai Property A LLC'));assert(browser.steps[3].body.includes('TOK-3004'));
const result={at:new Date().toISOString(),status:'AUDIT_ARTIFACTS_VALIDATED',reports:checks,sourceEvidenceCount:hash.length,ledgerSampleReconciled:true,safetyCounterexamplesConfirmed:true,browserReadbackPoints:6,productAcceptance:'FAIL/PARTIAL; do not close S06'};
fs.writeFileSync(path.join(out,'audit-validation.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
