import { readFile } from 'node:fs/promises';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { renderToStaticMarkup } from 'react-dom/server';
import { newsroomHome } from './newsroom-public.mjs';
import { calendarRecords } from '../cms/newsroom-routes.mjs';

const unpack=promisify(gunzip);
let cached,css;
function template() {
  cached??=readFile(new URL('../preview/full-preview.html.gz',import.meta.url)).then(bytes=>unpack(bytes)).then(b=>b.toString('utf8'));
  return cached;
}
export async function fullPreviewCss() {
  if(css)return css;
  const html=await template(),key='const {pages,styles,scripts,assets,searchIndex}=';
  const start=html.indexOf(key)+key.length,end=html.indexOf(';(function boot',start);
  css=Object.values(JSON.parse(html.slice(start,end)).styles).join('\n');
  return css;
}
export async function fullPreviewHtml(newsroom=null) {
  const html=await template();
  if(!newsroom)return html;
  const [articles,curation,events,media,releases,profiles]=await Promise.all([
    newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('event'),
    newsroom.publicRecords('media'),calendarRecords(newsroom),newsroom.publicRecords('profile')]);
  const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
  const main=renderToStaticMarkup(newsroomHome(articles.map(a=>({...a,media:assets.get(a.metadata.media)??null})),
    curation,events,{releases,profiles}));
  const json=JSON.stringify(main).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  return html.replace('<script>const {pages,styles,scripts,assets,searchIndex}=',()=>
      '<script>window.__GS_LIVE_HOME__='+json+';</script><script>const {pages,styles,scripts,assets,searchIndex}=')
    .replace("if(route==='/busca/'&&query){","if(route==='/' && window.__GS_LIVE_HOME__){body=body.replace(/<main\\b[\\s\\S]*?<\\/main>/,()=>window.__GS_LIVE_HOME__); }\n   if(route==='/busca/'&&query){")
    .replace("parent.postMessage({gsPreview:href},'*')","parent.location.href=href.replace('/plataformas/','/consoles/')")
    .replace("parent.postMessage({gsPreview:action+(params.size?'?'+params:'')},'*')","parent.location.href=action+(params.size?'?'+params:'')");
}
export const fullPreviewCsp="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'";
