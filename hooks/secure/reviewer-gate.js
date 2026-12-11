#!/usr/bin/env node
'use strict';
// Native review remains disabled until an external sandbox and local inference are verified.
function decision(data,offline=false){
 const deny=()=>({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:'ASTRA: reviewer isolation or offline inference is not verified. No agent dispatch authorized.'}});
 if(!data||typeof data!=='object'||!['Agent','Task'].includes(data.tool_name))return deny();
 const type=data.tool_input?.subagent_type;
 if(offline||typeof type!=='string'||!type.trim()||/(?:^|[:/])(?:goldfish(?:[-_][a-z0-9_-]+)?|egm[-_][a-z0-9_-]+)$/i.test(type.trim()))return deny();
 return {};
}
if(require.main===module){
 let input='',done=false;
 function finish(invalid=false){if(done)return;done=true;let data;try{if(!invalid)data=JSON.parse(input);}catch{};process.stdout.write(JSON.stringify(decision(data,process.env.ASTRA_OFFLINE==='1')));}
 process.stdin.setEncoding('utf8');process.stdin.on('data',c=>{input+=c;if(input.length>65536){finish(true);process.stdin.destroy();}});process.stdin.on('end',()=>finish());process.stdin.on('error',()=>finish(true));
 const timeout=setTimeout(()=>{finish(true);process.stdin.destroy();},1500);timeout.unref();
}
module.exports={decision};
