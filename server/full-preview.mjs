import switchApi from '../wp-content/themes/gameshow/design-system/view-switch.js';
import React from 'react';
import {htmlToDOM} from 'html-react-parser';
import {Breadcrumb} from '../design-system/navigation-tools.mjs';
import {localizeArticle,localizedArticleMap} from '../cms/localized-content.mjs';
import {localizeRecord} from '../cms/record-locales.mjs';
import { readFile } from 'node:fs/promises';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { approvedHome, approvedDirectory, approvedCalendar, approvedConsoleDirectory } from './approved-home.mjs';
import { calendarRecords, directoryArticles, railCandidateArticles, sectionPage } from '../cms/newsroom-routes.mjs';
import { newsroomSection, EditorialRail } from './newsroom-public.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { safeMediaPath } from '../design-system/article-media.mjs';
import { onePerOtherSection } from './premium-editorial.mjs';

const unpack=promisify(gunzip);
let cached;
export function previewBundle() {
  cached??=readFile(new URL('../preview/full-preview.html.gz',import.meta.url))
    .then(bytes=>unpack(bytes)).then(b=>{
      const html=b.toString('utf8'),key='const {pages,styles,scripts,assets,searchIndex}=';
      const start=html.indexOf(key)+key.length,end=html.indexOf(';(function boot',start);
      if(start<key.length||end<0)throw Error('Prévia inválida.');
      return {html,...JSON.parse(html.slice(start,end))};
    });
  return cached;
}
export async function fullPreviewCss(route='/') {
  const b=await previewBundle(),p=b.pages[route]??b.pages['/'];
  const styles=p.sheets.map(s=>b.styles[s]??'').join('\n');
  const platformTags=await readFile(new URL('../wp-content/themes/gameshow/design-system/platform-tags.css',import.meta.url),'utf8');
  const sharedStyles=styles+'\n'+platformTags;
  if(route!=='/')return sharedStyles;
  return sharedStyles+String.raw`
/* Let the feature art fill the hero while preserving its native wide framing. */
/* Keep headline contrast in both color themes. */
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-hero {
 color:#fff!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-hero :is(h1,p,.ds-badge) {
 color:#fff!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-hero__art {
 inset:0!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-hero__art img {
 object-fit:cover!important;
 object-position:center!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-hero__art::after {
 background:linear-gradient(90deg,#0c102f 0%,#0c102f 36%,#0c102fc9 58%,transparent 82%)!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-news-cards .ds-card__media img {
 object-fit:cover!important;
 object-position:center!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-news-cards .ds-card__media {
 aspect-ratio:16 / 9!important;
 background:var(--ed-raised,#202841);
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-news-cards .ds-publication-items {
 grid-auto-rows:max-content!important;
 align-content:start!important;
}
:root:is([data-gs-theme="next-level"],[data-gs-concept]) .editorial-home .home-news-cards .ds-publication-items .ds-card__link {
 height:auto!important;
 align-self:start;
}`;
}
export async function previewAsset(kind,index) {
  const b=await previewBundle();
  if(kind==='media'){
    const data=b.assets[Number(index)],m=typeof data==='string'&&/^data:(image\/(?:webp|png|jpeg|svg\+xml|gif));base64,([A-Za-z0-9+/=]+)$/.exec(data);
    return m?{type:m[1],body:Buffer.from(m[2],'base64')}:null;
  }
  const key=Object.keys(b.scripts)[Number(index)];
  if(key?.endsWith('/next-level/select.js')){
    return {type:'text/javascript; charset=utf-8',body:await readFile(new URL('../wp-content/themes/gameshow/design-system/select.js',import.meta.url),'utf8')};
  }
  return key?{type:'text/javascript; charset=utf-8',body:b.scripts[key]}:null;
}
const controllerMark='<svg class="gs-controller-mark" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 7c-5 0-8 4-10 11L2.8 29c-.8 4 2.5 6.6 5.7 4.1l8-6.5h15l8 6.5c3.2 2.5 6.5-.1 5.7-4.1L43 18c-2-7-5-11-10-11l-5 2h-8z"/><path d="M12 13v9m-4.5-4.5h9M20 20h2m4 0h2"/><circle cx="34" cy="14" r="1.5"/><circle cx="39" cy="18.5" r="1.5"/><path d="m18 11 3 2h6l3-2"/></svg>';
function upgradeBreadcrumbs(body) {
  const text=n=>n.type==='text'?n.data:(n.children??[]).map(text).join('');
  const find=(n,name)=>n.name===name?n:(n.children??[]).map(c=>find(c,name)).find(Boolean);
  return body.replace(/<nav\b[^>]*class="(?:gs-crumb|nl-wrap ve-breadcrumb|ve-breadcrumb)"[^>]*>[\s\S]*?<\/nav>/g,markup=>{
    const nav=htmlToDOM(markup)[0],list=find(nav,'ol');
    const items=(list?.children??[]).filter(n=>n.name==='li').map(n=>{
      const a=find(n,'a'),href=a?.attribs?.href;
      return {label:text(n).trim(),href:typeof href==='string'&&/^\/(?!\/)[a-z0-9/?=&-]*$/.test(href)?href:'/'};
    });
    if(!items.length)return markup;
    return renderToStaticMarkup(React.createElement(Breadcrumb,{items}));
  });
}
function upgradeViewSwitches(body){
 const icon=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+switchApi.paths[key]+'"/></svg>';
 const control='<div class="directory-display gs-view-switch" role="group" aria-label="Visualização">'+
  [['list','Lista'],['grid','Grade']].map(([key,label])=>'<button type="button" class="ds-action" data-size="sm" data-variant="neutral" data-ds-toggle="true" data-display-choice="'+key+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(key==='list')+'"><span class="ds-action__content">'+icon(key)+'</span></button>').join('')+'</div>';
 if(/<div class="directory-display"[^>]*>[\s\S]*?<\/div>/.test(body))
  return body.replace(/<div class="directory-display"[^>]*>[\s\S]*?<\/div>/g,control);
 if(/class="console-toolbar"/.test(body)&&!/data-display-choice=/.test(body))
  return body.replace(/(<div class="console-view-switch"[^>]*>[\s\S]*?<\/div>)/, '$1'+control);
 return body;
}
function withRail(body,related){
 const rail=renderToStaticMarkup(React.createElement(EditorialRail,{related}));
 return body.replace('<div class="home-shell">','<div class="home-shell"><div class="reading-layout gs-article-layout"><div class="gs-article-primary">')
  .replace(/<\/div><\/main>/,'</div>'+rail+'</div></div></main>');
}
// Section landing pages already identify their location in the navigation and heading.
const sectionLandings=new Set(['/noticias/','/analises/','/reviews/','/guias/','/especiais/','/lancamentos/','/retro-lab/','/plataformas/','/hardware/','/redacao/','/busca/','/creditos/','/design-system/']);
export function framePublicPage(body,route) {
 if(route==='/'||!/<main\b/.test(body))return body;
 const main=body.match(/<main\b[\s\S]*?<\/main>/)?.[0];if(!main)return body;
 const crumb=main.match(/<nav\b[^>]*class="ds-breadcrumb[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0];
 let content=main;
 if(sectionLandings.has(route)){
  if(crumb)content=content.replace(crumb,'').replace(/<div class="home-shell gs-crumb-shell"[^>]*>\s*<\/div>/g,'')
   .replace(/<div class="home-shell gs-page-crumb"[^>]*>\s*<\/div>/g,'');
  content=content.replace(/<main\b([^>]*)>/,(_,attrs)=>'<main'+(attrs.includes('class="')?attrs.replace('class="','class="gs-page-frame '):attrs+' class="gs-page-frame"')+'>');
  return body.replace(main,()=>content);
 }
 if(crumb){
  content=content.replace(crumb,'').replace(/<div class="home-shell gs-crumb-shell"[^>]*>\s*<\/div>/g,'');
 }
 const labels={'/plataformas/':'Plataformas','/lancamentos/':'Lançamentos','/especiais/':'Especiais','/redacao/':'Redação','/guias/':'Guias','/noticias/':'Notícias','/reviews/':'Reviews','/analises/':'Análises','/hardware/':'Hardware','/retro-lab/':'Retro Lab'};
 const label=labels[route]||((content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1]||'Gameshow').replace(/<[^>]+>/g,'').trim());
 const parent=route.split('/')[1],parentRoute='/'+parent+'/';
 const parentLabel=labels[parentRoute]||({'equipe':'Equipe editorial','eventos':'Especiais'}[parent]);
 const items=[{label:'Início',href:'/'},...(route!==parentRoute&&parentLabel?[{label:parentLabel,href:parent==='eventos'?'/especiais/':parentRoute}]:[]),{label}];
 const nav=crumb||renderToStaticMarkup(React.createElement(Breadcrumb,{items}));
 content=content.replace(/<main\b([^>]*)>/,(_,attrs)=>'<main'+(attrs.includes('class="')?attrs.replace('class="','class="gs-page-frame '):attrs+' class="gs-page-frame"')+'><div class="home-shell gs-page-crumb">'+nav+'</div>');
 return body.replace(main,()=>content);
}
function normalize(body,route){
  body=framePublicPage(upgradeViewSwitches(upgradeBreadcrumbs(body)),route);
  return body.replace(/(<a[^>]*class="ve-signature"[^>]*>)<svg[\s\S]*?<\/svg>/, '$1'+controllerMark).replace(/__GS_ASSET_(\d+)__/g,(_,i)=>'/assets/approved-media/'+i)
    .replace(/(<a\b[^>]*class="ds-nav-link"[^>]*?) aria-current="page"/g,'$1')
    .replace(/(<a\b[^>]*href="([^"]+)"[^>]*class="ds-nav-link"[^>]*)(>)/g,(m,a,href,end)=>a+(href===route&&route!=='/'?' aria-current="page"':'')+end);
}
function documentFor(b,page,body,route){
  const scripts=page.js.map(k=>Object.keys(b.scripts).indexOf(k)).filter(i=>i>=0);
  scripts.shift();
  return '<!doctype html><html lang="pt-BR" data-direction="next-level" data-default-theme="dark"><head>'+
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Gameshow</title><script src="/assets/next-level/theme.js"></script>'+
    '<link rel="stylesheet" href="/assets/full-preview.css?route='+encodeURIComponent(route)+'">'+
    '<link rel="stylesheet" href="/assets/next-level/select.css"><link rel="stylesheet" href="/assets/next-level/view-switch.css"><link rel="stylesheet" href="/assets/next-level/portal-polish.css"></head>'+
    '<body class="'+page.bodyClass+'">'+normalize(body,route)+
    scripts.map(i=>'<script defer src="/assets/approved-script/'+i+'.js"></script>').join('')+'</body></html>';
}
export async function localizedArticles(newsroom,articles,locale='pt-BR'){
  if(!['en','es'].includes(locale))return articles;
  const translations=await localizedArticleMap(newsroom,locale);
  return articles.map(a=>localizeArticle(a,locale,translations)).filter(Boolean);
}
export async function fullPreviewHtml(newsroom=null,locale='pt-BR') {
  const b=await previewBundle();
  if(!newsroom)return b.html;
  const [articles,curation,media,releases,consoles,events]=await Promise.all([
    newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('media'),
    calendarRecords(newsroom,locale),newsroom.publicRecords('console'),newsroom.publicRecords('event')]);
  const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
  const page=b.pages['/'];
  const localized=await localizedArticles(newsroom,articles,locale);
  const articleBySlug=new Map(articles.map(a=>[a.slug,a]));
  const homeReleases=releases.map(r=>{
    const article=articleBySlug.get(r.payload.articleSlug);
    const cover=assets.get(article?.metadata?.media);
    const coverPath=r.payload.coverPath??safeMediaPath(cover?.assetPath);
    return {...r,payload:{...r.payload,coverPath:coverPath??null}};
  });
  const body=approvedHome(page.body,{articles:await directoryArticles(newsroom,localized),
    curation,releases:homeReleases,events:events.map(r=>localizeRecord('event',r,locale)),locale,consoles:consoles.map(r=>({...r,payload:{...r.payload,coverPath:safeMediaPath(assets.get(r.payload.imageMedia)?.assetPath)}}))});
  return documentFor(b,page,body,'/');
}
export async function approvedPublicPage(newsroom,route,locale='pt-BR',searchParams=new URLSearchParams()) {
  const types={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro','/especiais/':'special'};
  const b=await previewBundle(),page=b.pages[route];
  if(!page)return null;
  const railStories=async(currentType=null,excludedSlugs=[])=>{
    const candidates=await railCandidateArticles(newsroom,locale);
    return directoryArticles(newsroom,onePerOtherSection(currentType,candidates.filter(a=>!excludedSlugs.includes(a.slug))));
  };
  let body;
  if(types[route]){
    const result=await sectionPage(newsroom,types[route],searchParams);
    const selected=result.items;
    const rows=await directoryArticles(newsroom,await localizedArticles(newsroom,selected,locale));
    const main=renderToStaticMarkup(newsroomSection(route,rows,locale,[],await railStories(types[route],selected.map(a=>a.slug)),result));
    body=page.body.replace(/<main\b[\s\S]*?<\/main>/,()=>main);
  } else if(route==='/lancamentos/')body=approvedCalendar(page.body,await calendarRecords(newsroom,locale),locale);
  else if(route==='/plataformas/'){
    const [records,media,navigation,tagSettings]=await Promise.all([newsroom.publicRecords('console'),newsroom.publicRecords('media'),newsroom.publicRecord('settings','console-navigation'),newsroom.publicRecords('settings')]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    body=approvedConsoleDirectory(page.body,records.map(r=>({...r,payload:{...r.payload,coverPath:safeMediaPath(assets.get(r.payload.imageMedia)?.assetPath)}})),navigation?.payload,tagSettings);
  }
  if(body&&['/lancamentos/','/plataformas/'].includes(route)){
    body=withRail(body,await railStories(route==='/lancamentos/'?'release':null));
  }
  return body?documentFor(b,page,body,route):null;
}
// Keep the approved site chrome and styles on CMS-rendered public pages.
export async function previewPublicShell(html,route){
  const b=await previewBundle(),page=b.pages[route]??(route.startsWith('/materias/')?b.pages['/materias/factorio-automacao/']:b.pages['/']);
  const main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  if(!main)return html;
  const body=b.pages['/'].body.replace(/<main\b[\s\S]*?<\/main>/,()=>main);
  let result=documentFor(b,page,body,route);
  const additions=[];
  if(main.includes('data-image-zoom')||main.includes('data-ds-gallery'))
    additions.push('<link rel="stylesheet" href="/assets/next-level/article-gallery.css">',
      '<script defer src="/assets/next-level/article-gallery.js"></script>');
  if(main.includes('gs-editorial-block'))additions.push('<link rel="stylesheet" href="/assets/next-level/editorial-blocks.css">',
    '<script defer src="/assets/next-level/editorial-blocks.js"></script>');
  // documentFor already includes directory styles.
  result=result.replace('</head>',additions.join('')+'</head>');
  const title=html.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  return title?result.replace('<title>Gameshow</title>','<title>'+title+'</title>'):result;
}
export const fullPreviewCsp="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' data: blob: https://www.youtube-nocookie.com https://player.vimeo.com; connect-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'self'";

