const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const m=require('../hooks/ponytail-memory');
const w=require('../hooks/astra');
test('quality gate records observed exit status; only successful clean commits are learned',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'astra-workflow-'));

  const root=path.join(dir,'repo');fs.mkdirSync(root);
  const git=(...args)=>execFileSync('git',args,{cwd:root,stdio:'ignore'});
  git('init');git('config','user.name','ASTRA test');git('config','user.email','test@example.invalid');
  fs.writeFileSync(path.join(root,'test.txt'),'hello\n');git('add','.');git('commit','-m','initial');
  const db=m.openStore(path.join(dir,'db.sqlite'));t.after(()=>{db.close();fs.rmSync(dir,{recursive:true,force:true});});
  const repo=m.project(root);
  assert.equal((await w.verify(db,root,[process.execPath,'-e','process.exit(1)'])).passed,false);
  assert.equal(w.report(db,repo).lessons,0);
  assert.equal((await w.verify(db,root,[process.execPath,'-e','process.exit(0)'])).passed,true);
  const stats=w.report(db,repo);assert.equal(stats.lessons,1);
  assert.equal(stats.recent.length,2);assert.equal(stats.recent[0].outcome,'pass');
  assert.equal(w.report(db,{id:'other'}).lessons,0);
  assert.match(w.dashboard(stats),/ASTRA \/ PULSE/);
  fs.writeFileSync(path.join(root,'test.txt'),'dirty\n');
  await assert.rejects(w.verify(db,root,[process.execPath,'-e','process.exit(0)']),/clean/);
});
test('dashboard escapes data and exposes measured context characters only',()=>{
  const html=w.dashboard({lessons:1,embedded:0,counts:[{kind:'<script>',outcome:'ok',count:1,avg_ms:1,matches:1,context_chars:20}],recent:[]});
  assert.ok(!html.includes('<script>'));assert.ok(html.includes('&lt;script&gt;'));assert.match(html,/not tokens/);
});
