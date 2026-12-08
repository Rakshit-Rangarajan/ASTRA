const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const e=require('../hooks/astra-egm');
test('Goldfish are excluded from all ASTRA subagent context regardless of matcher',()=>{
 for(const type of ['astra:goldfish-design','astra:goldfish-codebase','astra:goldfish-readiness','goldfish-design','egm:egm-design']){
  assert.equal(e.shouldInject(type),false);assert.equal(e.shouldInject(type,'.*'),false);
 }
 assert.equal(e.shouldInject(undefined),false);
 assert.equal(e.shouldInject(''),false);
 assert.equal(e.shouldInject('general-purpose'),true);
 assert.equal(e.shouldInject('general-purpose','^other$'),false);
 assert.equal(e.shouldInject('general-purpose','['),false);
});
test('risk routing has bounded reviewer budgets',()=>{
 for(const route of ['guardian','architect']){
  const p=e.reviewPlan(route);assert.equal(p.reviewers.length,3);assert.equal(p.maxRounds,2);assert.equal(p.beforeImplementation,true);
 }
 assert.equal(e.reviewPlan('debug').reviewers.length,1);
 for(const route of ['eco','standard','unknown'])assert.equal(e.reviewPlan(route).reviewers.length,0);
});
test('bundled agents declare read-only tooling and no persistent memory',()=>{
 for(const name of e.reviewers){
  const body=fs.readFileSync(path.join(__dirname,'..','agents',name+'.md'),'utf8');
  assert.match(body,/tools: \[Read, Grep, Glob\]/);
  assert.match(body,/omitClaudeMd: true/);
  assert.doesNotMatch(body,/^memory:/m);
 }
});
