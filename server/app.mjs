import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { consoleTileFromSql } from './console-presentation.mjs';
import { parseConsoleQuery, sqlConsoleFilters } from '../catalog/console-query.mjs';
import { consoleById } from '../catalog/consoles.mjs';
import { handleEditorialRequest } from '../cms/http.mjs';
import { nextLevelAssets, originalAssets, renderPreview, renderPublishedArticle, renderPublishedNews, renderConsolePublished, renderConsoleCatalog, renderLibraryRecord } from './presentation.mjs';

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
const redirects = new Map([['/personagens/','/redacao/'],['/materias/lia-vetor/','/redacao/lia-vetor/'],['/materias/caio-bit/','/redacao/caio-bit/']]);
const headers = {'X-Robots-Tag':'noindex, nofollow, noarchive',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin',
  'X-Gameshow-Renderer':'react-ssr',
  'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'"};

export function createGameshow({editorial=null,qaWrites=false,revision=null,admin=null,consoleArticles=null,consoleLibrary=null,media=null,navigation=null,ready=()=>true}={}) {
  if (revision !== null && !/^[a-f0-9]{40}$/.test(revision)) throw Error('Revisão inválida');
  return createServer(async (req,res)=>{
    const send = (status,type,body,more={}) => {
      res.writeHead(status,{...headers,'Content-Type':type,'Cache-Control':'no-store',...more});
      res.end(req.method==='HEAD'?undefined:body);
    };
    try {
      const url = new URL(req.url,'http://gameshow.invalid');
      const path = url.pathname;
      if (!ready()) {
        if(path==='/healthz'&&(req.method==='GET'||req.method==='HEAD'))
          return send(503,'application/json',JSON.stringify({status:'unavailable',renderer:'react-ssr',...(revision ? {revision} : {})}),{'Retry-After':'10'});
        if(path==='/robots.txt'&&(req.method==='GET'||req.method==='HEAD'))
          return send(200,'text/plain; charset=utf-8','User-agent: *\nDisallow: /\n');
        return send(503,'text/plain; charset=utf-8','Redação temporariamente indisponível.',{'Retry-After':'10'});
      }
      if (admin && await admin(req,res,path)) return;
      if (await handleEditorialRequest(req,res,{pathname:path,editorial,enabled:qaWrites})) return;
      if (req.method!=='GET' && req.method!=='HEAD')
        return send(405,'text/plain; charset=utf-8','Método não permitido.',{Allow:'GET, HEAD'});
      if (path==='/healthz') return send(200,'application/json',JSON.stringify({status:'ok',renderer:'react-ssr',...(revision ? {revision} : {})}));
      const mediaMatch=media&&/^\/midia\/([a-f0-9]{32})\/(full|thumb)\.webp$/u.exec(path);
      if(mediaMatch){
        const image=await media.getPublished(mediaMatch[1],mediaMatch[2]);
        if(image)return send(200,image.contentType,image.bytes,{'Content-Length':image.bytes.length});
        return send(404,'text/plain; charset=utf-8','Imagem não encontrada.');
      }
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
      const menu=navigation?await navigation.publicSections():null;
      if (path === '/noticias/' && editorial)
        return send(200,'text/html; charset=utf-8',renderPublishedNews(await editorial.listPublished(),menu));
      if (path==='/consoles/') {
        let filters;
        try { filters=parseConsoleQuery(url.searchParams); }
        catch { return send(400,'text/plain; charset=utf-8','Filtros inválidos.'); }
        const rows=consoleLibrary ? await consoleLibrary.list(sqlConsoleFilters(filters)) : undefined;
        const catalog=rows && {...rows,items:rows.items.map(consoleTileFromSql)};
        return send(200,'text/html; charset=utf-8',renderConsoleCatalog(filters,catalog,menu));
      }
      const libraryRoute=consoleLibrary && /^\/consoles\/([a-z0-9-]+)\/(ficha\/)?$/.exec(path);
      if (libraryRoute && libraryRoute[1]!=='creditos') {
        if(libraryRoute[1].length>120) return send(404,'text/plain; charset=utf-8','Página não encontrada.');
        const record=await consoleLibrary.get(libraryRoute[1]);
        if(!record) return send(404,'text/plain; charset=utf-8','Página não encontrada.');
        const linked=!libraryRoute[2] && consoleArticles && consoleById.has(record.slug)
          ? await consoleArticles.listPublished(record.slug) : [];
        return send(200,'text/html; charset=utf-8',renderLibraryRecord(path,record,linked,menu));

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
          renderConsolePublished(path,results.slice(0,size),{page:pageNumber,hasMore:results.length>size},menu));
      }
      const page = renderPreview(path,menu);
      if (page!==null) return send(200,'text/html; charset=utf-8',page);
      const slug = /^\/noticias\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(path)?.[1];
      if (editorial && slug && slug.length <= 120) {
        const article = await editorial.getPublished(slug);
        if (article) {
          const cover=media?await media.getPublishedCover(slug,article.publicRevision??null):null;
          return send(200,'text/html; charset=utf-8',renderPublishedArticle({...article,cover},menu));
        }
      }
      return send(404,'text/plain; charset=utf-8','Página não encontrada.');
    } catch {
      // Do not expose DB errors, paths, inputs or stack traces.
      if (!res.headersSent) send(503,'text/plain; charset=utf-8','Temporariamente indisponível.');
      else res.end();
    }
  });
}
