'use strict';
const path=require('node:path').posix;
const {impact}=require('./impact');
function isTest(file){return /(?:^|\/)(?:tests?|__tests__|specs?)(?:\/|$)|(?:^|\/)test_[^/]+\.py$|\.(?:test|spec)\.[^.]+$|Tests?\.cs$/i.test(file);}
function stem(file){return path.basename(file).replace(/\.[^.]+$/,'').replace(/(?:\.(?:test|spec)|Tests?$)$/i,'').replace(/^test_/i,'').toLowerCase();}
function testsFor(graph,changed){
 const result=impact(graph,changed), affected=new Set(result.affected.map(x=>x.path));
 const names=new Set([...affected].filter(p=>!isTest(p)).map(stem));
 return {candidates:graph.files.filter(isTest).map(p=>({path:p,reason:affected.has(p)?'dependency-path':names.has(stem(p))?'filename-heuristic':null})).filter(x=>x.reason).sort((a,b)=>Number(b.reason==='dependency-path')-Number(a.reason==='dependency-path')||(a.path<b.path?-1:1)).slice(0,100),partial:true,unknown:result.unknown,truncated:result.truncated,warning:'Candidate tests only; not proof of coverage or a safe replacement for full regression.'};
}
module.exports={isTest,testsFor};
