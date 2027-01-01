import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameshow } from './app.mjs';
import { consoleSeed } from '../cms/console-seed.mjs';
import { htmlToDOM } from 'html-react-parser';
import { previewBundle } from './full-preview.mjs';
import { approvedConsoleDirectory } from './approved-home.mjs';

const plain=s=>htmlToDOM(s).map(function read(n){return n.type==='text'?n.data:(n.children??[]).map(read).join('')}).join('');
const article=(slug,type,title)=>({slug,title,summary:'Resumo '+title,body:'Primeiro parágrafo.\nSegundo parágrafo.',
  content_type:type,fact_state:'confirmed',published_at:'2026-12-18T12:00:00Z',
  metadata:{platforms:[],sources:[],score:null}});
const articles=[article('materia-nova','analysis','Título <novo>'),article('noticia-nova','news','Notícia nova'),
  article('guia-novo','guide','Guia novo'),article('retro-novo','retro','Retro novo')];
const records={console:consoleSeed(),release:[{slug:'lancamento',payload:{title:'Jogo novo',date:'2027-04-23',platforms:['PS5','Nintendo Switch 2']}}]};
const newsroom={
  publicList:async type=>type?articles.filter(a=>a.content_type===type):articles,
  publicRecord:async()=>null,publicRecords:async kind=>records[kind]??[],
  publicCalendar:async()=>[{slug:'release-from-article',payload:{title:'Lançamento da matéria',date:'2027-01-03',articleSlug:'noticia-nova',platforms:['PC']}}],publicGet:async slug=>articles.find(a=>a.slug===slug)
};
test('approved console filters place hybrids with mesa and handhelds with portatil',async()=>{
 const bundle=await previewBundle();
 const records=consoleSeed().map(r=>({...r,payload:{...r.payload,coverPath:r.payload.image.path}}));
 const html=approvedConsoleDirectory(bundle.pages['/plataformas/'].body,records);
 const root=htmlToDOM(html).find(n=>n.name==='main');
 function collect(n,predicate){return [...(predicate(n)?[n]:[]),...(n.children??[]).flatMap(c=>collect(c,predicate))]}
 const sections=collect(root,n=>n.attribs?.['data-console-type']==='portatil');
 assert.ok(sections.length);
 for(const section of sections){
   const links=collect(section,n=>n.name==='a').map(n=>n.attribs.href);
   for(const slug of ['game-boy','nintendo-ds','nintendo-3ds','psp'])
     assert.ok(links.some(h=>h.includes('/plataformas/'+slug+'/')),slug);
 }
 const desktop=collect(root,n=>n.attribs?.['data-console-type']==='mesa');
 for(const slug of ['nintendo-switch','nintendo-switch-2'])
   assert.ok(desktop.some(section=>collect(section,n=>n.name==='a').some(n=>n.attribs.href.includes('/plataformas/'+slug+'/'))),slug);

});
test('every preview console has an importable CMS record and local image',async()=>{
 const bundle=await previewBundle();
 const expected=Object.keys(bundle.pages).flatMap(path=>{
   const parts=path.split('/');
   return parts.length===5&&parts[1]==='plataformas'&&parts[3]==='ficha'?[parts[2]]:[];
 });
 const records=consoleSeed();
 assert.deepEqual(records.map(r=>r.slug).sort(),expected.sort());
 const {access}=await import('node:fs/promises');
 for(const {slug,payload:p} of records){
   assert.ok(p.history.length&&p.specs.length&&p.games.length&&p.sources.length,slug);
   assert.ok(p.image.credit&&p.image.license&&p.image.source,slug);
   await access(new URL('../wp-content/themes/gameshow/design-system/media/'+p.image.path.split('/').at(-1),import.meta.url));
 }
});
test('production uses approved preview structures with live CMS data',async t=>{
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const home=await (await fetch(base+'/')).text();
 for(const token of ['home-hero__eyebrow','data-content-type="analysis"','ds-card-surface--item','home-guides','ds-console-showcase'])
   assert.ok(home.includes(token),token);
 assert.ok(plain(home).includes('Título <novo>'));assert.ok(home.includes('/materias/materia-nova/'));assert.ok(plain(home).includes('Lançamento da matéria'));
 assert.ok(!home.includes('__GS_ASSET_'));
 const releaseCards=home.match(/<ol[^>]*class="[^"]*ds-calendar-list[^"]*"[^>]*>[\s\S]*?<\/ol>/)?.[0];
 assert.ok(releaseCards);assert.doesNotMatch(releaseCards,/Nintendo Switch 2|PS5|>PC</);
 assert.match(releaseCards,/home-release-art/);
 assert.ok(home.includes(consoleSeed().find(r=>r.slug==='nintendo-switch-2').payload.image.path));
 const directory=await (await fetch(base+'/noticias/')).text();
 assert.ok(directory.includes('gs-directory-head'));assert.ok(plain(directory).includes('Notícia nova'));
 const calendar=await (await fetch(base+'/lancamentos/')).text();
 assert.ok(!calendar.includes('ds-calendar-release__platforms'));assert.ok(calendar.includes('ABR 2027'));assert.ok(plain(calendar).includes('Lançamento da matéria'));assert.ok(calendar.includes('/materias/noticia-nova/'));
 const consoles=await (await fetch(base+'/plataformas/')).text();
 assert.ok(consoles.includes('console-browse'));assert.ok(plain(consoles).includes('Nintendo Switch'));
 assert.ok(!consoles.includes('__GS_ASSET_'));
 const story=await (await fetch(base+'/materias/materia-nova/')).text();
 assert.ok(story.includes('ds-article-head'));assert.ok(story.includes('reading-layout'));
 const bundle=await previewBundle();
 const css=await (await fetch(base+'/assets/full-preview.css?route=%2F')).text();
 assert.ok(css.includes('.home-hero'));assert.ok(bundle.pages['/'].sheets.length>1);
 const asset=await fetch(base+'/assets/approved-media/0');assert.equal(asset.status,200);
});
