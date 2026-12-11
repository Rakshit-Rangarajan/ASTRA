'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const {spawnSync}=require('node:child_process');const {randomUUID}=require('node:crypto');
const {linuxProvider,idOk}=require('../hooks/secure/keys');const {seal,open}=require('../hooks/secure/snapshot');
test('native Secret Service roundtrip and rotation with isolated synthetic keys',()=>{
 assert.equal(process.platform,'linux','Linux keyring test requires Linux');
 assert.doesNotThrow(()=>fs.accessSync('/usr/bin/secret-tool',fs.constants.X_OK),'native Secret Service executable unavailable');
 assert.ok(process.env.DBUS_SESSION_BUS_ADDRESS,'approved desktop Secret Service session required');
 const created=new Set();const provider=linuxProvider({run(exe,args,opts){if(args[0]==='store'){const id=args[args.indexOf('key-id')+1];assert.ok(idOk(id));created.add(id);}return spawnSync(exe,args,opts);}});
 const repo='a'.repeat(64),rows=[{lesson:'synthetic native keyring fixture'}];
 try{
  const first=provider.create(),second=provider.create();assert.notEqual(first,second);
  const key1=provider.lookup(first),key2=provider.lookup(second);try{assert.equal(key1.length,32);assert.equal(key2.length,32);assert.ok(!key1.equals(key2));}finally{key1.fill(0);key2.fill(0);}
  const old=seal(provider,repo,first,rows),rotated=seal(provider,repo,second,open(provider,repo,old));assert.deepEqual(open(provider,repo,rotated),rows);assert.deepEqual(open(provider,repo,old),rows);
  assert.throws(()=>open(provider,'b'.repeat(64),rotated));assert.throws(()=>provider.lookup(randomUUID()));
 }finally{for(const id of created){const result=spawnSync('/usr/bin/secret-tool',['clear','application','astra-secure','key-id',id],{stdio:'ignore',timeout:10000});assert.equal(result.status,0,'cleanup of generated test key failed');}}
});
