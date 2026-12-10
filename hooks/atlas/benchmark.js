#!/usr/bin/env node
'use strict';
// Real local timings only; never infer token usage from metadata counts.
const {performance}=require('node:perf_hooks');
const {DatabaseSync}=require('node:sqlite');
const {execFileSync}=require('node:child_process');
const {scan}=require('../astra-atlas');
const {createAdapter}=require('./syntax');
const {collect,fingerprint}=require('./cache');
const {buildGraph}=require('./graph');
const {retrieve}=require('./retrieve');
async function benchmark(cwd,dir,query){
 const root=execFileSync('git',['rev-parse','--show-toplevel'],{cwd,encoding:'utf8',timeout:5000}).trimEnd();
 const snapshot=scan(root);
 const adapter=await createAdapter(dir);
 const version=fingerprint(dir,snapshot.files);
 const db=new DatabaseSync(':memory:');
 try{
  db.exec('CREATE TABLE atlas_cache_v1 (repo TEXT NOT NULL,path TEXT NOT NULL,oid TEXT NOT NULL,fingerprint TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(repo,path))');
  async function measure(){
   const t=performance.now();
   const r=await collect(root,snapshot.files,adapter,{db,version});
   const g=buildGraph(r.records), q=performance.now(), candidates=retrieve(g,query), end=performance.now();
   return {scanAndGraphMs:Math.round(q-t),retrievalMs:Math.round((end-q)*100)/100,parsed:r.parsed,reused:r.reused,eligible:snapshot.files.length,indexed:g.files.length,errors:r.errors.length,unresolved:g.unresolved,partial:r.truncated||r.errors.length>0||g.partial>0||g.unresolved>0,candidates:candidates.length,metadataChars:JSON.stringify(candidates).length};
  }
  const cold=await measure(),warm=await measure();
  return {commit:snapshot.commit,cold,warm,scope:'single process, in-memory cache; parser initialization and inventory excluded',tokenSavings:null,warning:'Not an LLM benchmark. Reuse requires a complete error-free first scan.'};
 }finally{db.close();}
}
if(require.main===module)benchmark(process.cwd(),process.env.ASTRA_ATLAS_GRAMMARS,process.argv[2]||'auth').then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error('Atlas benchmark: '+e.message);process.exitCode=1;});
module.exports={benchmark};
