import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlToDOM} from 'html-react-parser';
import {fullPreviewHtml} from './full-preview.mjs';
import {presentSite,themeIds} from './site-presentation.mjs';
import {createGameshow} from './app.mjs';
import menu from '../wp-content/themes/gameshow/design-system/site-menu.js';
const fake={publicList:async()=>[],publicRecords:async()=>[],publicRecord:async()=>null,publicCalendar:async()=>[]};
const all=(n,p)=>[...(p(n)?[n]:[]),...(n.children??[]).flatMap(c=>all(c,p))];
const text=n=>n.type==='text'?n.data:(n.children??[]).map(text).join('');
const dom=s=>({children:htmlToDOM(s)});
const links=n=>all(n,e=>e.name==='a'&&e.attribs?.['data-gs-menu-item']).map(e=>[e.attribs['data-gs-menu-item'],text(e),e.attribs.href]);
const custom=()=>{
 const data=menu.defaults();
 data.header[0].labels={'pt-BR':'Últimas','en':'Latest & more','es':'Actualidad'};
 data.header[1].enabled=false;
 data.header.unshift(data.header.splice(data.header.findIndex(i=>i.id==='consoles'),1)[0]);
 data.header.push({id:'history',href:'/plataformas/sega-saturn/ficha/',labels:{'pt-BR':'História','en':'History','es':'Historia'},enabled:true,parent:'consoles'});
 data.footer.find(i=>i.id==='consoles').enabled=false;
 data.footer.find(i=>i.id==='noticias').labels.en='Editorial news';
 return data;
};
test('menu validates localized labels, visibility, URL safety, IDs and single-level hierarchy',()=>{
 assert.ok(menu.valid(menu.defaults()));assert.ok(menu.valid(custom()));
 for(const bad of ['javascript:alert(1)','//evil.test/','/\\evil.test/','/%2fexample.com','https://user:pass@example.com','/redacao/admin/','/../api/'])assert.equal(menu.safeHref(bad),false,bad);
 assert.ok(menu.safeHref('https://example.org/'));assert.ok(menu.safeHref('/plataformas/?tipo=home'));
 const data=custom();data.header[0].parent='history';assert.equal(menu.valid(data),false);
 const duplicate=menu.defaults();duplicate.header.push(duplicate.header[0]);assert.equal(menu.valid(duplicate),false);
 const hidden=custom();hidden.header[0].enabled=false;assert.ok(menu.visible(hidden.header).every(i=>i.id!=='history'&&i.id!=='consoles'));
});
test('every theme uses the same saved header and independent footer; translations and escaping are preserved',async()=>{
 const source=await fullPreviewHtml(fake);const settings=custom();
 for(const theme of themeIds)for(const locale of ['pt-BR','en','es']){
  const html=presentSite(source,{path:'/',query:new URLSearchParams({lang:locale,'tema-preview':theme}),siteMenu:settings});
  const root=dom(html),head=all(root,n=>n.name==='header'&&n.attribs?.id==='topo')[0],footer=all(root,n=>n.name==='footer')[0];
  assert.ok(head&&footer,theme);
  const h=links(head),f=links(footer);
  assert.equal(h[0][0],'consoles',theme);assert.ok(h.every(i=>i[0]!=='reviews'),theme);
  assert.ok(h.some(i=>i[0]==='history'),theme);assert.ok(all(head,n=>n.name==='details'&&n.attribs?.['data-gs-menu-group']==='consoles').length,theme);
  assert.ok(h.some(i=>i[0]==='noticias'&&i[1]===settings.header.find(x=>x.id==='noticias').labels[locale]),theme);
  assert.ok(f.some(i=>i[0]==='reviews'),theme);assert.ok(f.every(i=>i[0]!=='consoles'),theme);
  assert.ok(f.some(i=>i[0]==='noticias'&&i[1]===settings.footer.find(x=>x.id==='noticias').labels[locale]),theme);
  assert.ok(h.every(i=>i[2].includes('tema-preview='+theme)),theme);
 }
 const unsafe=custom();unsafe.header[0].labels['pt-BR']='<img src=x onerror=alert(1)>';
 const html=presentSite(source,{path:'/',query:new URLSearchParams(),siteMenu:unsafe});
 assert.doesNotMatch(html,/<img src=x onerror=/);
});
test('public pages read the published menu live and hiding links does not remove routes',async()=>{
 let record=null;
 const newsroom={...fake,publicRecord:async(kind,key)=>kind==='settings'&&key==='site-menu'?record:null};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const before=await(await fetch(base+'/')).text();assert.match(before,/data-gs-menu-item="reviews"/);
  record={payload:custom()};
  for(const path of ['/','/noticias/','/redacao/','/plataformas/']){
   const res=await fetch(base+path+'?lang=en');assert.equal(res.status,200,path);
   const root=dom(await res.text()),head=all(root,n=>n.name==='header'&&n.attribs?.id==='topo')[0];
   assert.ok(links(head).every(i=>i[0]!=='reviews'),path);
  }
  assert.equal((await fetch(base+'/reviews/')).status,200);
 }finally{server.close();}
});
