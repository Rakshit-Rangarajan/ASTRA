const vm=require('node:vm');
const reviewers=['goldfish-design','goldfish-codebase','goldfish-readiness'];
function isGoldfish(type){
 return typeof type==='string' && /(?:^|[:/])(?:goldfish(?:[-_][a-z0-9_-]+)?|egm[-_][a-z0-9_-]+)$/i.test(type.trim());
}
function shouldInject(type,matcher){
 if(typeof type!=='string'||!type.trim()||isGoldfish(type))return false;
 if(!matcher)return true;
 try{return vm.runInNewContext('re.test(s)',{re:new RegExp(matcher,'i'),s:type},{timeout:100});}
 catch{return false;}
}
function reviewPlan(route){
 if(route==='guardian')return {mode:'full',reviewers:[...reviewers],beforeImplementation:true,maxRounds:2};
 if(route==='architect')return {mode:'full',reviewers:[...reviewers],beforeImplementation:true,maxRounds:2};
 if(route==='debug')return {mode:'lite',reviewers:['goldfish-codebase'],beforeImplementation:false,maxRounds:1};
 return {mode:'none',reviewers:[],beforeImplementation:false,maxRounds:0};
}
module.exports={isGoldfish,shouldInject,reviewPlan,reviewers};
