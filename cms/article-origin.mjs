import {createHash} from 'node:crypto';

const tracking=/^(?:utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|srsltid|yclid|ref_src|_ga)$/i;
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});

// Preserve semantic query parameters, case-sensitive paths and SPA routes; never fetch the URL.
export function sourceUrlKey(value){
 if(typeof value!=='string'||!value.trim()||value.length>4000)return null;
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port||
    /^(localhost|[\d.]+|\[.*\]|.*\.local|.*\.internal)$/i.test(url.hostname))return null;
  if(!/^#(?:!?\/|(?:news|article|post|detail)\/)/i.test(url.hash))url.hash='';
  for(const k of [...url.searchParams.keys()])if(tracking.test(k))url.searchParams.delete(k);
  url.searchParams.sort();
  if(url.pathname.length>1)url.pathname=url.pathname.replace(/\/+$/,'')||'/';
  const canonicalUrl=url.href;
  return {canonicalUrl,urlHash:createHash('sha256').update(canonicalUrl,'utf8').digest('hex')};
 }catch{return null;}
}

export function sourceMatchesDay(value,day){
 if(!datePattern.test(day??'')||typeof value!=='string')return false;
 if(datePattern.test(value))return value===day;
 // Only convert an actual timestamp with an explicit zone; do not infer missing time zones.
 if(!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value))return false;
 const instant=new Date(value);if(!Number.isFinite(instant.getTime()))return false;
 const parts=Object.fromEntries(dayFormat.formatToParts(instant).map(p=>[p.type,p.value]));
 return [parts.year,parts.month,parts.day].join('-')===day;
}
const eligible=s=>s&&['primary','secondary'].includes(s.kind)&&typeof s.evidence==='string'&&s.evidence.trim().length>0;

// The declared origin must be an actual, cited and date-consistent source.
// Legacy records have only a derived candidate unless a single dated primary source supports it.
export function articleOrigin({sources=[],editorialDate='',originUrl=''}={}){
 const list=Array.isArray(sources)?sources.filter(s=>eligible(s)&&sourceUrlKey(s.url)):[];
 const dated=list.filter(s=>sourceMatchesDay(s.publishedOn,editorialDate));
 const explicit=sourceUrlKey(originUrl);
 const source=explicit&&list.find(s=>sourceUrlKey(s.url).urlHash===explicit.urlHash&&(!editorialDate||sourceMatchesDay(s.publishedOn,editorialDate)));
 const toOrigin=(s,basis,date)=>({url:s.url,...sourceUrlKey(s.url),date,basis});
 if(originUrl&&source)return toOrigin(source,'declared',editorialDate);
 // An invalid old or omitted declaration is never trusted as a definitive origin.
 const primary=dated.filter(s=>s.kind==='primary'),unique=new Set(primary.map(s=>sourceUrlKey(s.url).urlHash));
 if(unique.size===1&&!originUrl)return toOrigin(primary[0],'inferred',editorialDate);
 const candidate=primary[0]??dated[0]??list.find(s=>s.kind==='primary')??list[0];
 return candidate?toOrigin(candidate,'candidate',sourceMatchesDay(candidate.publishedOn,editorialDate)?editorialDate:''):null;
}

export function articleSourceIndex({sources=[],editorialDate='',originUrl=''}={}){
 return {editorialDate,origin:articleOrigin({sources,editorialDate,originUrl}),
  sources:(Array.isArray(sources)?sources:[]).map(({url,name,kind,publishedOn})=>({url,name,kind,publishedOn,...(sourceUrlKey(url)??{})}))};
}
// Restrict automatic conflicts to the same verified dated lead for news/launch reports.
// A background citation, an ambiguous legacy candidate or a new date is a signal for editorial checking, not proof of duplication.
const newsTypes=new Set(['news','release']);
export function duplicateOrigin(proposed,existing){
 const matchable=o=>o&&['declared','inferred'].includes(o.basis)&&o.urlHash&&datePattern.test(o.date??'');
 if(!newsTypes.has(proposed.type)||!matchable(proposed.origin))return null;
 return existing.find(r=>r.slug!==proposed.slug&&newsTypes.has(r.type)&&matchable(r.origin)&&
  r.origin.urlHash===proposed.origin.urlHash&&r.origin.date===proposed.origin.date)??null;
}
