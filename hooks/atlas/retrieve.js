'use strict';
// Deterministic metadata ranking. No model calls, embeddings or raw source output.
function retrieve(graph,query,limit=10){
 if(typeof query!=='string'||query.length>256||!query.trim()||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid query or limit');
 const tokens=[...new Set(query.toLowerCase().match(/[\p{L}\p{N}_$]+/gu)||[])].slice(0,20);
 if(!tokens.length)return [];
 const scores=new Map(),reasons=new Map();
 function add(file,score,reason){scores.set(file,(scores.get(file)||0)+score);if(!reasons.has(file))reasons.set(file,new Set());reasons.get(file).add(reason);}
 for(const file of graph.files)for(const t of tokens)if(file.toLowerCase().includes(t))add(file,3,'path');
 for(const s of graph.symbols)for(const t of tokens){const n=s.name.toLowerCase();if(n===t)add(s.path,8,'exact-symbol');else if(n.includes(t))add(s.path,4,'symbol');}
 const seeds=new Map(scores);
 for(const e of graph.edges){if(seeds.has(e.from))add(e.to,1,'dependency');if(seeds.has(e.to))add(e.from,1,'dependent');}
 return [...scores].map(([path,score])=>({path,score,reasons:[...reasons.get(path)].sort()})).sort((a,b)=>b.score-a.score||(a.path<b.path?-1:a.path>b.path?1:0)).slice(0,limit);
}
module.exports={retrieve};
