'use strict';
// Explicit encrypted lesson store, Linux first. Never opens a legacy plaintext DB.
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {seal,open}=require('./snapshot');
const {validate,readEnvelope,readApproved}=require('./recovery');
const vectors=require('../astra-vector-store');
const memory=require('../astra-memory');
function location(file){
 if(process.platform!=='linux')throw Error('Encrypted store platform not yet validated');
 if(typeof file!=='string'||!path.isAbsolute(file)||file!==path.resolve(file))throw Error('Use a normalized absolute snapshot path');
 const dir=path.dirname(file),st=fs.lstatSync(dir);
 if(!st.isDirectory()||st.isSymbolicLink()||fs.realpathSync(dir)!==dir||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('Use an owned private non-symlink directory');
 return {file,dir};
}
function existing(file){const st=fs.lstatSync(file);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('Unsafe encrypted snapshot');}
function syncDir(dir){const fd=fs.openSync(dir,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
// Test-only injected checkpoint allows real process-interruption fixtures.
function publishAtomic(file,content,{create=false,checkpoint=()=>{}}={}){
 const {dir}=location(file);const tmp=path.join(dir,'.astra-'+randomUUID()+'.tmp');let fd;
 try{
  fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,content,'utf8');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
  checkpoint('before-publish');
  if(create){fs.linkSync(tmp,file);fs.unlinkSync(tmp);}else{existing(file);fs.renameSync(tmp,file);}
  checkpoint('after-publish');syncDir(dir);
 }finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}}
}
function load(provider,repo,file){location(file);existing(file);const text=readEnvelope(file);const rows=validate(open(provider,repo,text),repo);return {rows,keyId:JSON.parse(text).keyId};}
function initialize(provider,repo,keyId,file){location(file);const encrypted=seal(provider,repo,keyId,[]);validate(open(provider,repo,encrypted),repo);publishAtomic(file,encrypted,{create:true});}
function dbFrom(rows){const db=vectors.open(':memory:');try{db.exec('PRAGMA temp_store=MEMORY; BEGIN');const add=db.prepare('INSERT INTO lessons VALUES (?,?,?,?,?,?,?,?)');for(const r of rows)add.run(r.id,r.repo,r.commit_sha,r.body,r.lexical,r.model,r.embedding,r.created);db.exec('COMMIT');return db;}catch(e){db.close();throw e;}}
async function withRead(provider,repo,file,fn){const db=dbFrom(load(provider,repo,file).rows);try{return await fn(db);}finally{db.close();}}
async function change(provider,repo,file,fn,{checkpoint}={}){
 const {dir}=location(file),lock=file+'.lock';
 // A crashed writer leaves a lock; no automatic stale-lock breaking.
 const lockFd=fs.openSync(lock,'wx',0o600);let db;
 try{
  fs.closeSync(lockFd);const {rows,keyId}=load(provider,repo,file);db=dbFrom(rows);
  const result=await fn(db);
  const next=validate(db.prepare('SELECT id,repo,commit_sha,body,lexical,model,embedding,created FROM lessons ORDER BY id').all().map(r=>({...r})),repo);
  const encrypted=seal(provider,repo,keyId,next);
  if(JSON.stringify(validate(open(provider,repo,encrypted),repo))!==JSON.stringify(next))throw Error('Encrypted write verification failed');
  publishAtomic(file,encrypted,{checkpoint});return result;
 }finally{if(db)db.close();fs.unlinkSync(lock);syncDir(dir);}
}
async function learn(provider,repo,file,input){return change(provider,repo.id,file,db=>memory.learn(db,repo,input,async()=>null));}
function recall(provider,repo,file,query){return withRead(provider,repo.id,file,db=>memory.recall(db,repo,query,async()=>null));}
function migrate(provider,repo,keyId,source,file){location(file);const rows=readApproved(source,repo),encrypted=seal(provider,repo,keyId,rows);if(JSON.stringify(validate(open(provider,repo,encrypted),repo))!==JSON.stringify(rows))throw Error('Encrypted migration verification failed');publishAtomic(file,encrypted,{create:true});return {count:rows.length,keyId};}
async function purge(provider,repo,file){return change(provider,repo.id,file,db=>db.prepare('DELETE FROM lessons WHERE repo=?').run(repo.id).changes);}
module.exports={initialize,load,change,learn,recall,purge,migrate,publishAtomic};
