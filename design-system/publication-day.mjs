import React from 'react';
const h=React.createElement;
export const publicationZone='America/Sao_Paulo';
const localeFor=locale=>['pt-BR','en','es'].includes(locale)?locale:'pt-BR';
export function publicationInstant(value){
 if(!value||(value instanceof Date&&!Number.isFinite(value.getTime())))return null;
 const raw=value instanceof Date?value.toISOString():String(value);
 const iso=/^\d{4}-\d\d-\d\d \d\d:/.test(raw)?raw.replace(' ','T')+'Z':raw;
 const d=new Date(iso);
 return Number.isFinite(d.getTime())?d:null;
}
export function publicationDay(value){
 const d=publicationInstant(value);if(!d)return null;
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:publicationZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);
 const part=type=>parts.find(p=>p.type===type).value;
 return part('year')+'-'+part('month')+'-'+part('day');
}
export function publicationGroups(articles){
 const editorialDay=a=>/^\d{4}-\d{2}-\d{2}$/.test(a.metadata?.editorialDate??'')?a.metadata.editorialDate:publicationDay(a.published_at);
 const sorted=[...articles].sort((a,b)=>(editorialDay(b)??'').localeCompare(editorialDay(a)??'')||
   (publicationInstant(b.published_at)?.getTime()??-Infinity)-(publicationInstant(a.published_at)?.getTime()??-Infinity));
 const groups=[];
 for(const article of sorted){
  const day=editorialDay(article),last=groups.at(-1);
  if(last&&last.day===day)last.articles.push(article);
  else groups.push({day,articles:[article]});
 }
 return groups;
}
export function PublicationDay({day,locale='pt-BR'}){
 if(!day)return null;
 const date=new Date(day+'T12:00:00Z'),lang=localeFor(locale);
 const month=new Intl.DateTimeFormat(lang,{month:'short',timeZone:'UTC'}).format(date).replace(/\./g,'').toUpperCase();
 return h('div',{className:'ds-publication-day'},h('time',{dateTime:day},day.slice(8)+' '+month+' '+day.slice(0,4)));
}
export function PublicationTime({value,locale='pt-BR'}){
 const d=publicationInstant(value);if(!d)return null;
 const lang=localeFor(locale);
 const full=new Intl.DateTimeFormat(lang,{timeZone:publicationZone,dateStyle:'long',timeStyle:'short'}).format(d);
 const hour=new Intl.DateTimeFormat(lang,{timeZone:publicationZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
 return h('time',{dateTime:d.toISOString(),title:full,'aria-label':full},hour);
}
export function PublicationGroups({articles,locale,renderArticle}){
 return publicationGroups(articles).map(({day,articles:items})=>h('div',{className:'ds-publication-group',key:day??'undated'},
  h(PublicationDay,{day,locale}),h('div',{className:'ds-publication-items'},...items.map(renderArticle))));
}
