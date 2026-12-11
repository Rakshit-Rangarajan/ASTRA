#!/usr/bin/env node
// Claude Code / Codex: default-local retrieval, never blocks coding if unavailable.
const {hostContextAllowed}=require('./secure/policy');
// No workspace-derived host context without an independently verified host adapter.
if (!hostContextAllowed()) process.exit(0);
const memory = require('./astra-memory');
if (!memory.enabled()) process.exit(0);
const path = require('node:path');
const runtime = require('./astra-runtime');
const {isDeactivationCommand} = require('./astra-config');
if (runtime.isCopilot || runtime.isQoder || runtime.isCursor || runtime.isCodeBuddy || !runtime.readMode() || runtime.readMode()==='off') process.exit(0);
const workflow = require('./astra');
const evidence = require('./astra-evidence');
const {isGoldfish,reviewPlan}=require('./astra-egm');
let input='', done=false;
const timeout=setTimeout(()=>process.exit(0),6000);
async function finish() {
  if(done) return;
  done=true;
  try {
    const data=JSON.parse(input.replace(/^\uFEFF/,''));
    if(data.agent_type && isGoldfish(data.agent_type))return;
    const prompt=data.prompt;
    if(typeof prompt!=='string'||!prompt.trim()||/^[/$@]astra(?:\b|:)/i.test(prompt)||isDeactivationCommand(prompt)) return;
    const repo=memory.project(data.cwd || process.cwd());
    const db=memory.openStore();
    let matches, context;
    const start=Date.now();
    try {matches=await memory.recall(db,repo,prompt); context=memory.context(prompt,matches)+evidence.hint(db,repo,memory.decide(prompt,matches).route); workflow.event(db,repo,'recall','ok',Date.now()-start,matches.length,context.length);} finally {db.close();}
    const cli=JSON.stringify(path.join(__dirname,'astra.js'));
    const plan=reviewPlan(memory.decide(prompt,matches).route);
    const reviewHint=plan.mode==='none'?'': '\nASTRA review recommendation: '+plan.mode+'; use /astra:egm when authorized. Reviewers must receive only the review packet, never recalled lessons or parent deliberation. Additional agent calls consume host usage.';
    const additionalContext=context+reviewHint+'\nFor a committed clean change, if the user permits running local checks, use node '+cli+' verify [--lesson FILE] -- EXEC ARG... with an appropriate project test command. ASTRA records the observed exit status. Never commit or run a command merely to satisfy memory capture. A lesson file may contain issue, rootCause, change, lesson and paths; no secrets or raw source. If unable to verify, report that fact; never fabricate evidence.';
    process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext}}));
  } catch { /* memory is optional */ }
  finally {clearTimeout(timeout);}
}
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{input+=chunk;if(input.length>65536)process.exit(0);});
process.stdin.on('end',finish);
process.stdin.on('error',()=>process.exit(0));
