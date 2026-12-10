'use strict';
function impact(graph,changed,{depth=3,limit=100}={}){
 if(!Array.isArray(changed)||changed.length===0||changed.length>100||!Number.isInteger(depth)||depth<0||depth>8||!Number.isInteger(limit)||limit<1||limit>500)throw Error('Invalid impact bounds');
 const known=new Set(graph.files),unknown=changed.filter(p=>!known.has(p)),seen=new Map(),queue=[],reverse=new Map();
 for(const e of graph.edges){if(!reverse.has(e.to))reverse.set(e.to,new Set());reverse.get(e.to).add(e.from);}
 let truncated=false;
 for(const p of [...new Set(changed)].sort()){if(!known.has(p))continue;if(seen.size>=limit){truncated=true;break;}seen.set(p,0);queue.push(p);}
 for(let i=0;i<queue.length;i++){
  const p=queue[i],d=seen.get(p);if(d===depth){if([...(reverse.get(p)||[])].some(x=>!seen.has(x)))truncated=true;continue;}
  for(const next of [...(reverse.get(p)||[])].sort()){if(seen.has(next))continue;if(seen.size>=limit){truncated=true;continue;}seen.set(next,d+1);queue.push(next);}
 }
 return {affected:queue.map(path=>({path,distance:seen.get(path)})),unknown,truncated,partial:graph.partial>0||graph.unresolved>0,scope:'static relative imports only'};
}
module.exports={impact};
