'use strict';
// Strict recovery boundary for explicitly approved lesson snapshots; no plaintext file output.
const fs=require('node:fs');
const {DatabaseSync}=require('node:sqlite');
const {open,seal,publish}=require('./snapshot');
const vectors=require('../astra-vector-store');
const {classify,lessonAllowed,parseJson}=require('./classify');
const MAX_ROWS=1000,MAX_BYTES=16*1024*1024;
const columns=['id','repo','commit_sha','body','lexical','model','embedding','created'];
function validate(rows,repo){
 if(!/^[a-f0-9]{64}$/.test(repo)||!Array.isArray(rows)||rows.length>MAX_ROWS)throw Error('Invalid lesson scope or count');
 const seen=new Set();let bytes=0;
 return rows.map(r=>{
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==columns.length||columns.some(k=>!Object.hasOwn(r,k)))throw Error('Invalid lesson columns');
  if(!/^[a-f0-9]{64}$/.test(r.id)||r.repo!==repo||seen.has(r.id)||!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(r.commit_sha)||!Number.isSafeInteger(r.created)||r.created<0)throw Error('Invalid lesson identity');seen.add(r.id);
  if(typeof r.body!=='string'||r.body.length>12000||typeof r.lexical!=='string'||r.lexical.length>10000||!(r.model===null||typeof r.model==='string'&&r.model.length<=256)||!(r.embedding===null||typeof r.embedding==='string'&&r.embedding.length<=200000)||(r.model===null)!==(r.embedding===null))throw Error('Invalid lesson fields');
  const body=parseJson(r.body),lex=parseJson(r.lexical),vec=r.embedding===null?null:parseJson(r.embedding);
  if(!lessonAllowed(body)||r.model!==null&&classify(r.model).action!=='allow'||!Array.isArray(lex)||lex.length!==256||!lex.every(Number.isFinite)||vec!==null&&(!Array.isArray(vec)||!vec.length||vec.length>8192||!vec.every(Number.isFinite)))throw Error('Invalid lesson payload');
  bytes+=Buffer.byteLength(JSON.stringify(r));if(bytes>MAX_BYTES-2000)throw Error('Lesson payload budget exceeded');
  return Object.fromEntries(columns.map(k=>[k,r[k]]));
 });
}
function readApproved(source,repo){
 if(!/^[a-f0-9]{64}$/.test(repo))throw Error('Invalid repository scope');
 const st=fs.lstatSync(source);if(!st.isFile()||st.isSymbolicLink())throw Error('Source must be a regular database file');
 const db=new DatabaseSync(source,{readOnly:true});
 try{db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF; PRAGMA temp_store=MEMORY; BEGIN');
  const table=db.prepare("SELECT type FROM sqlite_schema WHERE name='lessons'").get();if(table?.type!=='table')throw Error('Missing lessons table');
  const size=db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(length(CAST(id AS BLOB))+length(CAST(repo AS BLOB))+length(CAST(commit_sha AS BLOB))+length(CAST(body AS BLOB))+length(CAST(lexical AS BLOB))+COALESCE(length(CAST(model AS BLOB)),0)+COALESCE(length(CAST(embedding AS BLOB)),0)+128),0) AS bytes FROM lessons WHERE repo=?").get(repo);
  if(size.n>MAX_ROWS||size.bytes>MAX_BYTES-2000)throw Error('Lesson payload budget exceeded');
  const rows=validate(db.prepare('SELECT id,repo,commit_sha,body,lexical,model,embedding,created FROM lessons WHERE repo=? ORDER BY id LIMIT 1001').all(repo),repo);db.exec('COMMIT');return rows;
 }finally{db.close();}
}
function readEnvelope(source){
 const fd=fs.openSync(source,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>MAX_BYTES*2)throw Error('Invalid snapshot file');const bytes=Buffer.alloc(st.size);let offset=0;while(offset<bytes.length){const n=fs.readSync(fd,bytes,offset,bytes.length-offset,null);if(!n)throw Error('Truncated snapshot');offset+=n;}const extra=Buffer.alloc(1);if(fs.readSync(fd,extra,0,1,null)!==0)throw Error('Snapshot changed while reading');return bytes.toString('utf8');}finally{fs.closeSync(fd);}
}
function recover(provider,repo,source){
 const rows=validate(open(provider,repo,readEnvelope(source)),repo),db=vectors.open(':memory:');
 try{db.exec('PRAGMA temp_store=MEMORY; BEGIN');const insert=db.prepare('INSERT INTO lessons VALUES (?,?,?,?,?,?,?,?)');for(const r of rows)insert.run(...columns.map(k=>r[k]));db.exec('COMMIT');return db;}catch(e){db.close();throw e;}
}
function migrate(provider,repo,keyId,source,destination){
 const rows=readApproved(source,repo),encrypted=seal(provider,repo,keyId,rows);
 if(JSON.stringify(validate(open(provider,repo,encrypted),repo))!==JSON.stringify(rows))throw Error('Snapshot verification failed');
 publish(destination,encrypted);const db=recover(provider,repo,destination);try{if(db.prepare('SELECT COUNT(*) AS n FROM lessons').get().n!==rows.length)throw Error('Recovery verification failed');}finally{db.close();}return {count:rows.length,keyId};
}
module.exports={validate,readApproved,readEnvelope,recover,migrate};
