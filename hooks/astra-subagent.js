#!/usr/bin/env node
// Do not inject ASTRA instructions into independent reviewers or unidentified agents.
const {getAstraInstructions}=require('./astra-instructions');
const {readMode,writeHookOutput}=require('./astra-runtime');
const {shouldInject}=require('./astra-egm');
const mode=readMode();
if(!mode||mode==='off')process.exit(0);
let input='',done=false;
function finish(){
 if(done)return;done=true;
 try{
  const data=JSON.parse(input.replace(/^\uFEFF/,''));
  if(!shouldInject(data.agent_type,process.env.ASTRA_SUBAGENT_MATCHER))return;
  writeHookOutput('SubagentStart',mode,getAstraInstructions(mode));
 }catch(e){/* fail closed for context injection; never block the agent */}
}
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{input+=chunk;if(input.length>65536)process.exit(0);});
process.stdin.on('end',()=>{finish();process.exit(0);});
process.stdin.on('error',()=>process.exit(0));
setTimeout(()=>process.exit(0),1000);
