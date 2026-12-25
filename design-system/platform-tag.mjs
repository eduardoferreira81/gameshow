import React from 'react';
const h=React.createElement;
export function PlatformTag({tag,href}){
 if(!tag)return null;
 const style=tag.style??{},base=style['--gs-tag-base']??'#46536d',accent=style['--gs-tag-accent']??'#bdccec',ink=style['--gs-tag-ink']??'#ffffff';
 return h(href?'a':'span',{className:'gs-platform-tag',style:{
  '--gs-tag-base':base,'--gs-tag-accent':accent,'--gs-tag-ink':ink,
  display:'inline-flex',alignItems:'center',justifyContent:'center',maxWidth:'100%',
  padding:'4px 9px',border:`1px solid ${base}`,borderRadius:'4px',
  background:`linear-gradient(115deg,${base},color-mix(in srgb,${base} 78%,#101522))`,
  color:ink,font:'650 12px/1.35 system-ui,sans-serif',textDecoration:'none',
  whiteSpace:'normal',boxSizing:'border-box',
 },...(href?{href}:{})},tag.title);
}
export function ArticleTaxonomy({article}){
 const tags=[...(article.platformTags??[]),...(article.editorialTags??[])];
 if(!tags.length)return null;
 return h('div',{className:'gs-platform-tags','aria-label':'Plataformas e marcadores'},...tags.map((tag,i)=>h(PlatformTag,{key:tag.slug+'-'+i,tag})));
}
