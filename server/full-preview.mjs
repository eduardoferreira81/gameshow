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
  const key='const {pages,styles,scripts,assets,searchIndex}=';
  const start=html.indexOf(key)+key.length,end=html.indexOf(';(function boot',start);
  const home=JSON.parse(html.slice(start,end)).pages['/'];
  const body=home.body.replace(/<main\b[\s\S]*?<\/main>/,()=>main)
    .replaceAll('href="/plataformas/"','href="/consoles/"');
  return '<!doctype html><html lang="pt-BR" data-direction="next-level" data-default-theme="dark">'+
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>Gameshow</title><script src="/assets/next-level/theme.js"></script>'+
    '<link rel="stylesheet" href="/assets/full-preview.css"></head><body class="'+home.bodyClass+'">'+body+
    '<script defer src="/assets/next-level/select.js"></script></body></html>';
}
export const fullPreviewCsp="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-ancestors 'self'";
