#!/usr/bin/env node
// Claude Code / Codex: default-local retrieval, never blocks coding if unavailable.
const memory = require('./ponytail-memory');
if (!memory.enabled()) process.exit(0);
const path = require('node:path');
const runtime = require('./ponytail-runtime');
const {isDeactivationCommand} = require('./ponytail-config');
if (runtime.isCopilot || runtime.isQoder || runtime.isCursor || runtime.isCodeBuddy || !runtime.readMode() || runtime.readMode()==='off') process.exit(0);
const workflow = require('./astra');
let input='', done=false;
const timeout=setTimeout(()=>process.exit(0),6000);
async function finish() {
  if(done) return;
  done=true;
  try {
    const data=JSON.parse(input.replace(/^\uFEFF/,''));
    const prompt=data.prompt;
    if(typeof prompt!=='string'||!prompt.trim()||/^[/$@](?:ponytail|astra)(?:\b|:)/i.test(prompt)||isDeactivationCommand(prompt)) return;
    const repo=memory.project(data.cwd || process.cwd());
    const db=memory.openStore();
    let matches, context;
    const start=Date.now();
    try {matches=await memory.recall(db,repo,prompt); context=memory.context(prompt,matches); workflow.event(db,repo,'recall','ok',Date.now()-start,matches.length,context.length);} finally {db.close();}
    const cli=JSON.stringify(path.join(__dirname,'astra.js'));
    const additionalContext=context+'\nFor a committed clean change, if the user permits running local checks, use node '+cli+' verify [--lesson FILE] -- EXEC ARG... with an appropriate project test command. ASTRA records the observed exit status. Never commit or run a command merely to satisfy memory capture. A lesson file may contain issue, rootCause, change, lesson and paths; no secrets or raw source. If unable to verify, report that fact; never fabricate evidence.';
    process.stdout.write(JSON.stringify({hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext}}));
  } catch { /* memory is optional */ }
  finally {clearTimeout(timeout);}
}
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{input+=chunk;if(input.length>65536)process.exit(0);});
process.stdin.on('end',finish);
process.stdin.on('error',()=>process.exit(0));
