import {commerceDestination} from '../cms/commerce-tracking.mjs';
import {catalogPreview} from './ds-catalog-preview.mjs';
import componentCatalog from '../wp-content/themes/gameshow/design-system/component-catalog.js';
import componentSettings from '../wp-content/themes/gameshow/design-system/site-components.js';
import {engagementMarkup} from './public-engagement.mjs';
import {publicSearch,searchResults} from './public-search.mjs';
import {localizeArticle,localizedArticleMap} from '../cms/localized-content.mjs';
import { presentSite, themeIds, locales } from './site-presentation.mjs';
import { fullPreviewHtml, fullPreviewCss, fullPreviewCsp, previewAsset, previewPublicShell, approvedPublicPage } from './full-preview.mjs';
import { cmsConsoleItems, cmsConsoleCatalog, cmsConsoleDetail, cmsConsoleMain, basicConsoleDetail } from './cms-console.mjs';
import { renderNewsroom } from './presentation.mjs';
import { renderNewsroomRoute } from '../cms/newsroom-routes.mjs';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { consoleTileFromSql } from './console-presentation.mjs';
import { parseConsoleQuery, sqlConsoleFilters } from '../catalog/console-query.mjs';
import { consoleById } from '../catalog/consoles.mjs';
import { handleEditorialRequest } from '../cms/http.mjs';
import { nextLevelAssets, originalAssets, renderPreview, renderPublishedArticle, renderPublishedNews, renderConsolePublished, renderConsoleCatalog, renderLibraryRecord, renderHome } from './presentation.mjs';

const root = new URL('../', import.meta.url);
const mime = {'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2',
  '.txt':'text/plain; charset=utf-8'};
const assetRoot = new URL('.'+originalAssets,root);
const files = await readdir(assetRoot,{recursive:true,withFileTypes:true});
const assets = new Map();
for (const file of files) {
  const path = file.parentPath.slice(fileURLToPath(assetRoot).length) + '/' + file.name;
  const name = path.replace(/^\//,'');
  if (file.isFile() && !name.split('/').some(p=>p.startsWith('.')) && mime[extname(name)])
    assets.set(name, new URL(name,assetRoot));
}
const search = await readFile(new URL('review-preview/search.json', root));
const redirects = new Map([['/plataformas/','/consoles/'],['/personagens/','/redacao/'],['/materias/lia-vetor/','/redacao/lia-vetor/'],['/materias/caio-bit/','/redacao/caio-bit/']]);
const headers = {'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Gameshow-Renderer':'react-ssr',
  'Content-Security-Policy':"default-src 'self'; font-src 'self' data:; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; frame-src https://www.youtube-nocookie.com https://player.vimeo.com"};

export function publicOrigin(value) {
  if(!value)return null;
  try {const u=new URL(value);return u.protocol==='https:'&&u.origin===value&&!u.username&&!u.password?u.origin:null;}catch{return null;}
}
export function indexableHtml(page,origin,path) {
  const safe=publicOrigin(origin);
  if(!safe||!/^\/[a-z0-9/-]*$/.test(path))return page;
  const url=safe+path;
  return page.replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi,'')
    .replace('</head>',`<link rel="canonical" href="${url}"/><meta property="og:url" content="${url}"/></head>`);
}
// Both public articles and authenticated previews must receive the same site
// theme, navigation, sharing controls and page framing.
export function decoratePublicPage(html,{path,query,theme='next-level',siteMenu=null,locale='pt-BR',reviewing=false,tracking=false}) {
  return engagementMarkup(presentSite(html,{path,query,theme,siteMenu}),path,locale,{reviewing,tracking});
}

export function createGameshow({fullPreview=false,publicSiteOrigin=null,editorial=null,qaWrites=false,revision=null,admin=null,analytics=null,commerce=null,consoleArticles=null,consoleLibrary=null,newsroom=null,mediaReader=null}={}) {
  if (revision !== null && !/^[a-f0-9]{40}$/.test(revision)) throw Error('Revisão inválida');
  return createServer(async (req,res)=>{
    let siteTheme='next-level',siteMenu=null,url,locale='pt-BR',reviewing=false,publicPath;
    const send = (status,type,body,more={}) => {
      if(fullPreview&&typeof body==='string'&&type.startsWith('text/html')&&url) {
        const path=publicPath??url.pathname,query=url.searchParams;
        body=status===200
          ?decoratePublicPage(body,{path,query,theme:siteTheme,siteMenu,locale,reviewing,tracking:Boolean(analytics)&&!reviewing})
          :presentSite(body,{path,query,theme:siteTheme,siteMenu});
      }
      if(reviewing&&typeof body==='string'&&type.startsWith('text/html')){
        body=body.replace(/\b(href|action)="\/(?!\/|assets(?:\/|")|comprar(?:\/|")|cms-media(?:\/|")|wp-content(?:\/|")|redacao(?:\/|")|api(?:\/|"))([^"]*)"/g,(_,attr,tail)=>attr+'="/homologacao/'+tail+'"');
        body=body.replace(/(<div class="gs-preview-banner">[\s\S]*?<a href=")\/homologacao\//,'$1/');
        body=body.replace(/<link[^>]+rel="canonical"[^>]*>/g,'').replace(/<meta[^>]+property="og:url"[^>]*>/g,'');
        more={...more,'X-Robots-Tag':'noindex, nofollow'};
      }
      res.writeHead(status,{...headers,'Content-Type':type,'Cache-Control':'no-store',...more});
      res.end(req.method==='HEAD'?undefined:body);
    };
    try {
      url = new URL(req.url,'http://gameshow.invalid');
      reviewing=url.pathname==='/homologacao'||url.pathname.startsWith('/homologacao/');
      const path=publicPath=reviewing?(url.pathname.slice('/homologacao'.length)||'/'):url.pathname;
      if(reviewing&&(!fullPreview||!newsroom))return send(503,'text/plain; charset=utf-8','Prévia indisponível sem acesso ao CMS de produção.');
      if(reviewing&&(!/^\/(?:$|(?:consoles|materias|noticias|reviews|analises|guias|hardware|retro-lab|lancamentos|equipe|jogos|busca|especiais|creditos)(?:\/|$))/.test(path)||/\.\.|%|\\/.test(path)))return send(404,'text/plain; charset=utf-8','Página não encontrada.');
      locale=locales.includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'pt-BR';
      if(path==='/assets/site-components-config.css'){
        const record=newsroom?await newsroom.publicRecord('settings','site-components'):null;
        const catalog=newsroom?await newsroom.publicRecord('settings','site-component-catalog'):null;
        return send(200,'text/css; charset=utf-8',componentSettings.css(record?.payload)+'\n'+componentCatalog.css(catalog?.payload));
      }
      const purchase=/^\/comprar\/([a-z0-9-]+)\/$/.exec(path);
      if(purchase){
        if(req.method!=='GET')return send(405,'text/plain','Método não permitido.');
        const article=url.searchParams.get('materia');
        const destination=await commerceDestination(newsroom,purchase[1],article);
        if(!destination)return send(404,'text/plain','Oferta indisponível.');
        let target=destination.url;
        try {
          const id=await commerce?.click(article,purchase[1],destination.offer);
          if(id&&destination.offer.affiliate&&/^[a-zA-Z][a-zA-Z0-9_]{0,29}$/.test(destination.offer.clickParam??'')){
            const u=new URL(target);u.searchParams.set(destination.offer.clickParam,id);target=u.href;
          }
        }catch{console.error('Commerce click recording unavailable');}
        return send(302,'text/plain','Redirecionando.',{Location:target,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
      }
      if(path==='/api/public/analytics'){
        const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
        const reply=(status,data)=>{res.writeHead(status,headers);res.end(JSON.stringify(data));};
        if(req.method!=='POST')return reply(405,{error:'METHOD'});
        if(!analytics||req.headers.origin!==analytics.origin)return reply(403,{error:'FORBIDDEN'});
        if(req.headers['content-type']?.split(';')[0]!=='application/json')return reply(400,{error:'INVALID'});
        let size=0;const chunks=[];
        for await(const chunk of req){size+=chunk.length;if(size>2048)return reply(413,{error:'TOO_LARGE'});chunks.push(chunk);}
        try {
          const event=JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const ok=await analytics.collect(event,req.headers['user-agent']);
          return reply(ok?200:400,{ok});
        }catch{return reply(400,{error:'INVALID'});}
      }
      if (!reviewing && admin && await admin(req,res,path,{
        decoratePreview:async (html,articlePath,slug,previewLocale)=>{
          const design=newsroom?await newsroom.publicRecord('settings','site-design'):null;
          const theme=themeIds.includes(design?.payload?.theme)?design.payload.theme:'next-level';
          const menu=newsroom?(await newsroom.publicRecord('settings','site-menu'))?.payload??null:null;
          const query=new URLSearchParams({lang:previewLocale});
          const preview=decoratePublicPage(html,{path:articlePath,query,
            theme,siteMenu:menu,locale:previewLocale,reviewing:true,tracking:false});
          // Keep the language selector on the authenticated preview route.
          return preview.replace(/href="([^"]*)"/g,(match,href)=>{
            if(!href.startsWith(articlePath+'?'))return match;
            const query=new URLSearchParams(href.slice(articlePath.length+1).replaceAll('&amp;','&'));
            const lang=query.get('lang');
            return lang&&locales.includes(lang)?'href="/redacao/admin/preview/?slug='+encodeURIComponent(slug)+'&amp;lang='+encodeURIComponent(lang)+'"':match;
          });
        }
      })) return;
      if (!reviewing && await handleEditorialRequest(req,res,{pathname:path,editorial,enabled:qaWrites})) return;
      if (req.method!=='GET' && req.method!=='HEAD')
        return send(405,'text/plain; charset=utf-8','Método não permitido.',{Allow:'GET, HEAD'});
      if(newsroom&&!/^\/(redacao\/admin|api|assets|cms-media|wp-content|healthz|sitemap|robots|homologacao)(\/|\.|$)/.test(path)){
        const design=await newsroom.publicRecord('settings','site-design');
        if(themeIds.includes(design?.payload?.theme))siteTheme=design.payload.theme;
        siteMenu=(await newsroom.publicRecord('settings','site-menu'))?.payload??null;
      }
      // The review branch serves the complete trusted visual bundle.
      if (fullPreview && !newsroom && (path==='/' || path==='/homologacao/')) return send(503,'text/plain; charset=utf-8','CMS temporariamente indisponível.');
      if (fullPreview && newsroom && (path==='/' || path==='/homologacao/')) {
        const page=await fullPreviewHtml(newsroom,locale);
        const origin=!reviewing && path==='/' && newsroom && publicOrigin(publicSiteOrigin);
        return send(200,'text/html; charset=utf-8',origin?indexableHtml(page,origin,path):page,
          {'Content-Security-Policy':fullPreviewCsp,'X-Gameshow-Renderer':'full-preview',...(origin?{'X-Robots-Tag':'index, follow'}:{})});
      }
      if(path==='/assets/ds-catalog-preview'){
        const html=catalogPreview({component:url.searchParams.get('component'),mode:url.searchParams.get('mode'),gallery:url.searchParams.get('gallery')==='1'});
        res.writeHead(html?200:404,{...headers,'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
          'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'self'; object-src 'none'; base-uri 'none'"});
        return res.end(req.method==='HEAD'?undefined:html??'Componente não encontrado.');
      }
      if (fullPreview && path==='/assets/full-preview.css') {
        const route=url.searchParams.get('route')??'/';
        return send(200,'text/css; charset=utf-8',await fullPreviewCss(route));
      }
      const approvedAsset=fullPreview&&/^\/assets\/approved-(media|script)\/(\d+)(?:\.js)?$/.exec(path);
      if(approvedAsset){
        const asset=await previewAsset(approvedAsset[1],approvedAsset[2]);
        return asset?send(200,asset.type,asset.body):send(404,'text/plain','Arquivo não encontrado.');
      }
      if (path==='/healthz') return send(200,'application/json',JSON.stringify({status:'ok',renderer:'react-ssr',...(revision ? {revision} : {})}));
      const mediaPath=/^\/cms-media\/([a-f0-9]{64}\.(?:png|jpg|webp|avif))$/.exec(path);
      if(mediaPath&&mediaReader) {
        if(!['GET','HEAD'].includes(req.method))return send(405,'text/plain; charset=utf-8','Método não permitido.');
        const bytes=await mediaReader(mediaPath[1]);
        if(!bytes)return send(404,'text/plain; charset=utf-8','Arquivo não encontrado.');
        const type={png:'image/png',jpg:'image/jpeg',webp:'image/webp',avif:'image/avif'}[mediaPath[1].split('.').pop()];
        return send(200,type,bytes,{'Content-Length':String(bytes.length)});
      }
      const indexOrigin=!reviewing&&newsroom&&publicOrigin(publicSiteOrigin);
      if(indexOrigin&&path==='/sitemap.xml') {
        const paths=await newsroom.sitemapPaths();
        return send(200,'application/xml; charset=utf-8','<?xml version="1.0" encoding="UTF-8"?>'+
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+indexOrigin+p+'</loc></url>').join('')+'</urlset>',
          {'X-Robots-Tag':'index, follow'});
      }
      if(indexOrigin&&path==='/robots.txt')return send(200,'text/plain; charset=utf-8',
        'User-agent: *\nDisallow: /redacao/\nDisallow: /api/\nSitemap: '+indexOrigin+'/sitemap.xml\n',{'X-Robots-Tag':'index, follow'});
      if(fullPreview&&newsroom&&path==='/api/public/search'){
        const results=await searchResults(newsroom,url.searchParams,locale);
        return send(200,'application/json; charset=utf-8',JSON.stringify(results));
      }
      if(fullPreview&&newsroom&&path==='/busca/'){
        const html=await publicSearch(newsroom,url.searchParams,locale);
        return send(200,'text/html; charset=utf-8',await previewPublicShell(html,path),{'Content-Security-Policy':fullPreviewCsp});
      }
      if(fullPreview&&newsroom){
        const approved=await approvedPublicPage(newsroom,path,locale,url.searchParams);
        if(approved){
          const origin=indexOrigin;
          return send(200,'text/html; charset=utf-8',origin?indexableHtml(approved,origin,path):approved,
            {'Content-Security-Policy':fullPreviewCsp,'X-Gameshow-Renderer':'approved-preview',...(origin?{'X-Robots-Tag':'index, follow'}:{})});
        }
      }
      const cmsConsoleRoute=/^\/consoles\/(?:([a-z0-9-]+)\/(ficha\/)?)?$/.exec(path);
      if(newsroom&&cmsConsoleRoute&&cmsConsoleRoute[1]!=='creditos'){
        let items;
        if(cmsConsoleRoute[1]){
          const record=await newsroom.publicRecord('console',cmsConsoleRoute[1]);
          if(!record)return send(404,'text/plain; charset=utf-8','Página não encontrada.');
          const [current,records]=await Promise.all([cmsConsoleItems(newsroom,locale,[record]),newsroom.publicRecords('console')]);
          const navigationItems=records.map(r=>({id:r.slug,name:r.payload.title,maker:r.payload.maker??r.payload.manufacturer,
            kind:r.payload.kind,generation:r.payload.generation,year:r.payload.year,releaseDates:r.payload.releaseDates}));
          items=navigationItems.map(i=>i.id===current[0].id?current[0]:i);
          if(!items.some(i=>i.id===current[0].id))items.push(current[0]);
        } else items=await cmsConsoleItems(newsroom,locale);
        if(items.length){
          let page,detailItem,detailArticles,detailNavigation;
          if(!cmsConsoleRoute[1]){
            let filters;try{filters=parseConsoleQuery(url.searchParams);}catch{return send(400,'text/plain; charset=utf-8','Filtros inválidos.');}
            page=cmsConsoleCatalog(items,filters);
          }else{
            const item=items.find(x=>x.id===cmsConsoleRoute[1]);
            if(!item)return send(404,'text/plain; charset=utf-8','Página não encontrada.');
            detailItem=item;
            let articles=[];
            try { articles=await newsroom.publicConsoleArticles(item.id); }
            catch(error) { console.error('console-related lookup failed',error.code??error.name); }
            if(locale!=='pt-BR'){
              const translations=await localizedArticleMap(newsroom,locale);
              articles=(await Promise.all(articles.map(async a=>{
                const full=await newsroom.publicGet(a.slug);
                return full?localizeArticle(full,locale,translations):null;
              }))).filter(Boolean);
            }
            let navigation=null;
            try { navigation=await newsroom.publicRecord('settings','console-navigation'); }
            catch(error) { console.error('console navigation lookup failed',error.code??error.name); }
            detailArticles=articles;detailNavigation=navigation?.payload;
          }
          let presented;
          try {
            if(detailItem)page=cmsConsoleDetail(detailItem,path,detailArticles,items,url.searchParams,detailNavigation);
            const html=renderNewsroom(path,cmsConsoleMain(page.children),page.title,{description:page.description});
            presented=fullPreview?await previewPublicShell(html,path):html;
          } catch(error) {
            if(!detailItem)throw error;
            console.error('console rich rendering failed',detailItem.id,error.code??error.name,error.message);
            page=basicConsoleDetail(detailItem);
            const html=renderNewsroom(path,cmsConsoleMain(page.children),page.title,{description:page.description});
            presented=fullPreview?await previewPublicShell(html,path):html;
          }
          return send(200,'text/html; charset=utf-8',indexOrigin?indexableHtml(presented,indexOrigin,path):presented,indexOrigin?{'X-Robots-Tag':'index, follow'}:{});
        }
      }
      if(newsroom && (req.method==='GET'||req.method==='HEAD')) {
        const page=await renderNewsroomRoute(newsroom,path,{locale:locales.includes(url.searchParams.get('lang'))?url.searchParams.get('lang'):'pt-BR',searchParams:url.searchParams});
        if(page!==null){
          const presented=fullPreview?await previewPublicShell(page,path):page;
          return send(200,'text/html; charset=utf-8',indexOrigin?indexableHtml(presented,indexOrigin,path):presented,
            indexOrigin?{'X-Robots-Tag':'index, follow'}:{});
        }
      }
      if(newsroom||fullPreview) {
        const staticAsset=[nextLevelAssets,originalAssets].some(prefix=>path.startsWith(prefix));
        const systemPath=staticAsset||path==='/robots.txt'||path==='/review-preview/search.json'||redirects.has(path);
        if(!systemPath)return send(404,'text/plain; charset=utf-8','Página não encontrada.');
      }
      if (path==='/' && editorial) return send(200,'text/html; charset=utf-8',renderHome(await editorial.listPublished()));
      if (path==='/api/public/articles' && editorial) {
        const articles = await editorial.listPublished();
        return send(200,'application/json; charset=utf-8',JSON.stringify(articles));
      }
      if (path==='/robots.txt') return send(200,'text/plain; charset=utf-8','User-agent: *\nDisallow: /\n');
      if (path==='/review-preview/search.json') return send(200,'application/json',search);
      for (const prefix of [nextLevelAssets, originalAssets]) {
        if (path.startsWith(prefix)) {
          const name = path.slice(prefix.length);
          const asset = assets.get(name);
          if (asset) return send(200,mime[extname(name)],await readFile(asset));
        }
      }
      if (redirects.has(path)) return send(301,'text/plain; charset=utf-8','Página movida.',{Location:redirects.get(path)});
      if (path === '/noticias/' && editorial)
        return send(200,'text/html; charset=utf-8',renderPublishedNews(await editorial.listPublished()));
      if (path==='/consoles/') {
        let filters;
        try { filters=parseConsoleQuery(url.searchParams); }
        catch { return send(400,'text/plain; charset=utf-8','Filtros inválidos.'); }
        const rows=consoleLibrary ? await consoleLibrary.list(sqlConsoleFilters(filters)) : undefined;
        const consoleMedia=new Map((newsroom?await newsroom.publicRecords('media'):[])
          .filter(r=>r.payload?.assetType==='console-photo'&&r.payload?.consoleSlug)
          .map(r=>[r.payload.consoleSlug,r.payload]));
        const catalog=rows && {...rows,items:rows.items.map(row=>consoleTileFromSql({...row,asset_path:consoleMedia.get(row.slug)?.assetPath}))};
        return send(200,'text/html; charset=utf-8',renderConsoleCatalog(filters,catalog));
      }
      const libraryRoute=consoleLibrary && /^\/consoles\/([a-z0-9-]+)\/(ficha\/)?$/.exec(path);
      if (libraryRoute && libraryRoute[1]!=='creditos') {
        if(libraryRoute[1].length>120) return send(404,'text/plain; charset=utf-8','Página não encontrada.');
        const record=await consoleLibrary.get(libraryRoute[1]);
        if(!record) return send(404,'text/plain; charset=utf-8','Página não encontrada.');
        if(newsroom){
          const consoleMedia=(await newsroom.publicRecords('media')).filter(r=>r.payload?.assetType==='console-photo'&&r.payload?.consoleSlug===record.slug);
          const bySlot=new Map(consoleMedia.map(r=>[r.payload.slot??'main',r.payload]));
          record.images=record.images.map(image=>({...image,asset_path:bySlot.get(image.slot)?.assetPath??null,
            credit:bySlot.get(image.slot)?.credit??image.credit,license:bySlot.get(image.slot)?.license??image.license,
            source_url:bySlot.get(image.slot)?.sourceUrl??image.source_url}));
          if(record.images[0])record.asset_path=record.images.find(image=>image.slot==='main')?.asset_path??null;
        }
        const linked=!libraryRoute[2] && consoleArticles && consoleById.has(record.slug)
          ? await consoleArticles.listPublished(record.slug) : [];
        return send(200,'text/html; charset=utf-8',renderLibraryRecord(path,record,linked));

      }
      const consoleId=/^\/consoles\/([a-z0-9-]+)\/$/.exec(path)?.[1];
      if (consoleArticles && consoleById.has(consoleId)) {
        const selected=url.searchParams.getAll('pagina');
        if(selected.length>1 || (selected.length && !/^[1-9][0-9]{0,4}$/.test(selected[0])))
          return send(400,'text/plain; charset=utf-8','Página inválida.');
        const pageNumber=selected.length?Number(selected[0]):1;
        if(pageNumber>10000) return send(400,'text/plain; charset=utf-8','Página inválida.');
        const size=20;
        const results=await consoleArticles.listPublished(consoleId,{page:pageNumber,size,lookahead:true});
        if(pageNumber>1 && !results.length) return send(404,'text/plain; charset=utf-8','Página não encontrada.');
        return send(200,'text/html; charset=utf-8',
          renderConsolePublished(path,results.slice(0,size),{page:pageNumber,hasMore:results.length>size}));
      }
      const page = renderPreview(path);
      if (page!==null) return send(200,'text/html; charset=utf-8',page);
      const slug = /^\/noticias\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(path)?.[1];
      if (editorial && slug && slug.length <= 120) {
        const article = await editorial.getPublished(slug);
        if (article) return send(200,'text/html; charset=utf-8',renderPublishedArticle(article));
      }
      return send(404,'text/plain; charset=utf-8','Página não encontrada.');
    } catch (error) {
      console.error('Gameshow request failed',publicPath??url?.pathname,error.code??error.name,error.message);
      // Do not expose DB errors, paths, inputs or stack traces.
      if (!res.headersSent) send(503,'text/plain; charset=utf-8','Temporariamente indisponível.');
      else res.end();
    }
  });
}

