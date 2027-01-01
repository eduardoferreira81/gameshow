import {PageHeader} from '../design-system/page-header.mjs';
import React from 'react';
import {Action} from '../design-system/action.mjs';
import {renderNewsroom} from './presentation.mjs';
import {localizedArticles} from './full-preview.mjs';
import {directoryArticles} from '../cms/newsroom-routes.mjs';
import {DirectoryRow,labels} from './newsroom-public.mjs';
import {isSpecialFeature} from './premium-editorial.mjs';
import {isCatalogImage} from '../cms/console-seed.mjs';
const h=React.createElement;
const fold=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const queryText=query=>(query.get('q')??'').trim().slice(0,120);
export async function searchResults(newsroom,query,locale){
 const q=queryText(query);if(!q)return [];
 const [articles,consoles]=await Promise.all([newsroom.publicList(),newsroom.publicRecords('console')]);
 const localized=await localizedArticles(newsroom,articles,locale);
 const matches=s=>fold(s).includes(fold(q));
 return [...localized.filter(a=>matches(a.title+' '+a.summary)).map(a=>({title:a.title,href:'/materias/'+a.slug+'/'})),
 ...consoles.filter(r=>matches(r.payload.title+' '+r.payload.maker)).map(r=>({title:r.payload.title,href:'/plataformas/'+r.slug+'/ficha/'}))].slice(0,12);
}
export async function publicSearch(newsroom,query,locale){
 const q=queryText(query),type=query.get('type')??'',platform=query.get('platform')??'';
 const [articles,consoles]=await Promise.all([newsroom.publicList(),newsroom.publicRecords('console')]);
 const rows=await directoryArticles(newsroom,await localizedArticles(newsroom,articles,locale));
 const options=[...new Map(rows.flatMap(a=>(a.platformTags??[]).map(p=>[p.slug,p.title]))).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
 const lang=locale==='en'?['Search','All types','All platforms','No results found.','Content type','Platform','Console','Results']:locale==='es'?['Buscar','Todos los tipos','Todas las plataformas','No se encontraron resultados.','Tipo de contenido','Plataforma','Consola','Resultados']:['Busca','Todos os tipos','Todas as plataformas','Nenhum resultado encontrado.','Tipo de conteúdo','Plataforma','Console','Resultados'];
 const types=locale==='en'?{news:'News',review:'Reviews',analysis:'Analysis',guide:'Guides',hardware:'Hardware',retro:'Retro Lab',release:'Releases',special:'Specials'}:locale==='es'?{news:'Noticias',review:'Reseñas',analysis:'Análisis',guide:'Guías',hardware:'Hardware',retro:'Retro Lab',release:'Lanzamientos',special:'Especiales'}:labels;
 const matches=s=>!q||fold(s).includes(fold(q));
 const active=Boolean(q||type||platform);
 const filtered=rows.filter(a=>(!type||type==='special'&&isSpecialFeature(a)||a.content_type===type)&&(!platform||a.platformTags?.some(p=>p.slug===platform))&&matches(a.title+' '+a.summary));
 const consoleRows=(!type||type==='console')&&!platform?consoles.filter(r=>matches(r.payload.title+' '+r.payload.maker)):[];
 const select=(name,label,value,choices)=>h('label',null,label,h('select',{name,defaultValue:value},...choices.map(([v,t])=>h('option',{key:v,value:v},t))));
 const main=h('main',{id:'conteudo',className:'editorial-home'},h('section',{className:'home-shell gs-search-page'},h(PageHeader,{title:lang[0]}),
  h('form',{className:'gs-search-filters',action:'/busca/',method:'get'},h('label',null,lang[0],h('input',{type:'search',name:'q',defaultValue:q,maxLength:120})),
   select('type',lang[4],type,[['',lang[1]],...Object.entries(types),['console',lang[6]]]),select('platform',lang[5],platform,[['',lang[2]],...options]),
   h('input',{type:'hidden',name:'lang',value:locale}),h(Action,{type:'submit',size:'sm'},lang[0])),
  active&&h('div',{className:'gs-directory-views'},h('p',{role:'status'},lang[7]+': '+(filtered.length+consoleRows.length)),
   filtered.length+consoleRows.length?h('div',{className:'gs-directory-rows'},...filtered.map(a=>h(DirectoryRow,{key:a.slug,article:a,locale})),...consoleRows.map(r=>h('article',{key:r.slug,className:'gs-directory-row'},
     h('a',{className:'gs-directory-art',href:'/plataformas/'+r.slug+'/ficha/','aria-label':r.payload.title},isCatalogImage(r.payload.image?.path)&&h('img',{src:r.payload.image.path,alt:'',loading:'lazy',className:'gs-search-console-photo'})),
     h('div',{className:'gs-directory-copy'},h('small',null,lang[6]),h('h2',null,h('a',{href:'/plataformas/'+r.slug+'/ficha/'},r.payload.title)),h('p',null,r.payload.maker??r.payload.manufacturer??''))))):h('p',null,lang[3]))));
 return renderNewsroom('/busca/',main,lang[0]);
}
