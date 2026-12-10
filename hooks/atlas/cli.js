#!/usr/bin/env node
'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const atlas=require('../astra-atlas');
const {createAdapter}=require('./syntax');
const {collect,openCache,fingerprint}=require('./cache');
const {buildGraph}=require('./graph');
const {retrieve}=require('./retrieve');
const {impact}=require('./impact');
const {testsFor}=require('./test-map');
async function run(args=process.argv.slice(2),cwd=process.cwd(),env=process.env){
 const flags=args.filter(a=>a==='--cache');if(flags.length>1)throw Error('Duplicate --cache');
 const [cmd,...rest]=args.filter(a=>a!=='--cache');
 if(['inventory','find'].includes(cmd)&&!flags.length)return atlas.main([cmd,...rest],cwd);
 if(!['graph','context','impact','tests','health'].includes(cmd))throw Error('Usage: atlas inventory | find <path> | graph | context <query> | impact <path...> | tests <path...> | health [--cache]');
 if((['graph','health'].includes(cmd)&&rest.length)||(cmd==='context'&&rest.length!==1)||(['impact','tests'].includes(cmd)&&!rest.length))throw Error('Invalid arguments');
 const root=execFileSync('git',['rev-parse','--show-toplevel'],{cwd,encoding:'utf8',timeout:5000}).trimEnd();
 const snapshot=atlas.scan(root),dir=env.ASTRA_ATLAS_GRAMMARS;
 if(!dir||!path.isAbsolute(dir))throw Error('Set ASTRA_ATLAS_GRAMMARS to an approved absolute local WASM directory');
 const adapter=await createAdapter(dir);
 let db;
 try{
  db=flags.length?openCache(root):null;
  const version=db?fingerprint(dir,snapshot.files):'uncached';
  const result=await collect(root,snapshot.files,adapter,{db,version});
  const graph=buildGraph(result.records);
  const meta={commit:snapshot.commit,indexed:graph.files.length,eligible:snapshot.files.length,skipped:snapshot.skipped,errors:result.errors,partial:result.truncated||result.errors.length>0||graph.partial>0||graph.unresolved>0,truncated:result.truncated,parsed:result.parsed,reused:result.reused,unresolved:graph.unresolved,scope:'static syntax metadata; JS/TS relative imports only'};
  let data;
  if(cmd==='graph')data=graph;
  if(cmd==='context')data=retrieve(graph,rest[0]);
  if(cmd==='impact')data=impact(graph,rest);
  if(cmd==='tests')data=testsFor(graph,rest);
  if(cmd==='health')data={symbols:graph.symbols.length,edges:graph.edges.length,cache:!!db};
  return {...meta,data};
 }finally{if(db)db.close();}
}
if(require.main===module)run().then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error('Atlas: '+e.message);process.exitCode=1;});
module.exports={run};
