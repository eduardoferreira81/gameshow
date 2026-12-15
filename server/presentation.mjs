// React migration bridge. Only tracked, locally generated preview templates
// enter this parser; CMS fields always enter as normal React text children.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import parse, { domToReact, attributesToProps } from 'html-react-parser';
import { readFile } from 'node:fs/promises';
import { consoleHome, consolePage, consoleArticle, consoleCatalog, consoleSqlDetail } from './console-presentation.mjs';

const h = React.createElement;
export const originalAssets = '/wp-content/themes/gameshow/design-system/';
export const nextLevelAssets = '/assets/next-level/';
const root = new URL('../', import.meta.url);

function Layout({ main, top, bottom, lang, direction, className }) {
  return h('html', {lang, 'data-direction': direction},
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
const knownMarkup = { replace(node) {
  if (node.name === 'img' && node.attribs.fetchpriority) {
    const {fetchpriority, ...rest} = node.attribs;
    return h('img', {...attributesToProps(rest),fetchPriority:fetchpriority});
  }
}};

function SecureDocument({ raw, main, title, description, home = false }) {
  const replacements = home ? {replace(node) {
    if (node.name === 'div' && node.attribs?.class?.split(/\s+/).includes('nl-home-sections'))
      return h('div',attributesToProps(node.attribs),domToReact(node.children,knownMarkup),consoleHome(nextLevelAssets));
    return knownMarkup.replace(node);
  }} : knownMarkup;
  let layout;
  parse(raw, { replace(node) {
    if (node.name !== 'html') return;
    const head = node.children.find(x=>x.name==='head');
    const body = node.children.find(x=>x.name==='body');
    const i = body.children.findIndex(x=>x.name==='main');
    // Historical redirects and no-main pages remain on the verified adapter.
    if (i === -1) return;
    const headOptions = title || description ? {replace(child) {
      if (title && child.name === 'title') return h('title',null,title+' | Gameshow');
      if (description && child.name === 'meta' && child.attribs?.name==='description') return h(React.Fragment);
    }} : undefined;
    layout = h(Layout, {
      top: h('head',null,domToReact(head.children,headOptions),description && h('meta',{name:'description',content:description})),
      lang: node.attribs.lang, direction: node.attribs['data-direction'],
      className: body.attribs.class,
      main: main ?? domToReact([body.children[i]],replacements),
      bottom: {before: [].concat(domToReact(body.children.slice(0,i))),
               after: [].concat(domToReact(body.children.slice(i+1)))},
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
  if (!trusted.has(path)) {
    if (elements.has(path)) return elements.get(path);
    const page = consolePage(path,nextLevelAssets,rawContent.items) ?? consoleArticle(path);
    if (!page) return null;
    const html = render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description}));
    elements.set(path,html);
    return html;
  }
  if (!elements.has(path)) elements.set(path,render(h(SecureDocument,{raw:trusted.get(path),home:path==='/'})));
  return elements.get(path);
}

function editorialMain(...children) {
  return h('main',{id:'conteudo'},
    h('div',{className:'gs-preview-notice'},h('span',{className:'nl-wrap'},'Homologação · Conteúdo de teste')),
    h('div',{className:'nl-wrap gs-internal'},...children));
}

export function renderConsoleCatalog(filters,results) {
  const page=consoleCatalog(nextLevelAssets,filters,results);
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description}));
}
export function renderLibraryRecord(path, row, linked) {
  const page=consoleSqlDetail(row,nextLevelAssets,path,linked);
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description}));
}
export function renderConsolePublished(path,articles,pagination) {
  const page=consolePage(path,nextLevelAssets,rawContent.items,articles,pagination);
  if (!page) return null;
  return render(h(SecureDocument,{raw:trusted.get('/'),main:editorialMain(...page.children),title:page.title,description:page.description}));
}

export function renderPublishedArticle(article) {
  const main = editorialMain(h('article',{className:'entry gs-article'},
    h('div',{className:'gs-page-intro'},h('a',{href:'/noticias/'},'Notícias'),
      h('h1',{className:'nl-heading'},article.title),h('p',{className:'gs-lede'},article.summary)),
    h('div',{className:'entry-content'},
      ...article.body.split('\n').filter(Boolean).map((line,i)=>h('p',{key:i},line)))));
  return render(h(SecureDocument,{raw:trusted.get('/'),main,title:article.title}));
}

export function renderPublishedNews(articles) {
  const main = editorialMain(h('section',{'aria-labelledby':'cms-news-title'},
    h('div',{className:'gs-page-intro'},h('h1',{id:'cms-news-title',className:'nl-heading'},'Notícias')),
    articles.length===0 ? h('p',{className:'gs-panel'},'Nenhuma notícia publicada.') :
      h('ul',{className:'gs-panel'},...articles.map(article=>
        h('li',{key:article.slug},h('a',{className:'gs-editorial-link',href:'/noticias/'+encodeURIComponent(article.slug)+'/'},article.title))))));
  return render(h(SecureDocument,{raw:trusted.get('/'),main,title:'Notícias'}));
}
