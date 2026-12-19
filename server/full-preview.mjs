import { readFile } from 'node:fs/promises';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { approvedHome, approvedDirectory, approvedCalendar, approvedConsoleDirectory } from './approved-home.mjs';
import { calendarRecords } from '../cms/newsroom-routes.mjs';
import { isCatalogImage } from '../cms/console-seed.mjs';
import { safeMediaPath } from '../design-system/article-media.mjs';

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
  return p.sheets.map(s=>b.styles[s]??'').join('\n');
}
export async function previewAsset(kind,index) {
  const b=await previewBundle();
  if(kind==='media'){
    const data=b.assets[Number(index)],m=typeof data==='string'&&/^data:(image\/(?:webp|png|jpeg|svg\+xml|gif));base64,([A-Za-z0-9+/=]+)$/.exec(data);
    return m?{type:m[1],body:Buffer.from(m[2],'base64')}:null;
  }
  const key=Object.keys(b.scripts)[Number(index)];
  return key?{type:'text/javascript; charset=utf-8',body:b.scripts[key]}:null;
}
function normalize(body,route){
  return body.replace(/__GS_ASSET_(\d+)__/g,(_,i)=>'/assets/approved-media/'+i)
    .replace(/href="\/plataformas\//g,'href="/consoles/')
    .replace(/(<a\b[^>]*class="ds-nav-link"[^>]*?) aria-current="page"/g,'$1')
    .replace(/(<a\b[^>]*href="([^"]+)"[^>]*class="ds-nav-link"[^>]*)(>)/g,(m,a,href,end)=>a+(href===route&&route!=='/'?' aria-current="page"':'')+end);
}
function documentFor(b,page,body,route){
  const scripts=page.js.map(k=>Object.keys(b.scripts).indexOf(k)).filter(i=>i>=0);
  const theme=scripts.shift();
  return '<!doctype html><html lang="pt-BR" data-direction="next-level" data-default-theme="dark"><head>'+
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Gameshow</title><script src="/assets/approved-script/'+theme+'.js"></script>'+
    '<link rel="stylesheet" href="/assets/full-preview.css?route='+encodeURIComponent(route)+'"></head>'+
    '<body class="'+page.bodyClass+'">'+normalize(body,route)+
    scripts.map(i=>'<script defer src="/assets/approved-script/'+i+'.js"></script>').join('')+'</body></html>';
}
export async function fullPreviewHtml(newsroom=null) {
  const b=await previewBundle();
  if(!newsroom)return b.html;
  const [articles,curation,media,releases,consoles]=await Promise.all([
    newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('media'),
    calendarRecords(newsroom),newsroom.publicRecords('console')]);
  const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
  const page=b.pages['/'];
  const body=approvedHome(page.body,{articles:articles.map(a=>({...a,media:assets.get(a.metadata?.media)})),
    curation,releases,consoles:consoles.map(r=>({...r,payload:{...r.payload,coverPath:safeMediaPath(assets.get(r.payload.imageMedia)?.assetPath)??(isCatalogImage(r.payload.image?.path)?r.payload.image.path:null)}}))});
  return documentFor(b,page,body,'/');
}
export async function approvedPublicPage(newsroom,route) {
  const types={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro'};
  const b=await previewBundle(),page=b.pages[route];
  if(!page)return null;
  let body;
  if(types[route]){
    const [articles,media]=await Promise.all([newsroom.publicList(types[route]),newsroom.publicRecords('media')]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    body=approvedDirectory(page.body,articles.map(a=>({...a,media:assets.get(a.metadata?.media)})));
  } else if(route==='/lancamentos/')body=approvedCalendar(page.body,await calendarRecords(newsroom));
  else if(route==='/consoles/'){
    const [records,media]=await Promise.all([newsroom.publicRecords('console'),newsroom.publicRecords('media')]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    body=approvedConsoleDirectory(page.body,records.map(r=>({...r,payload:{...r.payload,coverPath:safeMediaPath(assets.get(r.payload.imageMedia)?.assetPath)??(isCatalogImage(r.payload.image?.path)?r.payload.image.path:null)}})));
  }
  return body?documentFor(b,page,body,route):null;
}
// Keep the approved site chrome and styles on CMS-rendered public pages.
export async function previewPublicShell(html,route){
  const b=await previewBundle(),page=b.pages[route]??(route.startsWith('/materias/')?b.pages['/materias/factorio-automacao/']:b.pages['/']);
  const main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  if(!main)return html;
  const body=b.pages['/'].body.replace(/<main\b[\s\S]*?<\/main>/,()=>main);
  const result=documentFor(b,page,body,route);
  const title=html.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  return title?result.replace('<title>Gameshow</title>','<title>'+title+'</title>'):result;
}
export const fullPreviewCsp="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'self'";
