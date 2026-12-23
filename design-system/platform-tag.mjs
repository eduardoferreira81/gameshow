import React from 'react';
const h=React.createElement;
export function PlatformTag({tag,href}){
 if(!tag)return null;
 return h(href?'a':'span',{className:'gs-platform-tag',style:tag.style,...(href?{href}:{})},tag.title);
}
export function ArticleTaxonomy({article}){
 const tags=[...(article.platformTags??[]),...(article.editorialTags??[])];
 if(!tags.length)return null;
 return h('div',{className:'gs-platform-tags','aria-label':'Plataformas e marcadores'},...tags.map((tag,i)=>h(PlatformTag,{key:tag.slug+'-'+i,tag})));
}
