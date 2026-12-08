#!/usr/bin/env node
const memory=require('./astra-memory');
const runtime=require('./astra-runtime');
const evidence=require('./astra-evidence');
const {execFileSync}=require('node:child_process');
// Observations only. No command execution except bounded Git metadata reads.
if(!memory.enabled()||process.env.ASTRA_CAPTURE==='0'||!runtime.readMode()||runtime.readMode()==='off'||runtime.isCodex||runtime.isCopilot||runtime.isQoder||runtime.isCursor||runtime.isCodeBuddy)process.exit(0);
let input='',done=false;
function finish(){
 if(done)return;done=true;
 try{
  const d=JSON.parse(input.replace(/^\uFEFF/,''));
  const obs=evidence.fromHook(d);
  if(!obs||typeof d.cwd!=='string')return;
  const repo=memory.project(d.cwd);
  if(!repo.commit)return;
  let dirty=null;
  try{dirty=!!execFileSync('git',['status','--porcelain','--untracked-files=all'],{cwd:d.cwd,encoding:'utf8',timeout:1000,maxBuffer:1024*1024,stdio:['ignore','pipe','ignore']}).trim();}catch{}
  const db=memory.openStore();
  try{evidence.record(db,repo,obs,dirty);}finally{db.close();}
 }catch{/* capture must never block coding */}
}
process.stdin.setEncoding('utf8');
process.stdin.on('data',c=>{input+=c;if(input.length>262144)process.exit(0);});
process.stdin.on('end',()=>{finish();process.exit(0);});
process.stdin.on('error',()=>process.exit(0));
setTimeout(()=>process.exit(0),2000);
