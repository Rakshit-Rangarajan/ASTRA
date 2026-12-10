'use strict';
const path=require('node:path').posix;
function resolveImport(from,spec,paths){
 if(typeof spec!=='string'||!/^\.\.?\/[A-Za-z0-9_./-]{1,240}$/.test(spec))return null;
 const base=path.normalize(path.join(path.dirname(from),spec));
 if(base.startsWith('../')||base==='..'||path.isAbsolute(base))return null;
 const candidates=[base,...['.ts','.tsx','.js','.jsx','.mjs','.cjs'].map(e=>base+e),...['.ts','.tsx','.js','.jsx'].map(e=>path.join(base,'index'+e))];
 const hits=[...new Set(candidates)].filter(p=>paths.has(p));
 return hits.length===1?hits[0]:null;
}
function buildGraph(records){
 const paths=new Set(records.map(r=>r.path));
 const edges=[],symbols=[];let unresolved=0,partial=0;
 for(const r of records){
  if(r.partial)partial++;
  for(const s of r.symbols||[])symbols.push({path:r.path,...s});
  for(const spec of new Set(r.imports||[])){
   const to=resolveImport(r.path,spec,paths);
   if(to&&to!==r.path)edges.push({from:r.path,to,kind:'relative-import'});
   else unresolved++;
  }
 }
 return {files:[...paths].sort(),symbols,edges,unresolved,partial};
}
module.exports={resolveImport,buildGraph};
