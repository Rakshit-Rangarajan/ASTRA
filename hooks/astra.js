#!/usr/bin/env node
// ASTRA workflow: explicit local quality gate, evidence capture and analytics.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process');
const memory=require('./astra-memory');
const {parseJson}=require('./secure/classify');
const evidenceStore=require('./astra-evidence');
function git(cwd,args){
  return execFileSync('git',args,{cwd,encoding:'utf8',timeout:5000,maxBuffer:1024*1024,stdio:['ignore','pipe','pipe']}).trim();
}
function init(db){
  db.exec("CREATE TABLE IF NOT EXISTS astra_events (id INTEGER PRIMARY KEY, repo TEXT NOT NULL, commit_sha TEXT NOT NULL, kind TEXT NOT NULL, outcome TEXT NOT NULL, duration_ms INTEGER NOT NULL, matches INTEGER NOT NULL DEFAULT 0, context_chars INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS astra_events_repo ON astra_events(repo,created)");
}
function event(db,repo,kind,outcome,duration=0,matches=0,chars=0){
  init(db);
  if(!['verify','recall'].includes(kind)||!['pass','fail','error','ok'].includes(outcome))throw Error('Invalid event');
  db.prepare('INSERT INTO astra_events(repo,commit_sha,kind,outcome,duration_ms,matches,context_chars,created) VALUES (?,?,?,?,?,?,?,?)').run(repo.id,repo.commit,kind,outcome,Math.max(0,Math.round(duration)),matches,chars,Date.now());
}
function report(db,repo){
  init(db);
  const counts=db.prepare('SELECT kind,outcome,COUNT(*) AS count,ROUND(AVG(duration_ms)) AS avg_ms,SUM(matches) AS matches,SUM(context_chars) AS context_chars FROM astra_events WHERE repo=? GROUP BY kind,outcome ORDER BY kind,outcome').all(repo.id);
  const lessons=db.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN embedding IS NOT NULL THEN 1 ELSE 0 END) AS embedded FROM lessons WHERE repo=?').get(repo.id);
  const recent=db.prepare('SELECT commit_sha,kind,outcome,duration_ms,matches,context_chars,created FROM astra_events WHERE repo=? ORDER BY id DESC LIMIT 30').all(repo.id);
  return {lessons:lessons.total,embedded:lessons.embedded||0,counts,recent,checks:evidenceStore.summary(db,repo),recentFailures:evidenceStore.failures(db,repo)};
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dashboard(stats){
  const row=values=>'<tr>'+values.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>';
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASTRA Pulse</title><style>body{font:16px system-ui;margin:3rem auto;padding:1rem;max-width:1000px;color:#dbeafe;background:#0d1727}table{border-collapse:collapse;width:100%;margin:1rem 0}td,th{border-bottom:1px solid #40506a;padding:.55rem;text-align:left}h1{letter-spacing:.12em}small{color:#aab9d0}</style><h1>ASTRA / PULSE</h1><p>Repository-local engineering analytics</p><h2>'+esc(stats.lessons)+' lessons · '+esc(stats.embedded)+' semantic embeddings</h2><small>Context characters are measured, not tokens or monetary savings. No raw prompts are logged.</small><h2>Activity summary</h2><table><thead><tr><th>Kind</th><th>Outcome</th><th>Count</th><th>Avg ms</th><th>Matches</th><th>Context chars</th></tr></thead><tbody>'+stats.counts.map(x=>row([x.kind,x.outcome,x.count,x.avg_ms,x.matches,x.context_chars])).join('')+'</tbody></table><h2>Observed checks</h2><table><thead><tr><th>Family</th><th>Outcome</th><th>Count</th></tr></thead><tbody>'+ (stats.checks||[]).map(x=>row([x.family,x.outcome,x.count])).join('') +'</tbody></table><h2>Recent events</h2><table><thead><tr><th>Commit</th><th>Kind</th><th>Outcome</th><th>ms</th><th>Date UTC</th></tr></thead><tbody>'+stats.recent.map(x=>row([x.commit_sha.slice(0,12),x.kind,x.outcome,x.duration_ms,new Date(x.created).toISOString()])).join('')+'</tbody></table></html>';
}
async function verify(db,cwd,argv,lesson=null){
  if(!argv.length||argv.some(x=>typeof x!=='string'||x.includes('\0')))throw Error('Specify an explicit executable and arguments after --');
  const root=git(cwd,['rev-parse','--show-toplevel']);
  const repo=memory.project(root);
  if(!repo.commit||git(root,['status','--porcelain','--untracked-files=all']))throw Error('Verify requires a clean, committed Git checkout');
  if(lesson)memory.cleanLesson({...lesson,verified:true,evidence:'Pending local verification'});
  const start=Date.now();
  let result;
  try{
    git(root,['show','--format=','--check','HEAD']);
    // Explicit invocation only; never run commands found in retrieved memory.
    result=spawnSync(argv[0],argv.slice(1),{cwd:root,shell:false,stdio:'inherit',timeout:120000,maxBuffer:1024*1024});
    const unchanged=git(root,['rev-parse','HEAD'])===repo.commit&&!git(root,['status','--porcelain','--untracked-files=all']);
    const passed=result.status===0&&!result.error&&unchanged;
    event(db,repo,'verify',passed?'pass':'fail',Date.now()-start);
    const family=evidenceStore.classify(argv.join(' '));
    if(family && (result.status===null || Number.isInteger(result.status)&&result.status>=0&&result.status<=255)){
      const id=require('node:crypto').randomBytes(32).toString('hex');
      evidenceStore.record(db,repo,{id,family,outcome:result.error||!unchanged||result.status===null?'tool_error':result.status===0?'pass':'fail',exitCode:result.status},!unchanged,'verify');
    }
    if(!passed)return {passed:false,exitCode:result.status,unchanged,lesson:null};
  }catch(e){event(db,repo,'verify','error',Date.now()-start);throw e;}
  // Record only verified facts. Root causes and proposed summaries remain user/agent attestations.
  const evidence='Explicit local check exited 0 on clean commit '+repo.commit+'; git show --check passed.';
  const note=lesson?{...lesson,evidence,verified:true}:{issue:'Committed change verification',rootCause:'Not independently determined',change:'Verified committed changes',evidence,lesson:'This commit passed the explicitly supplied local check. Recheck on future changes.',paths:[],verified:true};
  const stored=await memory.learn(db,repo,note);
  return {passed:true,commit:repo.commit,lesson:stored.id,verification:'Exit status verified; scope and adequacy of supplied check are not independently assessed'};
}
async function main(args=process.argv.slice(2)){
  const [cmd,...rest]=args;
  if(cmd==='doctor'){
    const info={node:process.version,memoryEnabled:memory.enabled(),database:memory.databasePath()};
    try{const db=memory.openStore(':memory:');try{Object.assign(info,require('./astra-vector-store').health(db));}finally{db.close();}}catch(e){info.error=e.message;process.exitCode=1;}
    console.log(JSON.stringify(info,null,2));return;
  }
  if(!memory.enabled())throw Error('ASTRA memory is disabled; unset ASTRA_MEMORY or set it to 1');
  if(cmd==='init'){console.log(JSON.stringify(memory.initialize(),null,2));return;}
  if(!['verify','stats','dashboard','purge','learn','recall','decide','failures'].includes(cmd))throw Error('Usage: astra init | doctor | verify [--lesson FILE] -- EXEC ARG... | stats | failures | dashboard | purge --confirm | learn | recall QUERY | decide QUERY');
  const repo=memory.project();
  const db=memory.openStore();
  try{
    if(cmd==='verify'){
      const i=rest.indexOf('--');
      if(i!==0&&!(i===2&&rest[0]==='--lesson'))throw Error('Usage: verify [--lesson FILE] -- EXEC ARG...');
      const lesson=i===2?parseJson(fs.readFileSync(rest[1],'utf8')):null;
      const r=await verify(db,process.cwd(),rest.slice(i+1),lesson);console.log(JSON.stringify(r));if(!r.passed)process.exitCode=1;
    }else if(cmd==='failures')console.log(JSON.stringify(evidenceStore.failures(db,repo),null,2));
    else if(cmd==='stats')console.log(JSON.stringify(report(db,repo),null,2));
    else if(cmd==='dashboard')process.stdout.write(dashboard(report(db,repo)));
    else if(cmd==='purge'){
      if(rest[0]!=='--confirm')throw Error('Use purge --confirm');
      init(db);evidenceStore.init(db);
      db.exec('BEGIN');
      try{const lessons=db.prepare('DELETE FROM lessons WHERE repo=?').run(repo.id).changes;const events=db.prepare('DELETE FROM astra_events WHERE repo=?').run(repo.id).changes;const checks=db.prepare('DELETE FROM astra_checks WHERE repo=?').run(repo.id).changes;db.exec('COMMIT');console.log(JSON.stringify({lessons,events,checks}));}
      catch(e){db.exec('ROLLBACK');throw e;}
    }else if(cmd==='learn'){
      const input=fs.readFileSync(0,'utf8');if(input.length>12000)throw Error('Lesson too long');
      console.log(JSON.stringify(await memory.learn(db,repo,parseJson(input))));
    }else{
      const start=Date.now(),q=rest.join(' '),hits=await memory.recall(db,repo,q);
      event(db,repo,'recall','ok',Date.now()-start,hits.length,memory.context(q,hits).length);
      console.log(JSON.stringify(cmd==='recall'?hits:memory.decide(q,hits),null,2));
    }
  }finally{db.close();}
}
module.exports={init,event,report,dashboard,verify,main};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
