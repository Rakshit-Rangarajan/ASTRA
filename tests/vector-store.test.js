const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const v=require('../hooks/astra-vector-store');
function put(db,id,repo,lesson,model=null,embedding=null,created=1){
  db.prepare('INSERT INTO lessons VALUES (?,?,?,?,?,?,?,?)').run(id,repo,'abc',JSON.stringify({lesson}),JSON.stringify(v.lexical(lesson)),model,embedding?JSON.stringify(embedding):null,created);
}
test('embedded store initializes without a service and persists vectors',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'astra-vector-'));
  const file=path.join(dir,'nested','memory.sqlite');
  let db=v.open(file);
  try{
    assert.equal(v.health(db).vectorSearch,true);
    put(db,'a','repo1','database locking concurrency');
    put(db,'b','repo2','database locking concurrency');
    db.close();db=v.open(file);
    assert.deepEqual(v.rank(db,'repo1','database locking').map(r=>r.id),['a']);
    assert.equal(v.rank(db,'other','database locking').length,0);
    assert.equal(fs.existsSync(file),true);
  }finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('semantic vectors are optional and only compared within a compatible model',()=>{
  const db=v.open(':memory:');
  try{
    put(db,'a','repo','concurrency','model-a',[1,0]);
    put(db,'b','repo','concurrency','model-b',[1,0]);
    put(db,'c','repo','concurrency','model-a',[1,0,0]);
    assert.deepEqual(v.rank(db,'repo','unrelated phrase','model-a',[1,0]).map(r=>r.id),['a']);
  }finally{db.close();}
});
test('older relevant lessons are not lost behind a recency-only scan cap',()=>{
  const db=v.open(':memory:');
  try{
    put(db,'target','repo','quaternion interpolation',null,null,1);
    db.exec('BEGIN');
    for(let i=0;i<2001;i++)put(db,'noise-'+i,'repo','database pool',null,null,i+2);
    db.exec('COMMIT');
    assert.equal(v.rank(db,'repo','quaternion interpolation')[0].id,'target');
  }finally{db.close();}
});
