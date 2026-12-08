const test=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const e=require('../hooks/astra-evidence');
const payload=(extra={})=>({hook_event_name:'PostToolUse',tool_name:'Bash',tool_input:{command:'npm test'},tool_response:{exit_code:1,stdout:'secret data not stored'},session_id:'session',tool_use_id:'tool1',...extra});
test('allowlisted check capture is conservative and does not expose raw data',()=>{
 const r=e.fromHook(payload());
 assert.equal(r.family,'npm-test');assert.equal(r.outcome,'fail');assert.equal(r.exitCode,1);
 assert.doesNotMatch(JSON.stringify(r),/secret data|session|tool1/);
 assert.equal(e.fromHook(payload({tool_response:{stdout:'tests passed'}})).outcome,'completed_unknown');
 assert.equal(e.fromHook(payload({hook_event_name:'PostToolUseFailure',tool_response:{}})).outcome,'tool_error');
 assert.equal(e.fromHook(payload({is_interrupt:true})),null);
 assert.equal(e.fromHook(payload({agent_id:'child'})),null);
 for(const c of ['npm test && deploy','npm test; echo secret','TOKEN=abc npm test','curl example.com','npm test -- --foo'])assert.equal(e.classify(c),null);
});
test('failure history deduplicates, isolates repos and retires resolved latest failures',()=>{
 const db=new DatabaseSync(':memory:');const a={id:'a',commit:'abc'},b={id:'b',commit:'def'};
 try{
  const f=e.fromHook(payload());assert.equal(e.record(db,a,f,true),1);assert.equal(e.record(db,a,f,true),0);
  assert.equal(e.failures(db,a).length,1);assert.equal(e.failures(db,b).length,0);
  assert.match(e.hint(db,a,'debug'),/npm-test/);assert.equal(e.hint(db,a,'eco'),'');
  const pass=e.fromHook(payload({tool_use_id:'tool2',tool_response:{exit_code:0}}));e.record(db,a,pass,false);
  assert.equal(e.failures(db,a).length,0);assert.equal(e.summary(db,a).length,2);
 }finally{db.close();}
});
