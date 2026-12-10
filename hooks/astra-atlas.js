#!/usr/bin/env node
'use strict';
// Atlas foundation: committed Git metadata only; never reads source bodies.
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const path=require('node:path');
const {TextDecoder}=require('node:util');
const languages={'.js':'javascript','.jsx':'javascript','.mjs':'javascript','.cjs':'javascript','.ts':'typescript','.tsx':'typescript','.py':'python','.cs':'csharp'};
const excluded=/^(?:\.|node_modules$|vendor$|dist$|build$|coverage$|bin$|obj$|secrets?$|credentials?$|fixtures?$|testdata$)/i;
const sensitive=/(?:secret|credential|password|private[-_]?key|token|\.config\.|^config\.|^settings\.)/i;
function git(cwd,args){return execFileSync('git',args,{cwd,timeout:15000,maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});}
function allowed(file){
 const parts=file.split('/');
 return !/[\x00-\x1f\x7f\\]/.test(file)&&parts.every(p=>p&&!excluded.test(p)&&!sensitive.test(p))&&Object.hasOwn(languages,path.posix.extname(file).toLowerCase());
}
function parseTree(raw){
 const files=[];let skipped=0;
 for(const line of raw.split('\0')){
  if(!line)continue;
  const tab=line.indexOf('\t');
  const match=/^(100644|100755) blob ([a-f0-9]{40}|[a-f0-9]{64}) +([0-9]+)$/.exec(line.slice(0,tab));
  const file=line.slice(tab+1);
  if(tab<0||!match||!allowed(file)||Number(match[3])>1048576){skipped++;continue;}
  files.push({path:file,oid:match[2],bytes:Number(match[3]),language:languages[path.posix.extname(file).toLowerCase()]});
 }
 return {files,skipped};
}
function scan(cwd){
 const root=git(cwd,['rev-parse','--show-toplevel']).toString('utf8').trimEnd();
 const commit=git(root,['rev-parse','--verify','HEAD^{commit}']).toString('ascii').trim();
 if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit))throw Error('Invalid commit identity');
 const raw=new TextDecoder('utf-8',{fatal:true}).decode(git(root,['ls-tree','-r','-z','-l',commit]));
 return {commit,...parseTree(raw)};
}
function index(db,cwd){
 const result=scan(cwd);
 db.exec('CREATE TABLE IF NOT EXISTS atlas_files (path TEXT PRIMARY KEY, oid TEXT NOT NULL, bytes INTEGER NOT NULL, language TEXT NOT NULL); CREATE TABLE IF NOT EXISTS atlas_snapshot (id INTEGER PRIMARY KEY CHECK(id=1), commit_sha TEXT NOT NULL, skipped INTEGER NOT NULL)');
 db.exec('BEGIN IMMEDIATE');
 try{
  db.exec('DELETE FROM atlas_files; DELETE FROM atlas_snapshot');
  const insert=db.prepare('INSERT INTO atlas_files VALUES (?,?,?,?)');
  for(const f of result.files)insert.run(f.path,f.oid,f.bytes,f.language);
  db.prepare('INSERT INTO atlas_snapshot VALUES (1,?,?)').run(result.commit,result.skipped);
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
 return {commit:result.commit,indexed:result.files.length,skipped:result.skipped};
}
function find(db,query,limit=30){
 if(typeof query!=='string'||!query.trim()||query.length>256||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid Atlas query or limit');
 return db.prepare('SELECT path,oid,bytes,language FROM atlas_files WHERE instr(lower(path),lower(?))>0 ORDER BY path LIMIT ?').all(query.trim(),limit);
}
function main(args=process.argv.slice(2),cwd=process.cwd()){
 if(!(args.length===1&&args[0]==='inventory')&&!(args.length===2&&args[0]==='find'))throw Error('Usage: node hooks/astra-atlas.js inventory | find <path substring>');
 const db=new DatabaseSync(':memory:');
 try{const snapshot=index(db,cwd);return args[0]==='inventory'?snapshot:{...snapshot,matches:find(db,args[1])};}finally{db.close();}
}
if(require.main===module){try{console.log(JSON.stringify(main(),null,2));}catch(e){console.error('Atlas: '+e.message);process.exitCode=1;}}
module.exports={allowed,parseTree,scan,index,find,main};
