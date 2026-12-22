import React from 'react';
import {htmlToDOM} from 'html-react-parser';
import render from 'dom-serializer';
const h=React.createElement;
export function PageHeader({title,description,className=''}) {
 return h('header',{className:['ds-page-header',className].filter(Boolean).join(' ')},
  h('h1',null,title),description&&h('p',null,description));
}
export const isSectionPage=path=>/^\/[a-z0-9-]+\/$/.test(path);

// The approved preview still includes legacy section header classes. Keep their
// hooks for the calendar and console catalog, but give them the shared DS style.
const hasClass=(node,name)=>(node.attribs?.class??'').split(/\s+/).includes(name);
const find=(node,predicate)=>predicate(node)?node:(node.children??[]).map(child=>find(child,predicate)).find(Boolean);
const addClass=(node,name)=>{if(!hasClass(node,name))node.attribs.class=[node.attribs.class,name].filter(Boolean).join(' ')};
const remove=node=>{const parent=node.parent;parent.children=parent.children.filter(child=>child!==node)};
const append=(parent,node)=>{node.parent=parent;parent.children.push(node)};

// Reserve a heading row before both columns; CSS confines its visual width
// to the primary column. Only the platform catalog
// needs a view selector; editorial directories use the fixed list presentation.
function alignSectionHeader(markup,path){
 const main=htmlToDOM(markup,{lowerCaseAttributeNames:false})[0];
 const header=find(main,n=>hasClass(n,'ds-page-header'));
 if(!header)return markup;
 const surface=header.parent;
 const views=find(surface,n=>hasClass(n,'gs-view-switch'));
 if(views){
  remove(views);
  if(path==='/consoles/'){const toolbar=find(main,n=>hasClass(n,'console-toolbar'));append(toolbar??header,views);if(!toolbar)addClass(header,'ds-page-header--with-view')}
 }
 if(path!=='/consoles/'&&Object.hasOwn(main.attribs,'data-directory-display'))main.attribs['data-directory-display']='list';
 // Counts and redundant directory descriptions are not useful in a heading. Descriptions of distinct
 // sections (such as the editorial team) remain available.
 if(hasClass(header,'gs-directory-head')||hasClass(header,'console-library-head')||
   (hasClass(header,'ds-directory-head')&&['/noticias/','/reviews/','/analises/','/guias/','/hardware/','/retro-lab/','/lancamentos/'].includes(path))){
  header.children.filter(node=>node.name==='p').forEach(remove);
 }
 const layout=find(main,n=>(hasClass(n,'gs-directory-layout')||hasClass(n,'gs-article-layout'))&&find(n,c=>c===header));
 if(layout){
  addClass(surface,'ds-page-content');
  remove(header);
  const parent=layout.parent,index=parent.children.indexOf(layout);
  header.parent=parent;
  parent.children.splice(index,0,header);
  addClass(layout,'ds-page-columns');
 }
 return render(main,{encodeEntities:'utf8'});
}
export function normalizePageHeader(html,path){
 if(!isSectionPage(path))return html;
 return html.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,main=>{
  main=main.replace(/<main\b([^>]*)>/,(_,attrs)=>'<main'+attrs+' data-ds-page-kind="section">');
  main=main.replace(/<(header|div)\b([^>]*\bclass="([^"]*)"[^>]*)>/g,(tag,name,attrs,classes)=>{
   if(classes.split(/\s+/).some(c=>['gs-directory-head','ds-directory-head','console-library-head','gs-page-intro'].includes(c))&&!classes.includes('ds-page-header')){
    return '<'+name+attrs.replace(/class="([^"]*)"/,'class="$1 ds-page-header"')+'>';
   }
   return tag;
  });
  return alignSectionHeader(main,path);
 });
}

