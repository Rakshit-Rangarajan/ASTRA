'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes,randomUUID,createCipheriv,createDecipheriv}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {idOk}=require('./keys');
const LIMIT=16*1024*1024;
function header(repo,keyId){if(!/^[a-f0-9]{64}$/.test(repo)||!idOk(keyId))throw Error('Invalid scope or key ID');return {v:1,alg:'aes-256-gcm',repo,keyId};}
function withKey(provider,id,fn){const key=provider.lookup(id);try{if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Invalid key');return fn(key);}finally{if(Buffer.isBuffer(key))key.fill(0);}}
function seal(provider,repo,keyId,rows){
 const h=header(repo,keyId),plain=Buffer.from(JSON.stringify(rows));
 try{if(plain.length>LIMIT)throw Error('Snapshot too large');return withKey(provider,keyId,key=>{const nonce=randomBytes(12),c=createCipheriv(h.alg,key,nonce);c.setAAD(Buffer.from(JSON.stringify(h)));const ciphertext=Buffer.concat([c.update(plain),c.final()]);return JSON.stringify({...h,nonce:nonce.toString('hex'),tag:c.getAuthTag().toString('hex'),ciphertext:ciphertext.toString('base64')});});}finally{plain.fill(0);}
}
function open(provider,repo,text){
 if(typeof text!=='string'||text.length>LIMIT*2)throw Error('Invalid snapshot size');const e=JSON.parse(text),h=header(repo,e.keyId);
 if(e.v!==h.v||e.alg!==h.alg||e.repo!==repo||!/^([a-f0-9]{24})$/.test(e.nonce)||!/^([a-f0-9]{32})$/.test(e.tag)||typeof e.ciphertext!=='string'||!/^[A-Za-z0-9+/]*={0,2}$/.test(e.ciphertext))throw Error('Invalid snapshot envelope');
 const ct=Buffer.from(e.ciphertext,'base64');if(ct.length>LIMIT||ct.toString('base64')!==e.ciphertext)throw Error('Invalid ciphertext');
 return withKey(provider,e.keyId,key=>{const d=createDecipheriv(h.alg,key,Buffer.from(e.nonce,'hex'));d.setAAD(Buffer.from(JSON.stringify(h)));d.setAuthTag(Buffer.from(e.tag,'hex'));const first=d.update(ct);let plain;try{plain=Buffer.concat([first,d.final()]);const rows=JSON.parse(plain.toString('utf8'));if(!Array.isArray(rows))throw Error('Invalid payload');return rows;}finally{first.fill(0);if(plain)plain.fill(0);}});
}
function readLessons(source,repo){
 if(!/^[a-f0-9]{64}$/.test(repo))throw Error('Invalid repository scope');const db=new DatabaseSync(source,{readOnly:true});
 try{db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');const rows=db.prepare('SELECT id,repo,commit_sha,body,lexical,model,embedding,created FROM lessons WHERE repo=? ORDER BY id LIMIT 1001').all(repo);if(rows.length>1000)throw Error('Record limit exceeded');return rows.map(r=>({...r}));}finally{db.close();}
}
function publish(destination,content){
 const tmp=path.join(path.dirname(destination),'.astra-'+randomUUID()+'.tmp');let fd;
 try{fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,content,'utf8');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.linkSync(tmp,destination);}finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
}
function exportLessons(provider,repo,keyId,source,destination){const rows=readLessons(source,repo),encrypted=seal(provider,repo,keyId,rows);if(JSON.stringify(open(provider,repo,encrypted))!==JSON.stringify(rows))throw Error('Snapshot verification failed');publish(destination,encrypted);return {count:rows.length,keyId};}
function rotate(provider,repo,source,destination){const rows=open(provider,repo,fs.readFileSync(source,'utf8')),keyId=provider.create(),encrypted=seal(provider,repo,keyId,rows);if(JSON.stringify(open(provider,repo,encrypted))!==JSON.stringify(rows))throw Error('Rotation verification failed');publish(destination,encrypted);return {count:rows.length,keyId};}
module.exports={seal,open,readLessons,publish,exportLessons,rotate};
