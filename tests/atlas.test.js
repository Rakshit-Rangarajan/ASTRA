'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const atlas=require('../hooks/astra-atlas');
const oid='a'.repeat(40);
const entry=(file,mode='100644',size=42)=>`${mode} blob ${oid} ${size}\t${file}\0`;
test('metadata parser accepts supported source files and excludes sensitive and unsupported paths',()=>{
 const result=atlas.parseTree(entry('src/a.ts')+entry('src/b.py')+entry('secrets/a.js')+entry('src/private_key.py')+entry('node_modules/x.js')+entry('link.js','120000')+entry('big.cs','100644',1048577)+entry('README.md')+entry('src/a\nb.ts'));
 assert.deepEqual(result.files.map(f=>[f.path,f.language]),[['src/a.ts','typescript'],['src/b.py','python']]);assert.equal(result.skipped,7);
});
test('committed snapshot, literal query, replacement and dirty worktree isolation',()=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-'));const db=new DatabaseSync(':memory:');
 const git=(...args)=>execFileSync('git',args,{cwd,stdio:'ignore'});
 try{
  git('init','-q');git('config','user.name','Atlas Test');git('config','user.email','atlas@example.invalid');
  fs.writeFileSync(path.join(cwd,'auth.ts'),'never persisted body');fs.writeFileSync(path.join(cwd,'credentials.py'),'private');
  git('add','.');git('commit','-qm','initial');
  fs.writeFileSync(path.join(cwd,'untracked.js'),'private');fs.writeFileSync(path.join(cwd,'auth.ts'),'dirty');
  const first=atlas.index(db,cwd);assert.equal(first.indexed,1);assert.equal(first.skipped,1);
  const hits=atlas.find(db,'AUTH');assert.equal(hits[0].path,'auth.ts');assert.equal(hits[0].bytes,20);assert.equal(atlas.find(db,'%').length,0);assert.equal(atlas.find(db,'untracked').length,0);
  assert.throws(()=>atlas.find(db,''));assert.throws(()=>atlas.find(db,'auth',101));
  git('rm','-f','auth.ts');fs.writeFileSync(path.join(cwd,'service.cs'),'class Service {}');git('add','service.cs');git('commit','-qm','replacement');
  const second=atlas.index(db,cwd);assert.notEqual(first.commit,second.commit);assert.equal(atlas.find(db,'auth').length,0);assert.equal(atlas.find(db,'service')[0].language,'csharp');
  assert.equal(atlas.main(['inventory'],cwd).indexed,1);assert.equal(atlas.main(['find','service'],cwd).matches.length,1);
  assert.throws(()=>atlas.main(['unknown'],cwd));
 }finally{db.close();fs.rmSync(cwd,{recursive:true,force:true});}
});
