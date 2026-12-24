import React from 'react';
const h=React.createElement;
export function PlatformTag({tag,href}){
 if(!tag)return null;
 const style=tag.style??{};
 return h(href?'a':'span',{className:'gs-platform-tag',style:{
  '--gs-tag-base':style['--gs-tag-base']??'#46536d',
  '--gs-tag-accent':style['--gs-tag-accent']??'#ffffff',
  '--gs-tag-ink':style['--gs-tag-ink']??'#ffffff',
 },...(href?{href}:{})},tag.title);
}
export function ArticleTaxonomy({article}){
 const tags=[...(article.platformTags??[]),...(article.editorialTags??[])];
 if(!tags.length)return null;
 return h('div',{className:'gs-platform-tags','aria-label':'Plataformas e marcadores'},...tags.map((tag,i)=>h(PlatformTag,{key:tag.slug+'-'+i,tag})));
}
