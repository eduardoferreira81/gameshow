import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {PlatformTag} from '../design-system/platform-tag.mjs';
import {ArticleGallery} from '../design-system/article-media.mjs';
import {consoleIdentity} from '../cms/console-media.mjs';
import {localizeConsole} from '../cms/console-technical-locales.mjs';
import consoleNavigation from '../catalog/console-navigation.cjs';
import React from 'react';
import { consoleCatalog } from './console-presentation.mjs';
import { filterPreviewConsoles } from '../catalog/console-query.mjs';
import { Action } from '../design-system/action.mjs';
import { isCatalogImage } from '../cms/console-seed.mjs';
import timeline from '../catalog/console-timeline.cjs';
import { consoleFacts, consoleVariants } from './console-facts.mjs';
const h=React.createElement;
const safeUpload=p=>typeof p==='string'&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(p);
async function optionalMedia(newsroom,id){
  if(!id)return null;
  try{return await newsroom.publicRecord('media',id);}
  catch(error){console.error('console media lookup failed',error.code??error.name);return null;}
}

export async function cmsConsoleItems(newsroom,locale='pt-BR',records=null) {
  const rows=records??await newsroom.publicRecords('console');
  return Promise.all(rows.map(async r=>{
    const p=r.payload;
    const media=await optionalMedia(newsroom,p.imageMedia);
    const raw=media?.payload?.verified&&media.payload.proof&&media.payload.license?
      {path:media.payload.assetPath,credit:media.payload.credit,license:media.payload.license,source:media.payload.sourceUrl}:p.image;
    const img=raw;
    const path=img&&(isCatalogImage(img.path)||safeUpload(img.path))?img.path:null;
    const logo=await optionalMedia(newsroom,p.logoMedia);
    const identity=consoleIdentity(r.slug,p,logo?.payload);
    const variants=await Promise.all((Array.isArray(p.variants)?p.variants:[]).map(async v=>{
      const media=await optionalMedia(newsroom,v.imageMedia);
      const m=media?.payload;
      return {...v,assetPath:m?.verified&&m.proof&&m.license&&(safeUpload(m.assetPath)||isCatalogImage(m.assetPath))?m.assetPath:null,
        imageCredit:m?.credit,sourceUrl:m?.sourceUrl,license:m?.license};
    }));
    const gallery=await Promise.all((p.galleryMedia??[]).map(id=>optionalMedia(newsroom,id)));
    const galleryImages=gallery.map(r=>r?.payload).filter(m=>m?.verified&&m.proof&&m.license&&
      ['console-photo','console-edition'].includes(m.assetType)&&m.consoleSlug===r.slug);
    return localizeConsole({...p,identity,variants,galleryImages,id:r.slug,name:p.title,image:undefined,assetPath:path,imageCredit:img,profile:true,photoHeight:img?.height??500},locale);
  }));
}
export function cmsConsoleCatalog(items,filters) {
  return consoleCatalog('/assets/next-level/',filters,filterPreviewConsoles(items,filters));
}
export function cmsConsoleDetail(item,path,articles=[],items=[],query=new URLSearchParams(),settings) {
  const base='/consoles/'+item.id+'/',full=true;
  const section=(id,title,...body)=>h('section',{className:'gs-panel',key:id,'aria-labelledby':id},h('h2',{id},title),...body);
  const link=(url,label)=>typeof url==='string'&&/^https:\/\//.test(url)?h('a',{href:url,rel:'noopener noreferrer'},label):label;
  const pairs=rows=>h('dl',{className:'gs-console-specs'},...(rows??[]).filter(x=>Array.isArray(x)&&x.length===2).map(([k,v])=>
    h('div',{key:k},h('dt',null,k),h('dd',null,v))));
  const config=consoleNavigation.navigation(settings);
  const view=['brand','generation'].includes(query.get('view'))?query.get('view'):config.defaultView;
  const nav=timeline.neighbors(items,item,view,config),markKey=Object.hasOwn(item,'logoKey')?item.logoKey:item.id;
  const mark=Object.hasOwn(timeline.marks,markKey)?timeline.marks[markKey]:null;
  const step=(entry,previous)=>entry&&h('a',{
    href:'/consoles/'+entry.id+'/ficha/?view='+view+'&type='+nav.type,
    'aria-label':(previous?'Anterior: ':'Próximo: ')+entry.name+' · '+entry.generation+'ª geração'
  },previous?'← ':'',entry.name,previous?'':' →');
  const navigation=h('nav',{className:'console-timeline-nav','aria-label':'Navegação de plataformas'},
    h('a',{href:'/consoles/?tipo='+(nav.type==='mesa'?'home':'handheld')},'Plataformas'),
    h('span',null,(item.generation?item.generation+'ª geração · ':'')+(item.kind==='hybrid'?'Híbrido':config.families[nav.type])),
    ...['generation','brand'].map(v=>h('a',{key:v,href:base+'ficha/?view='+v,'aria-current':view===v?'true':undefined},
      v==='generation'?'Por geração':'Por fabricante')),
    step(nav.previous,true),step(nav.next,false));
  const releases=Array.isArray(item.releaseDates)?item.releaseDates:[];
  const image=item.assetPath&&h('figure',{className:'gs-console-figure'},
    h('div',{className:'gs-console-photo'},h('img',{src:item.assetPath,alt:item.name,loading:'eager'})),
    h('figcaption',{className:'gs-console-credit'},link(item.imageCredit?.source,item.imageCredit?.credit??'Crédito'), ' · '+(item.imageCredit?.license??''),item.imageCredit?.licenseUrl&&h('a',{href:item.imageCredit.licenseUrl},' · Licença'),item.imageCredit?.licenseUrl&&' · Imagem adaptada para WebP'));
  return {title:full?item.name+' · Ficha técnica':item.name+' · Matérias',description:item.description,children:[
    navigation,
    item.translationPartial&&h('p',{role:'note'},query.get('lang')==='es'?'Algunos detalles sin traducción están disponibles en portugués. ':'Some details without translations are available in Portuguese. ',
      h('a',{href:base+'ficha/?lang=pt-BR'},query.get('lang')==='es'?'Leer el original':'Read the original')),
    h('div',{className:'console-profile-layout'},h('div',{className:'console-profile-main'},
      h('a',{href:'/consoles/'},'Todos os consoles'),
      (item.identity?.src||mark)&&h('div',{className:'console-timeline-mark'},
        h('img',{src:item.identity?.src||'/assets/next-level/media/marks/'+mark.file,alt:item.identity?.name||mark.label}),
        item.identity?.source||mark?.source?link(item.identity?.source||mark.source,'Fonte da marca'):null),
      h('h1',{className:'nl-heading'},item.name),
      h(PlatformTag,{tag:{title:item.name,style:platformTags.style(item.id,item)}}),
      h('ul',{className:'gs-tags console-generation-tag','aria-label':'Identificação da plataforma'},
        item.generation&&h('li',null,item.generation+'ª geração'),
        h('li',null,item.kind==='hybrid'?'Híbrido':config.families[nav.type])),
      item.description&&h('p',{className:'gs-lede'},item.description),
      item.galleryImages?.length?h(ArticleGallery,{images:[
        ...(item.assetPath?[{assetPath:item.assetPath,alt:item.name,credit:item.imageCredit?.credit,sourceUrl:item.imageCredit?.source,licenseUrl:item.imageCredit?.licenseUrl}]:[]),
        ...item.galleryImages.filter(m=>m.assetPath!==item.assetPath)]}):image),consoleFacts(item)),
    consoleVariants(item),
    ...(full?[
      section('console-story','História',...(item.history??[]).map((p,i)=>h('p',{key:i},p))),
      section('console-games','Jogos marcantes',h('ul',{className:'gs-console-games'},...(item.games??[]).map(g=>
        h('li',{key:g.name},h('h3',null,g.name),g.reason&&h('p',null,g.reason))))),
      ...(item.accessories?.length?[section('console-accessories','Acessórios',pairs(item.accessories))]:[]),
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

// Keep the published profile accessible if an optional rich section fails.
export function basicConsoleDetail(item) {
  const paragraphs=Array.isArray(item.history)?item.history.filter(p=>typeof p==='string'):[];
  return {title:item.name+' · Ficha técnica',description:item.description,children:[
    h('div',{className:'console-profile-main'},
      h('a',{href:'/consoles/'},'Todos os consoles'),h('h1',null,item.name),
      item.description&&h('p',null,item.description),
      item.assetPath&&h('img',{src:item.assetPath,alt:item.name}),
      ...paragraphs.map((p,i)=>h('p',{key:i},p)),consoleFacts(item))
  ]};
}
