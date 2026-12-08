// Store only allowlisted check families and observed status, never raw tool input/output.
const {createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s).digest('hex');
const families=[
 ['node-test',/^node --test$/],['npm-test',/^npm (?:run )?test$/],['pnpm-test',/^pnpm (?:run )?test$/],['yarn-test',/^yarn (?:run )?test$/],
 ['pytest',/^(?:python(?:3)? -m )?pytest(?: -q)?$/],['dotnet-test',/^dotnet test$/],['go-test',/^go test \.\/\.\.\.$/],['cargo-test',/^cargo test$/],
 ['npm-build',/^npm run build$/],['npm-lint',/^npm run lint$/],['npm-typecheck',/^npm run typecheck$/]
];
function classify(command){
 if(typeof command!=='string'||command.length>128)return null;
 const s=command.trim().replace(/[ \t]+/g,' ');
 return families.find(([,re])=>re.test(s))?.[0]||null;
}
function fromHook(d){
 if(!d||d.tool_name!=='Bash'||!['PostToolUse','PostToolUseFailure'].includes(d.hook_event_name)||d.agent_type||d.agent_id||d.is_interrupt===true)return null;
 const family=classify(d.tool_input?.command);
 if(!family||typeof d.session_id!=='string'||!d.session_id||typeof d.tool_use_id!=='string'||!d.tool_use_id||d.session_id.length>256||d.tool_use_id.length>256)return null;
 const code=d.tool_response?.exit_code??d.tool_response?.exitCode;
 const observed=Number.isInteger(code)&&code>=0&&code<=255?code:null;
 const outcome=d.hook_event_name==='PostToolUseFailure'?'tool_error':observed===null?'completed_unknown':observed===0?'pass':'fail';
 return {id:hash(JSON.stringify([d.session_id,d.tool_use_id])),family,outcome,exitCode:observed};
}
function init(db){
 db.exec("CREATE TABLE IF NOT EXISTS astra_checks (repo TEXT NOT NULL,id TEXT NOT NULL,commit_sha TEXT NOT NULL,family TEXT NOT NULL,outcome TEXT NOT NULL,exit_code INTEGER,dirty INTEGER,source TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(repo,id)); CREATE INDEX IF NOT EXISTS astra_checks_recent ON astra_checks(repo,created DESC)");
}
function record(db,repo,observation,dirty,source='hook'){
 init(db);
 if(!/^[a-f0-9]{64}$/.test(observation.id)||!families.some(([f])=>f===observation.family)||!['pass','fail','tool_error','completed_unknown'].includes(observation.outcome)||!['hook','verify'].includes(source))throw Error('Invalid check observation');
 const code=observation.exitCode;
 if(code!==null&&(!Number.isInteger(code)||code<0||code>255))throw Error('Invalid exit code');
 return db.prepare('INSERT OR IGNORE INTO astra_checks(repo,id,commit_sha,family,outcome,exit_code,dirty,source,created) VALUES (?,?,?,?,?,?,?,?,?)').run(repo.id,observation.id,repo.commit,observation.family,observation.outcome,code,dirty===true?1:dirty===false?0:null,source,Date.now()).changes;
}
function summary(db,repo){
 init(db);
 return db.prepare('SELECT family,outcome,COUNT(*) AS count FROM astra_checks WHERE repo=? GROUP BY family,outcome ORDER BY family,outcome').all(repo.id);
}
function failures(db,repo){
 init(db);
 // Latest outcome per family: unknown and tool errors never imply verified failure.
 return db.prepare("WITH latest AS (SELECT family,outcome,commit_sha,created,dirty,ROW_NUMBER() OVER(PARTITION BY family ORDER BY created DESC,rowid DESC) AS n FROM astra_checks WHERE repo=?) SELECT family,outcome,commit_sha,dirty,created FROM latest WHERE n=1 AND outcome IN ('fail','tool_error') ORDER BY created DESC LIMIT 5").all(repo.id);
}
function hint(db,repo,route){
 if(!['debug','guardian','architect'].includes(route))return '';
 const rows=failures(db,repo);
 if(!rows.length)return '';
 return '\nHistorical check outcomes (not root causes; rerun only when appropriate): '+JSON.stringify(rows.map(r=>({family:r.family,outcome:r.outcome,commit:r.commit_sha.slice(0,12),dirty:r.dirty}))).slice(0,650);
}
module.exports={classify,fromHook,init,record,summary,failures,hint};
