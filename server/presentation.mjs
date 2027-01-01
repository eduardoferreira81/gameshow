import {Breadcrumb} from '../design-system/navigation-tools.mjs';
// React migration bridge. Only tracked, locally generated preview templates
// enter this parser; CMS fields always enter as normal React text children.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import parse, { domToReact, attributesToProps } from 'html-react-parser';
import { readFile } from 'node:fs/promises';
import { consolePage, consoleArticle, consoleCatalog, consoleSqlDetail } from './console-presentation.mjs';

import { EditorialMasthead, LabDirectory, sectionMeta } from './editorial-section.mjs';
import { EditorialArticle, articleTreatment } from './editorial-article.mjs';
import { Action, actionVariants, actionSizes } from '../design-system/action.mjs';
import { Icon, NavLink } from '../design-system/editorial-ui.mjs';
import { HomeEditorial, TeamPage, homeTeam, SamplePage, TeamDirectory } from './home-editorial.mjs';

const h = React.createElement;
export const originalAssets = '/wp-content/themes/gameshow/design-system/';
export const nextLevelAssets = '/assets/next-level/';
const root = new URL('../', import.meta.url);

const portalIdentity = Object.freeze(JSON.parse(await readFile(new URL('config/portal-identity.json', root),'utf8')));
const institutional=(text)=>text.replaceAll(portalIdentity.codename,portalIdentity.displayName);
const nodeClasses=(node)=>node.attribs?.class?.split(/\s+/)??[];
const isClass=(node, cls)=>nodeClasses(node).includes(cls);
const sections = new Map([
  ['noticias','Notícias'], ['reviews','Reviews'], ['analises','Análises'], ['guias','Guias'],
  ['lancamentos','Lançamentos'], ['retro-lab','Retro Lab'], ['especiais','Especiais'], ['hardware','Hardware'],
  ['consoles','Consoles'], ['redacao','Redação'], ['busca','Busca'], ['creditos','Créditos'],
  ['design-system','Design System'],
]);
function BrandLabel({compact=false}) {
  return h('a',{href:'/',className:'ve-signature'+(compact?' ve-signature--compact':''),
    'aria-label':portalIdentity.temporarySignature+' · Início'},
    h(Icon,{name:'gamepad'}),h('span',{className:'ve-signature-word'},portalIdentity.temporarySignature==='Gameshow'?['Game',h('em',{key:'show'},'Show')]:portalIdentity.temporarySignature));
}
function sectionOf(path,label=null){
  const key=path.split('/')[1];
  if(sections.has(key)) return key;
  if(key==='materias'&&label) return [...sections].find(([,name])=>name===label)?.[0]??null;
  return null;
}
function Breadcrumbs({path,title,kind}) {
  const key=sectionOf(path,kind);
  if(!key) return null;
  const top='/'+key+'/';
  if(path===top)return null;
  const items=[{label:'Início',href:'/'},...(path===top?[]:[{label:sections.get(key),href:top}]),{label:path===top?sections.get(key):title}];
  return h('div',{className:'nl-wrap'},h(Breadcrumb,{items}));
}
function Layout({ main, top, bottom, lang, direction, className }) {
  return h('html', {lang, 'data-direction': direction, 'data-default-theme':'dark'},
    top, h('body', {className}, ...bottom.before, main, ...bottom.after));
}

const routes = new Map();
for (const page of ['analises','busca','creditos','design-system','guias','hardware','lancamentos','noticias','personagens','redacao','retro-lab','reviews']) {
  routes.set('/'+page+'/', page+'/index.html');
}
routes.set('/', 'index.html');
const rawContent = JSON.parse(await readFile(new URL('review-preview/content.json', root), 'utf8'));
for (const item of rawContent.items) {
  if (!/^[a-z0-9-]+$/.test(item.id)) throw Error('Invalid local editorial fixture slug');
  const base = item.profile ? 'redacao' : 'materias';
  routes.set('/'+base+'/'+item.id+'/', base+'/'+item.id+'/index.html');
}
for (const path of ['materias/lia-vetor', 'materias/caio-bit']) routes.set('/'+path+'/',path+'/index.html');
export const publicRoutes = Object.freeze([...routes.keys()]);

const trusted = new Map(await Promise.all([...routes].map(async ([path,name]) =>
  [path,(await readFile(new URL(name,root),'utf8')).replaceAll(originalAssets,nextLevelAssets)])));
const elements = new Map();
const editorialMedia=Object.values(JSON.parse(await readFile(new URL('review-preview/media.json',root),'utf8')));
const mediaByFilename=new Map(editorialMedia.map(item=>[item.file,item.title]));
const cardVariants = new Map([['nl-news','story'],['nl-review','review'],['gs-story','rail'],['gs-hardware','hardware'],['gs-persona','profile']]);
function singleCardLink(children){
  const matches=[];
  function walk(nodes){for(const child of nodes){if(child.name==='a'&&child.attribs?.href)matches.push(child);else if(child.children)walk(child.children);}}
  walk(children);
  return matches.length===1 && matches[0].attribs.href.startsWith('/') ? matches[0] : null;
}
const knownMarkup = { replace(node) {
  if (isClass(node,'gs-preview-notice')) return h(React.Fragment);
  if (isClass(node,'nl-label')&&isClass(node.parent??{},'gs-hero-heading'))
    return h('span',attributesToProps(node.attribs),domToReact(node.children), ' · Demonstração editorial');
  if (['a','button'].includes(node.name)&&isClass(node,'nl-button')) {
    const props=node.attribs;
    const variant=isClass(node,'nl-button--outline')?'outline':isClass(node,'ve-button--danger')?'danger':isClass(node,'ve-button--tertiary')?'neutral':'primary';
    return h(Action,{href:props.href,id:props.id,label:props['aria-label'],type:props.type,
      disabled:Object.hasOwn(props,'disabled'),busy:props['aria-busy']==='true',variant},
      domToReact(node.children,knownMarkup));
  }

  if (node.type==='text' && node.data.includes('como o '+portalIdentity.codename+' distingue')) return h(React.Fragment,null,node.data.replace('como o '+portalIdentity.codename+' distingue','como o portal distingue'));
  if (node.type==='text' && node.data.trim()==='Newsletter '+portalIdentity.codename) return h(React.Fragment,null,'Newsletter editorial');
  if (node.name==='a' && isClass(node,'gs-brand')) return h(BrandLabel,{compact:isClass(node,'gs-brand--compact')});
  if (node.name==='img') {
    const {fetchpriority, ...rest} = node.attribs;
    const source=rest.src?.split('/').at(-1);
    const editorialFigure=node.parent?.name==='figure' && isClass(node.parent,'gs-figure');
    const description=editorialFigure && mediaByFilename.get(source);
    if(fetchpriority||description)return h('img',{...attributesToProps(rest),fetchPriority:fetchpriority,
      alt:description?'Imagem ilustrativa: '+description:rest.alt});
  }
  if (node.name==='a' && isClass(node,'gs-more')){
    const route=node.attribs.href?.split('/')[1];
    if(sections.has(route)) return h('a',{...attributesToProps(node.attribs),'aria-label':'Ver mais: '+sections.get(route)},domToReact(node.children,knownMarkup));
  }
  if (node.name==='article'){
    const variant=nodeClasses(node).map(x=>cardVariants.get(x)).find(Boolean);
    const primary=variant && singleCardLink(node.children);
    if(primary){
      const cardOptions={replace(child){
        if(child.name==='h3' && isClass(node.parent,'gs-listing')) return h('h2',attributesToProps(child.attribs),domToReact(child.children,cardOptions));
        if(child===primary)return h('a',{...attributesToProps(child.attribs),'data-ve-card-link':''},domToReact(child.children,knownMarkup));
        return knownMarkup.replace(child);
      }};
      return h('article',{...attributesToProps(node.attribs),'data-ve-card':variant},domToReact(node.children,cardOptions));
    }
  }
}};
function navMarkup(active,path) {
  return {replace(node){
    if(node.name==='a'&&isClass(node,'gs-brand'))return h(BrandLabel);
    if(node.type==='text' && node.data.trim()==='Jogos, cultura e memória dos videogames.')return h(React.Fragment,null,portalIdentity.institutionalLine);
    if(node.name==='nav' && (isClass(node,'nl-nav')||isClass(node,'gs-footer-nav'))){
      let inserted=false;
      const links=node.children.flatMap((child,index)=>{
        if(child.name!=='a')return [];
        const href=child.attribs.href;
        if(isClass(node,'nl-nav')&&href==='/')return [];
        const links=[isClass(node,'nl-nav')?h(NavLink,{href,key:href+index,active:active===href.split('/')[1]},domToReact(child.children)):h('a',{...attributesToProps(child.attribs),key:href+index},domToReact(child.children))];
        if(href==='/hardware/'||isClass(node,'gs-footer-nav')&&href==='/retro-lab/'){
          inserted=true;
          links.push(isClass(node,'nl-nav')?h(NavLink,{key:'consoles',href:'/plataformas/',active:active==='consoles'},'Consoles'):h('a',{key:'consoles',href:'/plataformas/'},'Consoles'));
        }
        return links;
      });
      if(!inserted)links.push(isClass(node,'nl-nav')?h(NavLink,{key:'consoles',href:'/plataformas/',active:active==='consoles'},'Consoles'):h('a',{key:'consoles',href:'/plataformas/'},'Consoles'));
      return h('nav',attributesToProps(node.attribs),...links);
    }
  }};
}
function ComponentBench(){
  return h('section',{className:'gs-panel ve-bench','aria-labelledby':'ve-bench-label'},
    h('h2',{id:'ve-bench-label',className:'nl-section-title'},'Ações e estados'),
    h('p',null,'Variantes e estados do mesmo componente usado no portal. Os exemplos não modificam dados.'),
    h('div',{className:'ds-action-bench'},
      ...actionVariants.map(variant=>h('section',{key:variant,'aria-label':'Variante '+variant},
        h('h3',null,variant),
        h('div',{className:'gs-actions'},...actionSizes.map(size=>h(Action,{key:size,variant,size},size.toUpperCase()))))),
      h('section',{'aria-label':'Estados de interação'},
        h('h3',null,'Estados de interação'),
        h('div',{className:'gs-actions'},
          h(Action,{href:'/plataformas/',icon:'↗'},'Abrir biblioteca'),
          h(Action,{demoState:'hover'},'Hover'),
          h(Action,{demoState:'active'},'Pressionado'),
          h(Action,{demoState:'focus'},'Foco'),
          h(Action,{disabled:true},'Desabilitado'),
          h(Action,{busy:true},'Carregando…')))),
    h('form',{className:'gs-console-filters',action:'/plataformas/',method:'get','aria-label':'Exemplo de filtros'},
      h('label',{className:'gs-console-filter'},h('span',null,'Fabricante de exemplo'),
        h('select',{name:'fabricante','data-gs-select':'',defaultValue:''},
          h('option',{value:''},'Todos'),h('option',{value:'sega'},'Sega'),h('option',{value:'nintendo'},'Nintendo'))),
      h('label',{className:'gs-console-filter'},h('span',null,'Filtro desabilitado'),
        h('select',{disabled:true,'data-gs-select':''},h('option',null,'Sem alterações'))),
      h('div',{className:'gs-actions'},h(Action,{type:'submit'},'Abrir biblioteca filtrada'))));
}
function sectionMarkup(path){
  if(!sectionMeta(path)) return knownMarkup;
  return {replace(node){
    if(path==='/retro-lab/'&&isClass(node,'gs-internal')){
      const article=node.children.find(child=>child.name==='article');
      return h('div',attributesToProps(node.attribs),
        h(EditorialMasthead,{path,headingId:'retro-titulo',assets:nextLevelAssets}),
        h(LabDirectory,null,article&&domToReact([article],knownMarkup)));
    }
    if(isClass(node,'gs-page-intro')) return h(EditorialMasthead,{path});
    if(isClass(node,'gs-listing')){
      const layout=path==='/noticias/'?'lead':path==='/reviews/'?'pair':'standard';
      return h('div',{...attributesToProps(node.attribs),'data-ve-list':layout},domToReact(node.children,knownMarkup));
    }
    return knownMarkup.replace(node);
  }};
}
function articleMarkup(kind){
  return {replace(node){
    if(node.name==='article'&&isClass(node,'gs-article')){
      const items=node.children.filter(n=>n.name);
      const intro=items.find(n=>isClass(n,'gs-page-intro'));
      const title=intro?.children.find(n=>n.name==='h1');
      if(!title) return knownMarkup.replace(node);
      const summary=items.find(n=>isClass(n,'gs-lede'));
      const byline=items.find(n=>isClass(n,'gs-byline'));
      const tags=items.find(n=>isClass(n,'gs-tags'));
      const score=items.find(n=>isClass(n,'nl-review-score'));
      const figure=items.find(n=>n.name==='figure'&&isClass(n,'gs-figure'));
      const more=items.find(n=>n.name==='aside'&&isClass(n,'gs-panel'));
      const parsed=child=>child?domToReact([child],knownMarkup):null;
      const body=items.filter(n=>![intro,summary,byline,tags,score,figure,more].includes(n)
        && !(n.name==='nav'&&n.attribs['aria-label']==='Caminho'));
      return h(EditorialArticle,{kind,title:parsed(title),summary:parsed(summary),byline:parsed(byline),
        tags:parsed(tags),score:parsed(score),media:parsed(figure),related:parsed(more)},domToReact(body,knownMarkup));
    }
    return knownMarkup.replace(node);
  }};
}
function SecureDocument({ raw, main, title, description, path = '/', kind = null, structuredData = null }) {
  const isEditorialArticle=articleTreatment(kind)
    && (path.startsWith('/materias/') || path.startsWith('/noticias/'));
  const replacements = isEditorialArticle ? articleMarkup(kind) : sectionMarkup(path);
  let layout;
  parse(raw, { replace(node) {
    if (node.name !== 'html') return;
    const head = node.children.find(x=>x.name==='head');
    const body = node.children.find(x=>x.name==='body');
    const i = body.children.findIndex(x=>x.name==='main');
    // Historical redirects and no-main pages remain on the verified adapter.
    if (i === -1) return;
    const originalTitle=head.children.find(child=>child.name==='title')?.children[0]?.data ?? portalIdentity.displayName;
    const pageTitle=title??(path==='/'?'Portal editorial':null)??(originalTitle.endsWith(' | '+portalIdentity.codename)?originalTitle.slice(0,-3-portalIdentity.codename.length):originalTitle);
    const chrome=navMarkup(sectionOf(path,kind),path);
    const headOptions={replace(child) {
      if (child.name==='title') return h('title',null,pageTitle+' | '+portalIdentity.displayName);
      if (description && child.name==='meta' && child.attribs?.name==='description') return h(React.Fragment);
    }};
    const renderedMain=main ?? (path==='/' ? h(HomeEditorial,{assets:nextLevelAssets}) : domToReact([body.children[i]],replacements));
    const children=React.Children.toArray(renderedMain.props.children);
    const bodyWithBreadcrumb=React.cloneElement(renderedMain,undefined,...children.slice(0,1),
      h(Breadcrumbs,{key:'breadcrumb',path,title:pageTitle,kind}),...children.slice(1),
      path==='/design-system/'&&h('div',{className:'nl-wrap'},h(ComponentBench)));
    layout = h(Layout, {
      top: h('head',null,domToReact(head.children,headOptions),description && h('meta',{name:'description',content:description}),
        description && h('meta',{property:'og:description',content:description}),
        structuredData && h('meta',{property:'og:title',content:pageTitle}),
        structuredData && h('script',{type:'application/ld+json',dangerouslySetInnerHTML:{__html:JSON.stringify(structuredData).replace(/</g,'\\u003c')}}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'select.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'actions.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'editorial-ui.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'platform-tags.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'article-gallery.css'}),h('link',{rel:'stylesheet',href:nextLevelAssets+'view-switch.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'editorial-refinement.css'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'mobile-width.css'}),
        path.startsWith('/plataformas/')&&h('link',{rel:'stylesheet',href:nextLevelAssets+'console-timeline.css'}),
        sectionMeta(path)&&h('link',{rel:'stylesheet',href:nextLevelAssets+'editorial-section.css'}),
        isEditorialArticle&&h('link',{rel:'stylesheet',href:nextLevelAssets+'editorial-article.css'}),
        h('script',{defer:true,src:nextLevelAssets+'select.js'}),
        h('script',{defer:true,src:nextLevelAssets+'article-gallery.js'}),
        h('link',{rel:'stylesheet',href:nextLevelAssets+'editorial-blocks.css'}),
        h('script',{defer:true,src:nextLevelAssets+'editorial-blocks.js'})),
      lang: node.attribs.lang, direction: node.attribs['data-direction'],
      className: body.attribs.class+' ve-foundations',
      main: bodyWithBreadcrumb,
      bottom: {before: [].concat(domToReact(body.children.slice(0,i),chrome)),
               after: [].concat(domToReact(body.children.slice(i+1),chrome))},
    });
    return layout;
  }});
  return layout ?? parse(raw);
}
function render(element) {
  const html = renderToStaticMarkup(element);
  return /^<!doctype html>/i.test(html) ? html : '<!doctype html>\n'+html;
}
export function renderPreview(path) {
  if(path==='/redacao/')return render(h(SecureDocument,{raw:trusted.get('/'),main:h(TeamDirectory,{assets:nextLevelAssets}),title:'Equipe editorial',path}));
  const sampleSlug=/^\/previa\/([a-z0-9-]+)\/$/.exec(path)?.[1];
  const sample=sampleSlug && SamplePage({slug:sampleSlug,assets:nextLevelAssets});
  if(sample)return render(h(SecureDocument,{raw:trusted.get('/'),main:sample.main,title:sample.title,path}));
  const person=/^\/redacao\/([a-z]+)\/$/.exec(path)?.[1];
  if(homeTeam.some(p=>p.slug===person))return render(h(SecureDocument,{raw:trusted.get('/'),main:h(TeamPage,{slug:person,assets:nextLevelAssets}),title:homeTeam.find(p=>p.slug===person).name,path}));
  if (!trusted.has(path)) {
    if (elements.has(path)) return elements.get(path);
    const page = consolePage(path,nextLevelAssets,rawContent.items) ?? consoleArticle(path);
    if (!page) return null;
    const html = render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description,path}));
    elements.set(path,html);
    return html;
  }
  if (!elements.has(path)) elements.set(path,render(h(SecureDocument,{raw:trusted.get(path),path,kind:rawContent.items.find(item=>path==='/materias/'+item.id+'/')?.kind})));
  return elements.get(path);
}

function editorialMain(...children) {
  return h('main',{id:'conteudo'},
    h('div',{className:'nl-wrap gs-internal'},...children));
}

export function renderConsoleCatalog(filters,results) {
  const page=consoleCatalog(nextLevelAssets,filters,results);
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description,path:'/plataformas/'}));
}
export function renderLibraryRecord(path, row, linked) {
  const page=consoleSqlDetail(row,nextLevelAssets,path,linked);
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description,path}));
}
export function renderConsolePublished(path,articles,pagination) {
  const page=consolePage(path,nextLevelAssets,rawContent.items,articles,pagination);
  if (!page) return null;
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description,path}));
}

export function renderPublishedArticle(article) {
  const kind='Notícias';
  const main = editorialMain(h(EditorialArticle,{kind,
    title:h('h1',{className:'nl-heading'},article.title),summary:h('p',{className:'gs-lede'},article.summary)},
    h('div',{className:'entry-content'},
      ...article.body.split('\n').filter(Boolean).map((line,i)=>h('p',{key:i},line)))));
  return render(h(SecureDocument,{raw:trusted.get('/'),main,title:article.title,kind,path:'/noticias/'+article.slug+'/'}));
}

export function renderPublishedNews(articles) {
  const main = editorialMain(h('section',{'aria-labelledby':'cms-news-title'},
    h(EditorialMasthead,{path:'/noticias/',headingId:'cms-news-title'}),
    articles.length===0 ? h('p',{className:'gs-panel'},'Nenhuma notícia publicada.') :
      h('ul',{className:'gs-panel'},...articles.map(article=>
        h('li',{key:article.slug},h('a',{className:'gs-editorial-link',href:'/noticias/'+encodeURIComponent(article.slug)+'/'},article.title))))));
  return render(h(SecureDocument,{raw:trusted.get('/'),main,title:'Notícias',path:'/noticias/'}));
}

export function renderHome(articles){
 const raw=trusted.get('/');
 const themed=raw.includes('href="/assets/next-level/hero-rail.css"')?raw:raw.replace('</head>','<link rel="stylesheet" href="/assets/next-level/hero-rail.css"></head>');
 return render(h(SecureDocument,{raw:themed,main:h(HomeEditorial,{assets:nextLevelAssets,published:articles}),path:'/'}));
}

// Newsroom content is rendered as escaped React children.
export function renderNewsroom(path,main,title,options={}) {
  return render(h(SecureDocument,{raw:trusted.get('/'),main,title,path,...options}));
}
