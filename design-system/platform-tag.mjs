import React from 'react';
const h=React.createElement;
export function PlatformTag({tag,href}){
 if(!tag)return null;
 const slug=String(tag.slug??'').toLowerCase();
 const family=/playstation|sony|\\bps[1-9]/.test(slug)?'playstation':/xbox|microsoft/.test(slug)?'xbox':/nintendo|switch/.test(slug)?'nintendo':/sega/.test(slug)?'sega':/\\bpc\\b|windows/.test(slug)?'pc':'default';
 return h(href?'a':'span',{className:`gs-platform-tag gs-platform-tag--${family}`,...(href?{href}:{})},tag.title);
}
export function ArticleTaxonomy({article}){
 const tags=[...(article.platformTags??[]),...(article.editorialTags??[])];
 if(!tags.length)return null;
 return h('div',{className:'gs-platform-tags','aria-label':'Plataformas e marcadores'},...tags.map((tag,i)=>h(PlatformTag,{key:tag.slug+'-'+i,tag})));
}
