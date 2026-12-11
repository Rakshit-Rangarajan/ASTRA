#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const memory=require('../astra-memory');
const store=require('./store');
const {linuxProvider}=require('./keys');
const USAGE='Usage: secure init <absolute-file> | migrate <absolute-file> <absolute-legacy-db> --confirm | learn <absolute-file> (JSON stdin) | recall <absolute-file> <query> | purge <absolute-file> --confirm';
async function run(args,cwd=process.cwd(),{provider,readInput=()=>fs.readFileSync(0,'utf8')}={}){
 if(!memory.enabled())throw Error('ASTRA memory is disabled');
 const [cmd,file,...rest]=args;
 if(typeof file!=='string'||!['init','migrate','learn','recall','purge'].includes(cmd))throw Error(USAGE);
 if((['init','learn'].includes(cmd)&&rest.length)||(cmd==='migrate'&&(rest.length!==2||rest[1]!=='--confirm'||!require('node:path').isAbsolute(rest[0])))||(cmd==='recall'&&(rest.length!==1||!rest[0].trim()||rest[0].length>2000))||(cmd==='purge'&&(rest.length!==1||rest[0]!=='--confirm')))throw Error(USAGE);
 const repo=memory.project(cwd);if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(repo.commit))throw Error('A committed Git checkout is required');
 const p=provider||linuxProvider();
 if(cmd==='init'){const keyId=p.create();store.initialize(p,repo.id,keyId,file);return {initialized:true,keyId};}
 if(cmd==='migrate'){const keyId=p.create();return store.migrate(p,repo.id,keyId,rest[0],file);}
 if(cmd==='learn'){const input=readInput();if(typeof input!=='string'||input.length>12000)throw Error('Lesson too long');return store.learn(p,repo,file,JSON.parse(input));}
 if(cmd==='recall')return store.recall(p,repo,file,rest[0]);
 return {lessons:await store.purge(p,repo,file)};
}
if(require.main===module)run(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2))).catch(()=>{console.error('Secure operation failed; check usage, repository scope, private directory, lock and OS keyring. No automatic plaintext fallback.');process.exitCode=1;});
module.exports={run};
