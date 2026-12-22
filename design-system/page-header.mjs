import React from 'react';
const h=React.createElement;
export function PageHeader({title,description,className=''}) {
 return h('header',{className:['ds-page-header',className].filter(Boolean).join(' ')},
  h('h1',null,title),description&&h('p',null,description));
}
export const isSectionPage=path=>/^\/[a-z0-9-]+\/$/.test(path);

// The approved preview still includes legacy section header classes. Keep their
// hooks for the calendar and console catalog, but give them the shared DS style.
export function normalizePageHeader(html,path){
 if(!isSectionPage(path))return html;
 return html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,main=>{
  main=main.replace(/<main\b([^>]*)>/,(_,attrs)=>'<main'+attrs+' data-ds-page-kind="section">');
  return main.replace(/<(header|div)\b([^>]*\bclass="([^"]*)"[^>]*)>/g,(tag,name,attrs,classes)=>{
   if(classes.split(/\s+/).some(c=>['gs-directory-head','ds-directory-head','console-library-head','gs-page-intro'].includes(c))&&!classes.includes('ds-page-header')){
    return '<'+name+attrs.replace(/class="([^"]*)"/,'class="$1 ds-page-header"')+'>';
   }
   return tag;
  });
 });
}
