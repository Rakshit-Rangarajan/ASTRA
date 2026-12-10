'use strict';
// Explicit local WASM grammar assets; never download grammars or execute source.
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const {TextDecoder}=require('node:util');
const kinds=new Set(['function_declaration','function_definition','method_definition','method_declaration','class_declaration','class_definition','interface_declaration','type_alias_declaration','struct_declaration','record_declaration','enum_declaration']);
function extract(root){
 const symbols=[],imports=[],stack=[root];let visited=0;
 while(stack.length){
  const n=stack.pop();if(++visited>200000)throw Error('AST node budget exceeded');
  if(kinds.has(n.type)){
   const name=n.childForFieldName('name');
   if(name&&/^[\p{L}_$][\p{L}\p{N}_$]{0,127}$/u.test(name.text))symbols.push({name:name.text,kind:n.type,line:n.startPosition.row+1,endLine:n.endPosition.row+1});
  }
  // Only local relative JS/TS module specifiers; no arbitrary literals.
  if(n.type==='import_statement'||n.type==='export_statement'){
   const s=n.childForFieldName('source');
   if(s&&s.type==='string'){
    const v=s.text.slice(1,-1);
    if(/^\.\.?\/[A-Za-z0-9_./-]{1,240}$/.test(v))imports.push(v);
   }
  }
  for(let i=n.namedChildCount-1;i>=0;i--){const child=n.namedChild(i);if(child)stack.push(child);}
  if(symbols.length+imports.length>10000)throw Error('AST metadata budget exceeded');
 }
 return {symbols,imports:[...new Set(imports)].sort(),partial:Boolean(root.hasError)};
}
function grammarName(file){
 if(file.language==='typescript')return file.path.toLowerCase().endsWith('.tsx')?'tsx':'typescript';
 if(['javascript','python','csharp'].includes(file.language))return file.language==='csharp'?'c_sharp':file.language;
 throw Error('Unsupported language');
}
async function createAdapter(grammarDir){
 if(!grammarDir||!path.isAbsolute(grammarDir))throw Error('Set ASTRA_ATLAS_GRAMMARS to an absolute directory of approved WASM grammars');
 const {Parser,Language}=require('web-tree-sitter');
 await Parser.init();
 const cache=new Map();
 return {async parse(file,source){
  const name=grammarName(file);
  if(!cache.has(name))cache.set(name,await Language.load(path.join(grammarDir,'tree-sitter-'+name+'.wasm')));
  const parser=new Parser();let tree;
  try{parser.setLanguage(cache.get(name));tree=parser.parse(source);if(!tree)throw Error('Parser returned no tree');return extract(tree.rootNode);}
  finally{if(tree)tree.delete();parser.delete();}
 }};
}
function readBlob(root,file){
 if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(file.oid)||!Number.isInteger(file.bytes)||file.bytes<0||file.bytes>1048576)throw Error('Invalid blob metadata');
 const bytes=execFileSync('git',['--no-replace-objects','cat-file','blob',file.oid],{cwd:root,timeout:5000,maxBuffer:1048576,stdio:['ignore','pipe','pipe']});
 if(bytes.length!==file.bytes)throw Error('Blob size mismatch');
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
module.exports={extract,grammarName,createAdapter,readBlob};
