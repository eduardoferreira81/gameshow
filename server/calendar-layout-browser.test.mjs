import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {access} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {createGameshow} from './app.mjs';

let executablePath=process.env.CHROMIUM_PATH||chromium.executablePath();
try{await access(executablePath);}catch{executablePath='';}
test('published calendar and news covers fit mobile and desktop in both themes',{skip:!executablePath},async t=>{
 const media={slug:'test-cover',payload:{assetPath:'/assets/next-level/media/game-0ad.webp',alt:'Capa de teste',verified:true,proof:'https://example.test/license',license:'test'}};
 const articles=[{slug:'noticia-teste',title:'Notícia de teste',summary:'Resumo da matéria.',body:'Texto.',content_type:'news',fact_state:'confirmed',published_at:'2026-12-25T12:00:00Z',metadata:{media:media.slug,platforms:[],sources:[],score:null}}];
 articles.push({...articles[0],slug:'noticia-segunda',title:'Segunda notícia'});
 const releases=[{slug:'jogo-teste',payload:{title:'Jogo de teste com título longo',date:'2027-01-23',articleSlug:articles[0].slug,imageMedia:media.slug,platforms:['PLATAFORMA DE TESTE']}},
  {slug:'sem-imagem',payload:{title:'Jogo sem imagem',date:'2027-02-24',platforms:['PLATAFORMA DE TESTE'],status:'rumor'}}];
 const newsroom={publicList:async type=>type?articles.filter(a=>a.content_type===type):articles,
  publicRecord:async()=>null,publicRecords:async kind=>kind==='media'?[media]:[],publicCalendar:async()=>releases,publicGet:async slug=>articles.find(a=>a.slug===slug)};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});
 t.after(()=>browser.close());
 for(const width of [320,360,390,1280])for(const colorScheme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme});
  try{
   await page.goto(base+'/');
   const rows=page.locator('.ds-calendar-list .ds-home-release-compact');
   assert.equal(await rows.count(),2);assert.doesNotMatch(await rows.first().innerText(),/PLATAFORMA DE TESTE/);
   assert.match(await rows.last().innerText(),/Rumor/);
   const art=rows.first().locator('.home-release-art');
   const thumbnail=await art.boundingBox();assert.ok(thumbnail?.width>=64,'thumbnail '+width);
   const date=await rows.first().locator('time').boundingBox();
   assert.ok(Math.abs(date.height-thumbnail.height)<1,'date and thumbnail heights '+width);
   assert.ok(Math.abs(date.y-thumbnail.y)<1,'date and thumbnail top edges '+width);
   assert.ok(await rows.first().locator('time small').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'date label fits '+width);
   assert.equal(await art.locator('img').count(),1);
   assert.equal(await rows.last().locator('.home-release-art img').count(),0);
   const cover=page.locator('.home-news-cards .ds-card__media').first();
   const box=await cover.boundingBox(),image=await cover.locator('img').boundingBox();
   assert.ok(box&&image&&Math.abs(box.width-image.width)<2);
   assert.equal(await cover.locator('img').evaluate(e=>getComputedStyle(e).objectFit),'cover');
   assert.ok(Math.abs(box.width/box.height-16/9)<.03,'cover ratio '+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home overflow '+width);
   await page.goto(base+'/lancamentos/');
   const list=page.locator('.ds-release-grid .ds-calendar-release');
   assert.equal(await list.count(),2);
   assert.equal(await list.locator('.ds-calendar-release__platforms').count(),0);
   assert.equal(await list.first().locator('.ds-calendar-release__art img').count(),1);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'calendar overflow '+width);
  }finally{await page.close()}
 }
});
