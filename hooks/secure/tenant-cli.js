#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const {enroll,authorize}=require('./scope');
const {parseJson}=require('./classify');
const USAGE='Usage: tenant <absolute-private-root> <tenant> enroll --confirm | init | learn (JSON stdin) | recall <query> | purge --confirm | expire <days> --confirm | backup --confirm | restore <days> --confirm | discard-backup --confirm';
async function run(args,cwd=process.cwd(),{backend,provider,readInput=()=>fs.readFileSync(0,'utf8'),enabled}={}){
 if(!(enabled||require('../astra-memory').enabled)())throw Error('ASTRA memory is disabled');
 const [root,tenant,cmd,...rest]=args;
 if(!['enroll','init','learn','recall','purge','expire','backup','restore','discard-backup'].includes(cmd)||(['init','learn'].includes(cmd)&&rest.length)||(['enroll','purge','backup','discard-backup'].includes(cmd)&&(rest.length!==1||rest[0]!=='--confirm'))||(['expire','restore'].includes(cmd)&&(rest.length!==2||!/^\d{1,4}$/.test(rest[0])||rest[1]!=='--confirm'))||(cmd==='recall'&&(rest.length!==1||!rest[0].trim()||rest[0].length>2000)))throw Error(USAGE);
 if(cmd==='enroll')return enroll(root,tenant,cwd,true);
 const {repo,file}=authorize(root,tenant,cwd); // No arbitrary file or caller-supplied scope.
 const store=backend||require('./store'),p=provider||require('./keys').linuxProvider();
 if(cmd==='init'){if(fs.existsSync(file))throw Error('Tenant store already exists');const id=p.create();store.initialize(p,repo.id,id,file);return {initialized:true,scope:repo.id};}
 if(cmd==='learn'){const input=readInput();if(typeof input!=='string'||input.length>12000)throw Error('Lesson too long');return store.learn(p,repo,file,parseJson(input));}
 if(cmd==='recall')return store.recall(p,repo,file,rest[0]);
 return require('./retention').maintain({backend:store,provider:p,repo,file,operation:cmd,days:['expire','restore'].includes(cmd)?Number(rest[0]):null,confirmed:true});
}
if(require.main===module)run(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2))).catch(()=>{console.error('Tenant operation denied or failed; check enrollment, private directory, repository and keyring. No sharing or plaintext fallback.');process.exitCode=1;});
module.exports={run};
