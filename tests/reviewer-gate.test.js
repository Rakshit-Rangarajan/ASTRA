'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const {decision}=require('../hooks/secure/reviewer-gate');
const agent=type=>({tool_name:'Agent',tool_input:{subagent_type:type}});
const denied=x=>assert.equal(x.hookSpecificOutput.permissionDecision,'deny');
test('native reviewer routes denied without sandbox',()=>{for(const name of ['astra:goldfish-design','goldfish-codebase','astra/egm-review',' GOLDFISH-readiness '])denied(decision(agent(name)));});
test('offline agent dispatch and malformed inputs fail closed',()=>{denied(decision(agent('Explore'),true));denied(decision(null));denied(decision(agent(undefined)));denied(decision({tool_name:'Task',tool_input:{subagent_type:'goldfish'}}));});
test('unrelated named agent preserves ordinary host permission flow',()=>{assert.deepEqual(decision(agent('Explore')),{});});
