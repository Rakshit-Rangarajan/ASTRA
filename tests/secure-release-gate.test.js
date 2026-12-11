'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const {assess,requirements}=require('../hooks/secure/release-gate');
const all=()=>({version:1,checks:Object.fromEntries(requirements.map(id=>[id,{status:'pass',evidence:'synthetic fixture'}]))});
test('missing and malformed evidence always blocks release',()=>{for(const m of [undefined,null,{}, {version:1,checks:[]}]){const r=assess(m);assert.equal(r.status,'blocked');assert.equal(r.releaseAuthorized,false);assert.ok(r.blockers.includes('invalid-evidence'));}});
test('partial, missing and empty evidence fail closed',()=>{const m=all();m.checks.keyring.status='partial';delete m.checks.regression;m.checks.storage.evidence='';m.checks.unexpected={status:'pass'};const r=assess(m);assert.deepEqual(r.blockers,['regression','keyring','storage','unknown-check']);assert.equal(r.releaseAuthorized,false);});
test('all self-attested checks cannot authorize proprietary use',()=>{const r=assess(all());assert.deepEqual(r,{status:'manual-approval-verification-required',releaseAuthorized:false,blockers:[]});});
