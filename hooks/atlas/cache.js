'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {grammarName,readBlob}=require('./syntax');
function hash(data){return createHash('sha256').update(data).digest('hex');}
function git(cwd,args){return execFileSync('git',args,{cwd,encoding:'utf8',timeout:5000,stdio:['ignore','pipe','pipe']}).trimEnd();}
function fingerprint(grammarDir,files){
 const names=[...new Set(files.map(grammarName))].sort();
 const h=createHash('sha256').update('atlas-syntax-v1\0web-tree-sitter-0.25.0\0');
 for(const n of names)h.update(n+'\0').update(hash(fs.readFileSync(path.join(grammarDir,'tree-sitter-'+n+'.wasm'))));
 return h.digest('hex');
}
function openCache(root){
 const gitDir=git(root,['rev-parse','--absolute-git-dir']);
 const filename=path.join(gitDir,'astra-atlas-v1.sqlite');
 // Exclusively create a private file. Never follow an existing symlink.
 try{const fd=fs.openSync(filename,'wx',0o600);fs.closeSync(fd);}catch(e){if(e.code!=='EEXIST')throw e;}
 const st=fs.lstatSync(filename);
 if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||(process.platform!=='win32'&&(st.mode&0o077)!==0))throw Error('Unsafe Atlas cache file');
 const db=new DatabaseSync(filename);
 try{
  db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS atlas_cache_v1 (repo TEXT NOT NULL, path TEXT NOT NULL, oid TEXT NOT NULL, fingerprint TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(repo,path))');
  return db;
 }catch(e){db.close();throw e;}
}
async function collect(root,files,adapter,{db=null,version='uncached',maxFiles=1000,maxBytes=32*1024*1024}={}){
 if(!Number.isInteger(maxFiles)||maxFiles<1||maxFiles>1000||!Number.isInteger(maxBytes)||maxBytes<1||maxBytes>32*1024*1024)throw Error('Invalid scan budget');
 const repo=hash(fs.realpathSync(root));const records=[],errors=[];let reused=0,parsed=0,bytes=0,truncated=false;
 const lookup=db?.prepare('SELECT payload FROM atlas_cache_v1 WHERE repo=? AND path=? AND oid=? AND fingerprint=?');
 for(const file of files){
  if(records.length+errors.length>=maxFiles||bytes+file.bytes>maxBytes){truncated=true;break;}
  bytes+=file.bytes;
  try{
   const cached=lookup?.get(repo,file.path,file.oid,version);
   const data=cached?JSON.parse(cached.payload):await adapter.parse(file,readBlob(root,file));
   if(!Array.isArray(data.symbols)||!Array.isArray(data.imports)||typeof data.partial!=='boolean')throw Error('Invalid syntax record');
   records.push({path:file.path,oid:file.oid,symbols:data.symbols,imports:data.imports,partial:data.partial});if(cached)reused++;else parsed++;
  }catch{errors.push({path:file.path,reason:'parse-or-read-failed'});}
 }
 if(db&&!truncated&&errors.length===0){
  db.exec('BEGIN IMMEDIATE');
  try{
   db.prepare('DELETE FROM atlas_cache_v1 WHERE repo=?').run(repo);
   const insert=db.prepare('INSERT INTO atlas_cache_v1 VALUES (?,?,?,?,?)');
   for(const {path,oid,...payload} of records)insert.run(repo,path,oid,version,JSON.stringify(payload));
   db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 return {records,errors,reused,parsed,truncated,bytes};
}
module.exports={fingerprint,openCache,collect};
