'use strict';
const {randomBytes,randomUUID}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const idOk=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id);
function linuxProvider({platform=process.platform,run=spawnSync}={}){
 if(platform!=='linux')throw Error('OS key provider unsupported');
 function call(args,input){
  const r=run('/usr/bin/secret-tool',args,{input,encoding:'utf8',timeout:10000,maxBuffer:4096,shell:false,stdio:['pipe','pipe','ignore']});
  if(r.error||r.status!==0)throw Error('OS key provider unavailable or key missing');
  return r.stdout;
 }
 function lookup(id){
  if(!idOk(id))throw Error('Invalid key ID');
  const value=call(['lookup','application','astra-secure','key-id',id]).trim();
  if(!/^[a-f0-9]{64}$/.test(value))throw Error('Invalid stored key');
  return Buffer.from(value,'hex');
 }
 function create(){
  const id=randomUUID(),key=randomBytes(32);
  try{call(['store','--label=ASTRA Secure key','application','astra-secure','key-id',id],key.toString('hex'));const stored=lookup(id);try{if(!stored.equals(key))throw Error('Key read-back mismatch');}finally{stored.fill(0);}return id;}finally{key.fill(0);}
 }
 return {create,lookup};
}
module.exports={linuxProvider,idOk};
