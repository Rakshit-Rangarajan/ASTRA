#!/usr/bin/env node
'use strict';
const fs=require('node:fs');const path=require('node:path');
const requirements=['review','dependencies','regression','keyring','storage','classification','isolation','host-egress','reviewer-sandbox','retention','company-approval'];
function assess(manifest){
 const blockers=[];const valid=manifest&&manifest.version===1&&manifest.checks&&typeof manifest.checks==='object'&&!Array.isArray(manifest.checks);
 for(const id of requirements){const entry=valid&&Object.hasOwn(manifest.checks,id)?manifest.checks[id]:null;
  if(!entry||entry.status!=='pass'||typeof entry.evidence!=='string'||!entry.evidence.trim())blockers.push(id);
 }
 if(valid&&Object.keys(manifest.checks).some(k=>!requirements.includes(k)))blockers.push('unknown-check');
 if(!valid)blockers.push('invalid-evidence');
 // An unsigned, editable local report cannot confer company authorization.
 return {status:blockers.length?'blocked':'manual-approval-verification-required',releaseAuthorized:false,blockers};
}
function main(){let manifest;try{manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'..','..','docs','secure-release-evidence.json'),'utf8'));}catch{}const result=assess(manifest);console.log(JSON.stringify(result,null,2));process.exitCode=1;}
if(require.main===module)main();
module.exports={assess,requirements};
