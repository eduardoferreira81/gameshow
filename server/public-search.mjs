import {PageHeader} from '../design-system/page-header.mjs';
import React from 'react';
import {Action} from '../design-system/action.mjs';
import {renderNewsroom} from './presentation.mjs';
import {localizedArticles} from './full-preview.mjs';
const h=React.createElement;
export async function searchResults(newsroom,query,locale){
 const q=(query.get('q')??'').trim().slice(0,120);
 if(!q)return [];
 const [articles,consoles]=await Promise.all([newsroom.publicList(),newsroom.publicRecords('console')]);
 const localized=await localizedArticles(newsroom,articles,locale);
 const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const matches=s=>q&&fold(s).includes(fold(q));
 const results=[
  ...localized.filter(a=>matches(a.title+' '+a.summary)).map(a=>({title:a.title,href:'/materias/'+a.slug+'/'})),
  ...consoles.filter(r=>matches(r.payload.title+' '+r.payload.maker)).map(r=>({title:r.payload.title,href:'/consoles/'+r.slug+'/ficha/'}))
 ];
 return results.slice(0,12);
}
export async function publicSearch(newsroom,query,locale){
 const q=(query.get('q')??'').trim().slice(0,120);
 const results=await searchResults(newsroom,query,locale);
 const title=locale==='en'?'Search':locale==='es'?'Buscar':'Busca';
 const none=locale==='en'?'No results found.':locale==='es'?'No se encontraron resultados.':'Nenhum resultado encontrado.';
 const main=h('main',{id:'conteudo',className:'editorial-home'},h('section',{className:'home-shell gs-search-page'},h(PageHeader,{title}),
  h('form',{action:'/busca/',method:'get'},h('label',null,title+' ',h('input',{name:'q',defaultValue:q,maxLength:120})),
   h('input',{type:'hidden',name:'lang',value:locale}),h(Action,{type:'submit',size:'sm'},title)),
  q&&(results.length?h('ul',null,...results.map(r=>h('li',{key:r.href},h('a',{href:r.href},r.title)))):h('p',null,none))));
 return renderNewsroom('/busca/',main,title);
}
