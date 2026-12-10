'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {extract,grammarName,createAdapter}=require('../hooks/atlas/syntax');
const {resolveImport,buildGraph}=require('../hooks/atlas/graph');
const {retrieve}=require('../hooks/atlas/retrieve');
const {impact}=require('../hooks/atlas/impact');
const {testsFor,isTest}=require('../hooks/atlas/test-map');
const {collect}=require('../hooks/atlas/cache');
const atlas=require('../hooks/astra-atlas');
const record=(path,symbols=[],imports=[],partial=false)=>({path,symbols:symbols.map(name=>({name,kind:'function_declaration',line:1,endLine:2})),imports,partial});
const graph=()=>buildGraph([record('src/auth.ts',['refreshToken']),record('src/api.ts',['route'],['./auth']),record('src/app.ts',[],['./api']),record('tests/auth.test.ts',[],['../src/auth']),record('src/other.ts')]);
function node(type,text='',children=[],fields={},error=false){
 return {type,text,namedChildCount:children.length,namedChild:i=>children[i],childForFieldName:n=>fields[n]||null,startPosition:{row:0},endPosition:{row:1},hasError:error};
}
test('syntax extraction stores identifiers and relative imports only',()=>{
 const fn=node('function_declaration','sensitive source',[],{name:node('identifier','refreshToken')});
 const local=node('import_statement','raw source',[],{source:node('string',"'./auth'")});
 const external=node('import_statement','',[],{source:node('string',"'https://example.invalid/secret'")});
 const result=extract(node('program','raw body',[fn,local,external],{},true));
 assert.deepEqual(result,{symbols:[{name:'refreshToken',kind:'function_declaration',line:1,endLine:2}],imports:['./auth'],partial:true});
 assert.equal(grammarName({path:'ui.tsx',language:'typescript'}),'tsx');
 assert.equal(grammarName({path:'A.cs',language:'csharp'}),'c_sharp');
 assert.throws(()=>grammarName({language:'unknown'}));
});
test('graph resolves only unambiguous local relative imports',()=>{
 const paths=new Set(['src/auth.ts','src/auth.js','src/one.ts','src/folder/index.ts']);
 assert.equal(resolveImport('src/api.ts','./auth',paths),null);
 assert.equal(resolveImport('src/api.ts','./one',paths),'src/one.ts');
 assert.equal(resolveImport('src/api.ts','./folder',paths),'src/folder/index.ts');
 assert.equal(resolveImport('src/api.ts','../../one',paths),null);
 assert.equal(resolveImport('src/api.ts','package',paths),null);
 assert.equal(graph().edges.length,3);
 assert.equal(buildGraph([record('x.ts',[],['./missing'],true)]).unresolved,1);
});
test('graph-guided ranking favors exact symbols and includes connected files',()=>{
 const g=graph(),hits=retrieve(g,'refreshToken');
 assert.equal(hits[0].path,'src/auth.ts');
 assert.ok(hits.some(h=>h.path==='src/api.ts'&&h.reasons.includes('dependent')));
 assert.deepEqual(retrieve(g,'????'),[]);
 assert.throws(()=>retrieve(g,'',0));
 assert.throws(()=>retrieve(g,'x',51));
});
test('reverse impact is bounded, cycle safe and reports unknown paths',()=>{
 const g=graph();g.edges.push({from:'src/auth.ts',to:'src/app.ts'});
 const r=impact(g,['src/auth.ts','missing.ts']);
 assert.equal(r.affected.length,4);assert.deepEqual(r.unknown,['missing.ts']);
 assert.equal(impact(g,['src/auth.ts'],{depth:1}).truncated,true);
 assert.equal(impact(g,['src/auth.ts'],{limit:1}).truncated,true);
 assert.throws(()=>impact(g,[],{}));
});
test('candidate tests are labeled and never claim complete coverage',()=>{
 const r=testsFor(graph(),['src/auth.ts']);
 assert.deepEqual(r.candidates,[{path:'tests/auth.test.ts',reason:'dependency-path'}]);assert.equal(r.partial,true);
 assert.equal(isTest('src/test_auth.py'),true);assert.equal(isTest('src/auth.ts'),false);
});
test('cache uses immutable Git blobs, reuses same OID and invalidates changed content',async()=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-cache-')),db=new DatabaseSync(':memory:');
 const git=(...args)=>execFileSync('git',args,{cwd,stdio:'ignore'});
 try{
  db.exec('CREATE TABLE atlas_cache_v1 (repo TEXT NOT NULL,path TEXT NOT NULL,oid TEXT NOT NULL,fingerprint TEXT NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(repo,path))');
  git('init','-q');git('config','user.name','Atlas Test');git('config','user.email','atlas@example.invalid');
  fs.writeFileSync(path.join(cwd,'auth.ts'),'function first() {}');git('add','.');git('commit','-qm','first');
  let calls=0;const adapter={async parse(file,source){calls++;assert.ok(source.startsWith('function'));return {symbols:[],imports:[],partial:false};}};
  const opts={db,version:'grammar-v1'};
  const first=await collect(cwd,atlas.scan(cwd).files,adapter,opts);assert.equal(first.parsed,1);
  fs.writeFileSync(path.join(cwd,'auth.ts'),'dirty');
  const warm=await collect(cwd,atlas.scan(cwd).files,adapter,opts);assert.equal(warm.reused,1);assert.equal(calls,1);
  fs.writeFileSync(path.join(cwd,'auth.ts'),'function next() {}');git('add','.');git('commit','-qm','next');
  const changed=await collect(cwd,atlas.scan(cwd).files,adapter,opts);assert.equal(changed.parsed,1);assert.equal(calls,2);
  const grammarChanged=await collect(cwd,atlas.scan(cwd).files,adapter,{db,version:'grammar-v2'});assert.equal(grammarChanged.parsed,1);
 }finally{db.close();fs.rmSync(cwd,{recursive:true,force:true});}
});
test('native WASM grammar integration for all four language families',{skip:!process.env.ASTRA_ATLAS_GRAMMARS},async()=>{
 const a=await createAdapter(process.env.ASTRA_ATLAS_GRAMMARS);
 for(const [file,language,source,expected] of [
  ['a.js','javascript','function example() {}','example'],
  ['a.ts','typescript','function example(): void {}','example'],
  ['a.tsx','typescript','function example(){ return <div/>; }','example'],
  ['a.py','python','def example():\n    pass\n','example'],
  ['a.cs','csharp','class Example {}','Example']
 ]){const result=await a.parse({path:file,language},source);assert.ok(result.symbols.some(s=>s.name===expected),file);assert.equal(result.partial,false);}
});
