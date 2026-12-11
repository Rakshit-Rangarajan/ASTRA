'use strict';
// Until an independently verified host adapter exists, never auto-inject workspace data.
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {identity}=require('./scope');
const {classify,parseJson}=require('./classify');
const endpoint='http://127.0.0.1:11434/api/embed';
const allowedKeys=['version','checkout','endpoint','dataClass','retention','expiresAt'];
function hostContextAllowed(){return false;}
function loadApproval(file,cwd=process.cwd(),now=Date.now()){
 try{
  if(process.platform!=='linux'||typeof file!=='string'||!path.isAbsolute(file)||path.resolve(file)!==file)return false;
  const dir=path.dirname(file),st=fs.lstatSync(dir);
  if(!st.isDirectory()||fs.realpathSync(dir)!==dir||st.uid!==process.getuid()||(st.mode&0o077)!==0)return false;
  const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);let p;
  try{const info=fs.fstatSync(fd);if(!info.isFile()||info.uid!==process.getuid()||info.nlink!==1||(info.mode&0o077)!==0||info.size>4096)return false;
   const buf=Buffer.alloc(4097),n=fs.readSync(fd,buf,0,buf.length,null);if(n!==info.size)return false;p=parseJson(buf.subarray(0,n).toString('utf8'));
  }finally{fs.closeSync(fd);}
  if(!p||Object.keys(p).length!==allowedKeys.length||allowedKeys.some(k=>!Object.hasOwn(p,k)))return false;
  const expiry=Date.parse(p.expiresAt);
  return p.version===1&&p.checkout===identity(cwd).fingerprint&&p.endpoint===endpoint&&p.dataClass==='synthetic-only'&&p.retention==='operator-attested-no-retention'&&typeof p.expiresAt==='string'&&Number.isFinite(expiry)&&expiry>now&&expiry-now<=30*86400000;
 }catch{return false;}
}
async function localEmbed(text,model,{cwd=process.cwd(),file=process.env.ASTRA_CONTEXT_POLICY,request=http.request}={}){
 if(!loadApproval(file,cwd)||typeof text!=='string'||text.length>6000||classify(text).action!=='allow'||typeof model!=='string'||!model||model.length>128||classify(model).action!=='allow')return null;
 // Explicit operator attestation applies only to synthetic fixtures; no classifier can prove data provenance.
 return new Promise(resolve=>{
  let done=false,req,timer;const finish=value=>{if(done)return;done=true;clearTimeout(timer);resolve(value);};
  const body=JSON.stringify({model,input:text});
  try{
   req=request({hostname:'127.0.0.1',port:11434,path:'/api/embed',method:'POST',agent:false,headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)}},res=>{
    if(res.statusCode!==200){res.destroy();finish(null);return;}
    let size=0;const chunks=[];
    res.on('data',chunk=>{size+=chunk.length;if(size>512*1024){res.destroy();req.destroy();finish(null);}else chunks.push(chunk);});
    res.on('error',()=>finish(null));res.on('aborted',()=>finish(null));
    res.on('end',()=>{try{const v=parseJson(Buffer.concat(chunks).toString('utf8')).embeddings?.[0];finish(Array.isArray(v)&&v.length>0&&v.length<=8192&&v.every(Number.isFinite)?v:null);}catch{finish(null);}});
   });
   req.on('error',()=>finish(null));timer=setTimeout(()=>{req.destroy();finish(null);},2200);req.end(body);
  }catch{if(req)req.destroy();finish(null);}
 });
}
module.exports={endpoint,hostContextAllowed,loadApproval,localEmbed};
