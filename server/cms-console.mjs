import React from 'react';
import { consoleCatalog } from './console-presentation.mjs';
import { filterPreviewConsoles } from '../catalog/console-query.mjs';
import { Action } from '../design-system/action.mjs';
import { isCatalogImage } from '../cms/console-seed.mjs';
const h=React.createElement;
const safeUpload=p=>typeof p==='string'&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(p);
export async function cmsConsoleItems(newsroom) {
  const rows=await newsroom.publicRecords('console');
  return Promise.all(rows.map(async r=>{
    const p=r.payload;
    const media=p.imageMedia?await newsroom.publicRecord('media',p.imageMedia):null;
    const img=media?.payload?.verified&&media.payload.proof&&media.payload.license?
      {path:media.payload.assetPath,credit:media.payload.credit,license:media.payload.license,source:media.payload.sourceUrl}:p.image;
    const path=img&&(isCatalogImage(img.path)||safeUpload(img.path))?img.path:null;
    return {...p,id:r.slug,name:p.title,image:undefined,assetPath:path,imageCredit:img,profile:true,photoHeight:img?.height??500};
  }));
}
export function cmsConsoleCatalog(items,filters) {
  return consoleCatalog('/assets/next-level/',filters,filterPreviewConsoles(items,filters));
}
export function cmsConsoleDetail(item,path,articles=[]) {
  const base='/consoles/'+item.id+'/',full=true;
  const section=(id,title,...body)=>h('section',{className:'gs-panel',key:id,'aria-labelledby':id},h('h2',{id},title),...body);
  const link=(url,label)=>typeof url==='string'&&/^https:\/\//.test(url)?h('a',{href:url,rel:'noopener noreferrer'},label):label;
  const pairs=rows=>h('dl',{className:'gs-console-specs'},...(rows??[]).filter(x=>Array.isArray(x)&&x.length===2).map(([k,v])=>
    h('div',{key:k},h('dt',null,k),h('dd',null,v))));
  const image=item.assetPath&&h('figure',{className:'gs-console-figure'},
    h('div',{className:'gs-console-photo'},h('img',{src:item.assetPath,alt:item.name,loading:'eager'})),
    h('figcaption',{className:'gs-console-credit'},link(item.imageCredit?.source,item.imageCredit?.credit??'Crédito'), ' · '+(item.imageCredit?.license??''),item.imageCredit?.licenseUrl&&h('a',{href:item.imageCredit.licenseUrl},' · Licença'),item.imageCredit?.licenseUrl&&' · Recorte e conversão para WebP'));
  return {title:full?item.name+' · Ficha técnica':item.name+' · Matérias',description:item.description,children:[
    h('div',{className:'gs-console-hub-hero'},h('div',null,
      h('a',{href:'/consoles/'},'Todos os consoles'),
      h('h1',{className:'nl-heading'},item.name),h('p',{className:'gs-lede'},item.description),
      !full&&h(Action,{href:base+'ficha/'},'Ficha técnica e história')),image),
    ...(full?[
      section('console-story','História',...(item.history??[]).map((p,i)=>h('p',{key:i},p))),
      section('console-specs','Ficha técnica',pairs(item.specs)),
      section('console-games','Jogos marcantes',h('ul',{className:'gs-console-games'},...(item.games??[]).map(g=>
        h('li',{key:g.name},h('h3',null,g.name),g.reason&&h('p',null,g.reason))))),
      ...(item.accessories?.length?[section('console-accessories','Acessórios',pairs(item.accessories))]:[]),
      ...(item.revisions?.length?[section('console-revisions','Modelos e revisões',pairs(item.revisions))]:[]),
      section('console-sales','Vendas e remessas',h('p',null,item.sales)),
      section('console-related','Matérias relacionadas',articles.length?h('ul',null,...articles.map(a=>h('li',{key:a.slug},h('a',{href:'/materias/'+a.slug+'/'},a.title)))):h('p',null,'Ainda não há matérias cadastradas para este console.')),
      section('console-sources','Fontes',h('ul',null,...(item.sources??[]).map(([label,url])=>h('li',{key:url},link(url,label)))))
    ]:[
      section('console-related','Matérias relacionadas',articles.length?h('ul',null,...articles.map(a=>
        h('li',{key:a.slug},h('a',{href:'/materias/'+a.slug+'/'},a.title)))):h('p',null,'Ainda não há matérias cadastradas para este console.'))
    ])
  ]};
}
export function cmsConsoleMain(children) {
  return h('main',{id:'conteudo'},h('div',{className:'nl-wrap gs-internal'},...children));
}
