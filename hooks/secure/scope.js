'use strict';
// Local tenant namespace: authorization is an explicit enrollment by the OS account owner.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
function privateDir(dir){
 if(process.platform!=='linux')throw Error('Tenant isolation requires a validated Linux host');
 if(typeof dir!=='string'||!path.isAbsolute(dir)||path.resolve(dir)!==dir||fs.realpathSync(dir)!==dir)throw Error('Invalid private directory');
 const st=fs.lstatSync(dir);if(!st.isDirectory()||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('Invalid private directory');return st;
}
function git(cwd,args){
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)));
 const value=execFileSync('/usr/bin/git',['--no-replace-objects',...args],{cwd,env,encoding:'utf8',timeout:5000,maxBuffer:8192,stdio:['ignore','pipe','ignore']});
 if(!value.endsWith('\n')||/[\r\n\x00]/.test(value.slice(0,-1)))throw Error('Invalid Git identity');return value.slice(0,-1);
}
function identity(cwd){
 const actual=path.resolve(cwd);if(fs.realpathSync(actual)!==actual)throw Error('Repository path alias denied');
 const root=git(actual,['rev-parse','--show-toplevel']),gitdir=git(actual,['rev-parse','--absolute-git-dir']),commit=git(actual,['rev-parse','--verify','HEAD^{commit}']);
 if(fs.realpathSync(root)!==root||fs.realpathSync(gitdir)!==gitdir||! /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit))throw Error('Invalid repository identity');
 const a=fs.statSync(root,{bigint:true}),b=fs.statSync(gitdir,{bigint:true});
 if(!a.isDirectory()||!b.isDirectory())throw Error('Invalid repository directory');
 return {fingerprint:hash(['astra-checkout-v1',root,String(a.dev),String(a.ino),String(a.birthtimeNs),gitdir,String(b.dev),String(b.ino),String(b.birthtimeNs)]),commit};
}
function namespace(root,tenant,cwd,create=false){
 const base=privateDir(root);if(typeof tenant!=='string'||!/^[a-z][a-z0-9-]{0,31}$/.test(tenant))throw Error('Invalid tenant label');
 const repo=identity(cwd),dir=path.join(root,tenant);
 if(create){try{fs.mkdirSync(dir,{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}}
 const st=privateDir(dir);
 // Include directory identities so copying a registry or moving it cannot authorize a new scope.
 const id=hash(['astra-tenant-v1',process.getuid(),root,base.dev,base.ino,tenant,st.dev,st.ino,repo.fingerprint]);
 return {repo:{id,commit:repo.commit},approval:path.join(dir,id+'.json'),file:path.join(dir,id+'.enc'),dir};
}
function syncDir(dir){const fd=fs.openSync(dir,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function enroll(root,tenant,cwd,confirmed=false){
 if(confirmed!==true)throw Error('Explicit enrollment confirmation required');
 const n=namespace(root,tenant,cwd,true),fd=fs.openSync(n.approval,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify({v:1,scope:n.repo.id,uid:process.getuid()}));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}syncDir(n.dir);return {enrolled:true,scope:n.repo.id};
}
function authorize(root,tenant,cwd){
 const n=namespace(root,tenant,cwd),fd=fs.openSync(n.approval,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW|fs.constants.O_NONBLOCK);
 try{const st=fs.fstatSync(fd);if(!st.isFile()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size>512)throw Error('Invalid tenant approval');
  const raw=Buffer.alloc(513),size=fs.readSync(fd,raw,0,raw.length,null);if(size!==st.size)throw Error('Invalid tenant approval');
  let a;try{a=JSON.parse(raw.subarray(0,size).toString('utf8'));}catch{throw Error('Invalid tenant approval');}
  if(!a||a.v!==1||a.scope!==n.repo.id||a.uid!==process.getuid()||Object.keys(a).length!==3)throw Error('Tenant approval mismatch');
 }finally{fs.closeSync(fd);}return n;
}
module.exports={identity,enroll,authorize};
