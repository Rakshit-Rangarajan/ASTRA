'use strict';
// Bounded heuristic classification. Findings contain category codes only, never matched text.
const MAX=12000;
const rules=[
 ['private-key',/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i],
 ['provider-token',/(?:gh[pousr]_|github_pat_|sk-[A-Za-z0-9]|AKIA|ASIA|xox[baprs]-)[A-Za-z0-9_-]{12,}/i],
 ['credential-assignment',/["']?(?:password|passwd|pwd|api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret|secret)["']?\s*[:=]\s*["']?[^\s"',;}{]{8,}/i],
 ['authorization',/\b(?:Bearer|Basic)\s+[A-Za-z0-9+/_=.-]{12,}/i],
 ['url-credentials',/\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@/i],
 ['signed-url',/[?&](?:sig|signature|x-amz-signature|access_token)=[^&\s]{8,}/i],
 ['jwt',/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
 ['email-address',/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}\b/i],
 ['restricted-marker',/\b(?:strictly confidential|client confidential|internal use only|do not distribute|restricted data)\b/i]
];
function classify(value){
 if(typeof value!=='string'||value.length>MAX)return {action:'deny',categories:['invalid-or-oversize']};
 const categories=new Set();
 for(const text of new Set([value,value.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g,'')])){
  if(text.length>MAX)return {action:'deny',categories:['invalid-or-oversize']};
  for(const [name,re] of rules)if(re.test(text))categories.add(name);
 }
 return {action:categories.size?'deny':'allow',categories:[...categories].sort()};
}
function classifyPath(value){
 const result=classify(value);if(result.action==='deny')return result;
 for(const candidate of new Set([value,value.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff]/g,'')])){
  if(!candidate||candidate.length>200||/[\x00-\x1f\x7f\\:]/.test(candidate)||candidate.split('/').some(p=>!p||p==='.'||p==='..'))return {action:'deny',categories:['unsafe-path']};
  if(candidate.split('/').some(p=>/^(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|id_(?:rsa|ed25519|ecdsa|dsa)(?:\.pub)?|(?:secrets?|credentials?)(?:\.[a-z0-9_-]+)?)$/i.test(p)||/\.(?:pem|key|p12|pfx|jks|kdbx)$/i.test(p)))return {action:'deny',categories:['sensitive-path']};
 }
 return result;
}
const fields=['issue','rootCause','change','evidence','lesson'];
function lessonAllowed(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!fields.includes(k)&&k!=='paths'))return false;
 if(!fields.some(k=>Object.hasOwn(body,k)))return false;
 for(const k of fields)if(Object.hasOwn(body,k)&&(typeof body[k]!=='string'||body[k].length>800||classify(body[k]).action!=='allow'))return false;
 return !Object.hasOwn(body,'paths')||(Array.isArray(body.paths)&&body.paths.length<=12&&body.paths.every(p=>classifyPath(p).action==='allow'));
}
function redactFields(record,fieldNames){
 // Explicit allowlist only. Whole-field redaction avoids retaining partial secrets.
 const output=Object.create(null);
 for(const name of fieldNames){if(!Object.hasOwn(record,name))continue;const value=record[name];output[name]=classify(value).action==='allow'?value:'[REDACTED]';}
 return output;
}
function parseJson(value){try{return JSON.parse(value);}catch{throw Error('Invalid JSON payload');}}
module.exports={classify,classifyPath,lessonAllowed,redactFields,parseJson};
