'use strict';
const fs=require('node:fs');const path=require('node:path');const {randomUUID}=require('node:crypto');
const operations=['expire','backup','restore','discard-backup','purge'];
function cutoff(days,now=Date.now()){
 if(!Number.isInteger(days)||days<1||days>3650||!Number.isSafeInteger(now)||now<0)throw Error('Invalid retention window');return now-days*86400000;
}
function privateDir(dir){const st=fs.lstatSync(dir);if(!st.isDirectory()||fs.realpathSync(dir)!==dir||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('Unsafe retention directory');}
function regular(file){const st=fs.lstatSync(file);if(!st.isFile()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('Unsafe managed file');}
function syncDir(dir){const fd=fs.openSync(dir,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function discard(file){try{regular(file);}catch(e){if(e.code==='ENOENT')return 0;throw e;}fs.unlinkSync(file);syncDir(path.dirname(file));return 1;}
// Prune authenticated managed backup before publishing live expiry/restore, so a
// later looser cutoff cannot resurrect records removed from that managed backup.
function pruneBackup(backend,provider,scope,backup,limit,seal,required=false){
 try{regular(backup);}catch(e){if(!required&&e.code==='ENOENT')return null;throw e;}
 const {rows,keyId}=backend.load(provider,scope,backup),kept=rows.filter(r=>r.created>limit);
 if(kept.length!==rows.length)backend.publishAtomic(backup,seal(provider,scope,keyId,kept));
 return kept;
}
function expire(db,scope,days,now){return db.prepare('DELETE FROM lessons WHERE repo=? AND created<=?').run(scope,cutoff(days,now)).changes;}
function receipt(file,operation,records,days,now){
 if(!operations.includes(operation)||!Number.isSafeInteger(records)||records<0||!Number.isSafeInteger(now)||now<0)throw Error('Invalid audit metadata');
 if(days!==null)cutoff(days,now);
 const dir=file+'.audit';try{fs.mkdirSync(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}privateDir(dir);
 const name=path.join(dir,randomUUID()+'.json'),fd=fs.openSync(name,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify({version:1,operation,records,retentionDays:days,at:new Date(now).toISOString()}));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}syncDir(dir);return true;
}
async function maintain({backend,provider,repo,file,operation,days=null,now=Date.now(),confirmed=false,seal=require('./snapshot').seal}){
 if(process.platform!=='linux'||confirmed!==true||!operations.includes(operation)||!repo||!/^[a-f0-9]{64}$/.test(repo.id)||!path.isAbsolute(file)||path.resolve(file)!==file)throw Error('Invalid maintenance request');
 const timed=['expire','restore'].includes(operation);if(timed)cutoff(days,now);else if(days!==null)throw Error('Unexpected retention window');
 privateDir(path.dirname(file));const backup=file+'.backup.enc';
 const records=await backend.change(provider,repo.id,file,db=>{
  if(operation==='expire'){pruneBackup(backend,provider,repo.id,backup,cutoff(days,now),seal);return expire(db,repo.id,days,now);}
  if(operation==='discard-backup')return discard(backup);
  if(operation==='purge'){discard(backup);return db.prepare('DELETE FROM lessons WHERE repo=?').run(repo.id).changes;}
  if(operation==='backup'){
   const {rows,keyId}=backend.load(provider,repo.id,file);backend.publishAtomic(backup,seal(provider,repo.id,keyId,rows),{create:true});return rows.length;
  }
  const kept=pruneBackup(backend,provider,repo.id,backup,cutoff(days,now),seal,true);
  db.prepare('DELETE FROM lessons WHERE repo=?').run(repo.id);
  const insert=db.prepare('INSERT INTO lessons VALUES (?,?,?,?,?,?,?,?)');for(const r of kept)insert.run(r.id,r.repo,r.commit_sha,r.body,r.lexical,r.model,r.embedding,r.created);
  return kept.length;
 });
 // Separate receipt: an audit-write failure must never conceal an already committed change.
 let auditRecorded=false;try{auditRecorded=receipt(file,operation,records,days,now);}catch{}
 return {operation,records,auditRecorded};
}
module.exports={cutoff,expire,receipt,maintain};
