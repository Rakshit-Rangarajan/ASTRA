// SQLite and vector ranking are embedded in the Node 22 runtime; no external service.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const tokens = s => String(s).toLowerCase().match(/[a-z0-9_]{2,}/g) || [];
function lexical(s) {
  const v = Array(256).fill(0);
  for (const t of tokens(s)) {
    const h = createHash('sha256').update(t).digest();
    v[h[0]] += h[1] & 1 ? 1 : -1;
  }
  return v;
}
function cosine(a,b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) return 0;
  let dot=0, aa=0, bb=0;
  for (let i=0;i<a.length;i++) { dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i]; }
  return aa && bb ? dot / Math.sqrt(aa*bb) : 0;
}
function open(filename) {
  const { DatabaseSync } = require('node:sqlite');
  if (filename !== ':memory:') {
    fs.mkdirSync(path.dirname(filename), {recursive:true, mode:0o700});
    try { fs.closeSync(fs.openSync(filename, 'wx', 0o600)); }
    catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  const db = new DatabaseSync(filename);
  try {
    db.exec("PRAGMA busy_timeout=1000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, repo TEXT NOT NULL, commit_sha TEXT NOT NULL, body TEXT NOT NULL, lexical TEXT NOT NULL, model TEXT, embedding TEXT, created INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS lessons_repo ON lessons(repo, created DESC); CREATE INDEX IF NOT EXISTS lessons_repo_model ON lessons(repo,model)");
    db.function('astra_rank', {deterministic:true}, (body,lex,model,vec,qWords,qLex,qModel,qVec) => {
      const words = JSON.parse(qWords);
      const seen = new Set(tokens(Object.values(JSON.parse(body)).flat().join(' ')));
      const overlap = words.filter(w=>seen.has(w)).length / Math.max(1,words.length);
      const keyword = 0.5*Math.max(0,cosine(JSON.parse(qLex),JSON.parse(lex)))+0.5*overlap;
      if (!qVec || model!==qModel || !vec) return keyword;
      const a=JSON.parse(qVec), b=JSON.parse(vec);
      if (a.length!==b.length) return keyword;
      return 0.6*Math.max(0,cosine(a,b))+0.4*keyword;
    });
    return db;
  } catch(e) { db.close(); throw e; }
}
function rank(db,repo,query,model='',embedding=null) {
  const qWords=JSON.stringify([...new Set(tokens(query))]);
  const qLex=JSON.stringify(lexical(query));
  const qVec=embedding ? JSON.stringify(embedding) : null;
  return db.prepare('WITH ranked AS MATERIALIZED (SELECT id,commit_sha,body,created,astra_rank(body,lexical,model,embedding,?,?,?,?) AS score FROM lessons WHERE repo=?) SELECT id,commit_sha,body,score FROM ranked WHERE score>=0.16 ORDER BY score DESC,created DESC,id LIMIT 4')
    .all(qWords,qLex,model,qVec,repo).map(r=>({id:r.id,commit:r.commit_sha,body:JSON.parse(r.body),score:r.score}));
}
function health(db) {
  const version=db.prepare('SELECT sqlite_version() AS version').get().version;
  const probe=db.prepare('SELECT astra_rank(?,?,NULL,NULL,?,?,?,NULL) AS score').get(JSON.stringify({lesson:'database locking'}),JSON.stringify(lexical('database locking')),JSON.stringify(['database','locking']),JSON.stringify(lexical('database locking')),'');
  return {sqlite:version,vectorSearch:probe.score>0.99,backend:'embedded SQLite + exact cosine/keyword ranking'};
}
module.exports={open,rank,health,lexical,cosine};
