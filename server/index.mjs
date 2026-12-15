import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool } from 'mysql2/promise';
import { createEditorialService } from '../cms/editorial.mjs';
import { handleEditorialRequest } from '../cms/http.mjs';
import { nextLevelAssets, originalAssets, renderPreview, renderPublishedArticle, renderPublishedNews } from './presentation.mjs';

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

export function createGameshow({editorial=null,qaWrites=false,revision=null,admin=null}={}) {
  if (revision !== null && !/^[a-f0-9]{40}$/.test(revision)) throw Error('Revisão inválida');
  return createServer(async (req,res)=>{
    const send = (status,type,body,more={}) => {
      res.writeHead(status,{...headers,'Content-Type':type,'Cache-Control':'no-store',...more});
      res.end(req.method==='HEAD'?undefined:body);
    };
    try {
      const path = new URL(req.url,'http://gameshow.invalid').pathname;
      if (admin && await admin(req,res,path)) return;
      if (await handleEditorialRequest(req,res,{pathname:path,editorial,enabled:qaWrites})) return;
      if (req.method!=='GET' && req.method!=='HEAD')
        return send(405,'text/plain; charset=utf-8','Método não permitido.',{Allow:'GET, HEAD'});
      if (path==='/healthz') return send(200,'application/json',JSON.stringify({status:'ok',renderer:'react-ssr',...(revision ? {revision} : {})}));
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
      const page = renderPreview(path);
      if (page!==null) return send(200,'text/html; charset=utf-8',page);
      const slug = /^\/noticias\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(path)?.[1];
      if (editorial && slug && slug.length <= 120) {
        const article = await editorial.getPublished(slug);
        if (article) return send(200,'text/html; charset=utf-8',renderPublishedArticle(article));
      }
      return send(404,'text/plain; charset=utf-8','Página não encontrada.');
    } catch {
      // Do not expose DB errors, paths, inputs or stack traces.
      if (!res.headersSent) send(503,'text/plain; charset=utf-8','Temporariamente indisponível.');
      else res.end();
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1]) {
  const port=Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port)||port<1||port>65535) throw Error('PORT inválida');
  const mode = process.env.GAMESHOW_MODE ?? 'preview';
  if (!['preview','editorial'].includes(mode)) throw Error('GAMESHOW_MODE inválido');
  let pool, editorial;
  if (mode === 'editorial') {
    const required = ['GAMESHOW_DB_HOST','GAMESHOW_DB_NAME','GAMESHOW_DB_USER','GAMESHOW_DB_PASSWORD'];
    if (required.some(key=>!process.env[key])) throw Error('Configuração MySQL incompleta');
    const dbPort = Number(process.env.GAMESHOW_DB_PORT ?? 3306);
    if (!Number.isInteger(dbPort)||dbPort<1||dbPort>65535) throw Error('Porta MySQL inválida');
    pool = createPool({host:process.env.GAMESHOW_DB_HOST, port:dbPort, database:process.env.GAMESHOW_DB_NAME,
      user:process.env.GAMESHOW_DB_USER,password:process.env.GAMESHOW_DB_PASSWORD,connectionLimit:4,
      waitForConnections:true,queueLimit:12,connectTimeout:4000,timezone:'Z',dateStrings:true});
    editorial = createEditorialService(pool,{siteId:'gameshow'});
    try { await editorial.listPublished({size:1}); }
    catch { await pool.end().catch(()=>{});throw Error('MySQL ou esquema editorial indisponível'); }
  }
  // Admin is disabled in the deployed entry point. qaWrites is for local
  // integration tests, not a public environment-variable toggle.
  const server = createGameshow({editorial,revision:process.env.GAMESHOW_REVISION ?? null});
  server.listen(port,process.env.HOST ?? (process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1'),
    ()=>console.log('Gameshow SSR ready'));
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(()=>pool?.end()));
}
