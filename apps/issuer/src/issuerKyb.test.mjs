import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyState } from './data.ts';
import { submitKybApplication } from './issuerKyb.ts';
import { createJointScenario } from '../../../docs/V1.1/joint-test-scenarios.mjs';

test('KYB cannot skip mandatory steps by jumping to confirmation', () => {
  const prepared = createJointScenario('residential').issuer;
  prepared.kybFiles = ['registration-sample.pdf'];
  const company = prepared.company;
  for (const key of ['name', 'type', 'country', 'registration', 'address', 'industry', 'description', 'representative', 'contact', 'email']) {
    assert.equal(submitKybApplication(prepared, { ...company, [key]: ' ' }, [true, true], 'KYB-1').changed, false, key);
  }
  assert.equal(submitKybApplication(prepared, { ...company, email: 'not-an-email' }, [true, true], 'KYB-1').changed, false);
  assert.equal(submitKybApplication({ ...prepared, kybFiles: [] }, company, [true, true], 'KYB-1').changed, false);
  assert.equal(submitKybApplication(prepared, company, [true, false], 'KYB-1').changed, false);
  assert.equal(emptyState.kybStatus, '未创建');
});

test('KYB repeated submissions preserve original application and reviewed company data', () => {
  const prepared = createJointScenario('debt').issuer;
  prepared.kybFiles = ['TEST-DXB-DEBT-B-20261201-企业注册证明.pdf'];
  const first = submitKybApplication(prepared, prepared.company, [true, true], 'KYB-1');
  assert.equal(first.changed, true);
  assert.equal(first.state.kybApplication, 'KYB-1');
  const repeated = submitKybApplication(first.state, { ...prepared.company, name: 'Changed Company' }, [true, true], 'KYB-2');
  assert.equal(repeated.state, first.state);
  assert.equal(repeated.state.company.name, prepared.company.name);
  assert.equal(submitKybApplication({ ...first.state, kybStatus: '已通过' }, prepared.company, [true, true], 'KYB-2').changed, false);
  const supplements = { ...first.state, kybStatus: '待补件' };
  const resubmitted = submitKybApplication(supplements, prepared.company, [true, true], 'KYB-2');
  assert.equal(resubmitted.changed, true);
  assert.equal(resubmitted.state.kybApplication, 'KYB-1');
  assert.equal(submitKybApplication(supplements, prepared.company, [true, true], 'KYB-1').changed, true);
});
