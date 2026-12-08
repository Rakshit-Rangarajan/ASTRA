const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const retiredBrand=['pony','tail'].join('');
const sourcePattern=new RegExp(retiredBrand,'i');
const ignored=new Set(['.git','node_modules','coverage']);
function check(dir,relative=''){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(ignored.has(entry.name))continue;
  const rel=path.posix.join(relative,entry.name);
  assert.doesNotMatch(rel,sourcePattern,'Retired name in path: '+rel);
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())check(full,rel);
  else if(entry.isFile()&&(/\.(js|json|md|sh|ps1|ts)$/i.test(entry.name)||entry.name==='LICENSE')){
   let body=fs.readFileSync(full,'utf8');
   // Preserve the single historical benchmark source URL, not runtime branding.
   if(rel==='docs/benchmarks.md')body=body.replace(/https:\/\/github\.com\/Rakshit-Rangarajan\/[^/]+\/blob\/[a-f0-9]+\/benchmarks\/results\/2026-10-07-agentic\.md/,'[source]');
   assert.ok(!sourcePattern.test(body),'Retired name in '+rel);
  }
 }
}
test('all source paths and text use ASTRA branding except benchmark source provenance',()=>check(root));
test('configuration and installed database location remain stable',()=>{
 const cfg=require('../hooks/astra-config'),mem=require('../hooks/astra-memory');
 const expected=path.join(cfg.getConfigDir(),'memory.sqlite');
 const previous=process.env.ASTRA_MEMORY_DB;
 try{delete process.env.ASTRA_MEMORY_DB;assert.equal(mem.databasePath(),expected);}
 finally{if(previous!==undefined)process.env.ASTRA_MEMORY_DB=previous;}
 assert.ok(cfg.isDeactivationCommand('stop astra'));
 assert.ok(!cfg.isDeactivationCommand('stop '+retiredBrand));
});
