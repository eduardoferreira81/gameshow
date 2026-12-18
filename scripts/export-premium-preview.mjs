// Export a portable, read-only visual preview from the actual SSR components.
// No production database, credentials or deployment is used.
import {createGameshow} from '../server/app.mjs';
import {collectionArticles,editorialMedia,critics} from '../cms/editorial-collection.mjs';
import {writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
const media=new Map(editorialMedia.map(m=>[m.slug,m]));
const articles=collectionArticles.map(a=>({...a,content_type:a.type,fact_state:a.factState,
 published_at:'2026-12-18T12:00:00Z',updated_at:'2026-12-18T12:00:00Z'}));
articles.sort((a,b)=>Number(b.slug==='factorio-automacao')-Number(a.slug==='factorio-automacao'));
const records={media:editorialMedia,profile:critics,release:[{slug:'mega-man-dual-override',payload:{title:'Mega Man: Dual Override',date:'2027-04-23',platforms:['Nintendo Switch 2','Nintendo Switch','PS5','PS4','Xbox Series X|S','Xbox One','PC']}}],event:[]};
const newsroom={
 publicList:async type=>(type?articles.filter(a=>a.content_type===type):articles).map(a=>({...a,media:media.get(a.metadata.media)?.payload??null})),
 publicGet:async slug=>articles.find(a=>a.slug===slug)??null,
 publicRecords:async kind=>records[kind]??[],
 publicRecord:async(kind,slug)=>(records[kind]??[]).find(r=>r.slug===slug)??null,
 publicProfileArticles:async slug=>articles.filter(a=>a.metadata.profile===slug)
};
const server=createGameshow({newsroom});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const routes=['/','/busca/','/noticias/','/reviews/','/analises/','/guias/','/hardware/','/retro-lab/','/lancamentos/','/equipe/','/consoles/',
 ...articles.map(a=>'/materias/'+a.slug+'/'),...critics.map(c=>'/equipe/'+c.slug+'/'),
 '/consoles/sega-saturn/ficha/','/consoles/nintendo-64/ficha/'];
const types={'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
const cache=new Map(),styles={},scripts={},pages={};
async function data(path,base=origin+'/'){
 const url=new URL(path,base);
 if(url.origin!==origin)return path;
 if(cache.has(url.href))return cache.get(url.href);
 const res=await fetch(url);if(!res.ok)throw Error('Asset '+url.pathname+' '+res.status);
 const b=Buffer.from(await res.arrayBuffer());
 const out='data:'+(types[extname(url.pathname)]??'application/octet-stream')+';base64,'+b.toString('base64');
 cache.set(url.href,out);return out;
}
async function css(path){
 if(styles[path])return;
 let s=await (await fetch(new URL(path,origin))).text();
 const matches=[...s.matchAll(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/g)];
 for(const m of matches)if(!m[2].startsWith('data:')&&!m[2].startsWith('#'))
  s=s.replace(m[0],'url("'+await data(m[2],new URL(path,origin).href)+'")');
 styles[path]=s;
}
try{
 for(const route of routes){
  const res=await fetch(origin+route);if(!res.ok)continue;
  let html=await res.text();if(!html.includes('<body'))continue;
  const sheets=[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map(m=>m[1]);
  for(const sheet of sheets)await css(sheet);
  const js=[...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g)].map(m=>m[1]);
  for(const src of js)if(!scripts[src])scripts[src]=await (await fetch(origin+src)).text();
  let body=html.match(/<body[^>]*>([\s\S]*?)<\/body>/)?.[1]??'';
  const bodyClass=html.match(/<body[^>]*class="([^"]*)"/)?.[1]??'';
  body=body.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'').replace(/\s+srcSet="[^"]*"/gi,'');
  for(const m of [...body.matchAll(/\s(src|poster)="(\/[^"]+)"/g)])
   body=body.replace(m[0],' '+m[1]+'="'+await data(m[2])+'"');
  pages[route]={body,bodyClass,sheets,js};
 }

 const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 function boot(){
  const frame=document.getElementById('view'),notice=document.getElementById('notice');
  const close='<'+ '/script>';
  const esc=s=>s.replace(/<\/script/gi,'<\\/script');
  function show(path){
   const [route,query]=path.split('?');
   if(!pages[route]){notice.textContent='Esta rota não está incluída na prévia offline.';notice.style.display='block';setTimeout(()=>notice.style.display='none',2500);return}
   const p=pages[route],theme=scripts[p.js.find(s=>s.endsWith('/theme.js'))]??'';
   const css=p.sheets.map(s=>'<style>'+styles[s]+'</style>').join('');
   const js=p.js.filter(s=>!s.endsWith('/theme.js')).map(s=>'<script>'+esc(scripts[s])+close).join('');
   let body=p.body;
   if(route==='/busca/'&&query){
    const q=new URLSearchParams(query).get('q')??'';
    const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const hits=q.trim()?searchIndex.filter(x=>norm(x.title).includes(norm(q.trim()))):[];
    const results='<div class="ds-search-results"><h2>'+hits.length+' resultados</h2><ul class="ds-record-list">'+hits.map(x=>'<li><a href="'+escape(x.href)+'">'+escape(x.title)+'</a></li>').join('')+'</ul></div>';
    body=body.replace('<p>Digite um termo para pesquisar no acervo.</p>',results).replace(/value="[^"]*"/,'value="'+escape(q)+'"');
   }
   const nav="document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const href=a.getAttribute('href');if(href.startsWith('/')){e.preventDefault();parent.postMessage({gsPreview:href},'*')}});document.addEventListener('submit',e=>{e.preventDefault();const action=e.target.getAttribute('action');if(action){const q=new FormData(e.target).get('q');parent.postMessage({gsPreview:action+(q?'?q='+encodeURIComponent(q):'')},'*')}});";
   frame.srcdoc='<!doctype html><html lang="pt-BR" data-direction="next-level"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script>'+esc(theme)+close+css+'</head><body class="'+p.bodyClass+'">'+body+js+'<script>'+nav+close+'</body></html>';
  }
  addEventListener('message',e=>{if(e.source===frame.contentWindow&&typeof e.data?.gsPreview==='string'){const path=e.data.gsPreview;if(pages[path.split('?')[0]]){location.hash=encodeURIComponent(path)}else show(path)}});
  addEventListener('hashchange',()=>show(decodeURIComponent(location.hash.slice(1))||'/'));
  show(decodeURIComponent(location.hash.slice(1))||'/');
 }
 const output='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gameshow · Prévia premium</title>'+
 '<style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block}body{background:#10162b}#notice{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);background:#18213d;color:white;padding:10px 16px;border-radius:8px;font:14px system-ui;display:none}</style>'+
 '<iframe title="Prévia Gameshow" id="view"></iframe><div id="notice" role="status"></div><script>const {pages,styles,scripts,searchIndex}='+safe({pages,styles,scripts,searchIndex:[...articles.map(a=>({title:a.title,href:'/materias/'+a.slug+'/',kind: a.content_type})),...critics.map(c=>({title:c.payload.title,href:'/equipe/'+c.slug+'/',kind:'Equipe'}))]})+';('+boot.toString()+')();<'+ '/script></html>';
 await writeFile(process.argv[2]??'Gameshow-previa-premium.html',output);
 console.log('Exported '+Object.keys(pages).length+' routes');
}finally{server.close()}
