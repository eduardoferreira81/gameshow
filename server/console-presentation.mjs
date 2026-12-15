import React from 'react';
import { consoles, consoleById, relatedByConsole, consoleEditorial } from '../catalog/consoles.mjs';
const h=React.createElement;
const hub=console=>'/consoles/'+console.id+'/';
const fact=console=>hub(console)+'ficha/';
const photo=(item,assetPath, eager=false)=>h('div',{className:'gs-console-photo'},
  h('img',{src:assetPath+'media/'+item.image,alt:'',width:900,height:item.photoHeight,
    loading:eager?'eager':'lazy',decoding:'async'}));
const textLink=(href,label,cls='gs-editorial-link')=>h('a',{href,className:cls},label);
const credits=item=>h('p',{className:'gs-console-credit'},'Foto: ',
  textLink(item.source,'Evan-Amos / Vanamo Online Game Museum'),'. ',
  item.license==='CC BY-SA 3.0'
    ? textLink('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0')
    : item.license,
  '. Redimensionada e convertida para WebP.');
function tiles(items,assets){
  return h('ul',{className:'gs-console-grid'},items.map(item=>
    h('li',{key:item.id,className:'gs-console-tile'},
      h('a',{href:hub(item),className:'gs-console-card'},
        photo(item,assets),h('span',{className:'gs-console-name'},item.name),
        h('span',{className:'gs-console-maker'},item.maker)),
      h('div',{className:'gs-console-actions'},item.profile && textLink(fact(item),'Ficha técnica e história','gs-more')))));
}

export function consoleHome(assets){
  return h('section',{className:'gs-console-home','aria-labelledby':'consoles-home-title'},
    h('div',{className:'gs-section-header'},h('h2',{id:'consoles-home-title',className:'nl-section-title'},'Explore por console'),
      textLink('/consoles/','Ver todos','gs-more')),
    tiles(consoles.slice(0,3),assets));
}

const heading=(title,summary,back)=>{
  return h('div',{className:'gs-page-intro'},
    back && textLink(back,'← '+(back==='/consoles/'?'Todos os consoles':'Matérias deste console')),
    h('h1',{className:'nl-heading'},title),h('p',{className:'gs-lede'},summary));
};
const section=(key,label,...body)=>h('section',{'aria-labelledby':key,className:'gs-panel'},
  h('h2',{id:key,className:'nl-section-title'},label),...body);

export function consoleArticle(path){
  const match=/^\/materias\/([a-z0-9-]+)\/$/.exec(path);
  const article=match && consoleEditorial.find(entry=>entry.id===match[1]);
  if(!article)return null;
  const item=consoleById.get(article.platformId);
  return {title:article.title,children:[
    h('article',{className:'entry gs-article'},
      heading(article.title,article.summary,hub(item)),
      h('div',{className:'entry-content'},...article.paragraphs.map(line=>h('p',{key:line},line))),
      section('materia-fonte','Fonte',h('ul',null,item.profile.sources.map(([label,url])=>
        h('li',{key:url},textLink(url,label))))),
      textLink(fact(item),'Ficha técnica e história: '+item.name),
    ),
  ]};
}
export function consolePage(path,assets,items,liveRows=null,pagination=null){
  if(path==='/consoles/'){
    return {title:'Consoles',children:[
      heading('Consoles','Escolha um console para encontrar matérias e explorar sua história.'),
      tiles(consoles,assets),
      h('p',{className:'gs-console-credit'},textLink('/consoles/creditos/','Créditos e licenças das fotos desta coleção')),
    ]};
  }
  if(path==='/consoles/creditos/'){
    return {title:'Créditos das fotos de consoles',children:[
      heading('Créditos das fotos de consoles','Todas as fotografias deste catálogo preservam o enquadramento do original.','/consoles/'),
      h('ul',{className:'gs-panel'},consoles.map(item=>h('li',{key:item.id},
        h('strong',null,item.name),credits(item)))),
    ]};
  }
  const slug=/^\/consoles\/([a-z0-9-]+)\/(ficha\/)?$/.exec(path);
  const item=slug&&consoleById.get(slug[1]);
  if(!item)return null;
  const title=item.name;
  if(slug[2]){
    const profile=item.profile;
    if(!profile)return null;
    return {title:title+' · Ficha técnica e história',children:[
      heading(title,'Ficha técnica, trajetória, jogos marcantes e números documentados.',hub(item)),
      h('figure',{className:'gs-console-figure'},photo(item,assets,true),h('figcaption',null,credits(item))),
      section('console-story','História',...profile.history.map(line=>h('p',{key:line},line))),
      section('console-specs','Ficha técnica',
        h('dl',{className:'gs-console-specs'},profile.specs.map(([key,value])=>
          h('div',{key},h('dt',null,key),h('dd',null,value))))),
      section('console-games','Jogos marcantes',h('ul',null,profile.games.map(game=>h('li',{key:game},game))),
        h('p',{className:'gs-console-credit'},'Seleção editorial, não ranking de vendas.')),
      section('console-sales','Números de vendas e remessas',h('p',null,profile.sales)),
      section('console-sources','Fontes consultadas',h('ul',null,profile.sources.map(([label,url])=>h('li',{key:url},textLink(url,label))))),
    ]};
  }
  const related=new Set(relatedByConsole[item.id]??[]);
  const relevant=liveRows===null
    ? [...items,...consoleEditorial].filter(article=>!article.profile && related.has(article.id))
    : liveRows.map(row=>({id:row.slug, title:row.title,kind:'Notícias',href:'/noticias/'+encodeURIComponent(row.slug)+'/'}));
  const groups=Map.groupBy(relevant,article=>article.kind);
  return {title:title+' · Matérias',children:[
    heading(title,'Notícias, reviews, guias e projetos da comunidade relacionados a este console.','/consoles/'),
    h('figure',{className:'gs-console-figure'},photo(item,assets,true),h('figcaption',null,credits(item))),
    item.profile ? textLink(fact(item),'Ficha técnica e história','nl-button') : h('p',{className:'gs-console-credit'},'Ficha técnica ainda em pesquisa.'),
    ...[...groups].map(([kind,entries],i)=>section('console-rel-'+i,kind,h('ul',null,entries.map(article=>
      h('li',{key:article.id},textLink(article.href ?? '/materias/'+article.id+'/',article.title)))))),
    relevant.length===0 && section('console-related','Matérias relacionadas',h('p',null,'Ainda não há matérias cadastradas para este console.')),
    pagination && (pagination.page>1 || pagination.hasMore) &&
      h('nav',{className:'gs-actions','aria-label':'Paginação de matérias'},
        pagination.page>1 && textLink(pagination.page===2?path:path+'?pagina='+(pagination.page-1),'Anterior'),
        pagination.hasMore && pagination.page<10000 && textLink(path+'?pagina='+(pagination.page+1),'Próxima')),

  ]};
}
