import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {access,mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import axe from 'axe-core';
import {createGameshow} from './app.mjs';
import {consoleSeed} from '../cms/console-seed.mjs';
let executablePath=process.env.CHROMIUM_PATH||chromium.executablePath();
try{await access(executablePath);}catch{executablePath='';}
const media={slug:'fixture-cover',payload:{assetPath:'/assets/next-level/media/game-0ad.webp',alt:'Capa da matéria de teste',verified:true,proof:'https://example.test/license',license:'test',credit:'Crédito de teste',sourceUrl:'https://example.test/source'}};
const articles=Array.from({length:15},(_,i)=>({slug:'fixture-'+i,title:'Matéria de demonstração '+i+' com título editorial de comprimento variável',summary:'Resumo editorial com informações pertinentes para testar a hierarquia e a distribuição de texto na interface.',body:'Texto de demonstração. '.repeat(20),content_type:'news',fact_state:'official',published_at:'2026-12-25T12:00:00Z',metadata:{media:media.slug,game:i<2?'game-a':'',platforms:['Nintendo Switch 2','PC'],sources:[{url:'https://example.test/source',name:'Fonte de teste'}],score:null}}));
const releases=Array.from({length:6},(_,i)=>({slug:'release-'+i,payload:{title:'Jogo '+i,date:'2099-0'+(i+1)+'-12',articleSlug:articles[i].slug,imageMedia:media.slug,platforms:['PC'],status:'confirmed'}}));
test('premium live-CMS renderer: 15 items, responsive covers, nav, rail, article and accessibility',{skip:!executablePath,timeout:180000},async t=>{
 const records=consoleSeed();
 const newsroom={publicList:async type=>type?articles.filter(a=>a.content_type===type):articles,
 publicRecord:async(kind,key)=>kind==='media'&&key===media.slug?media:kind==='console'?records.find(r=>r.slug===key):null,
 publicRecords:async kind=>kind==='media'?[media]:kind==='console'?records:[],
 publicCalendar:async()=>releases,publicGet:async slug=>articles.find(a=>a.slug===slug),
 publicConsoleArticles:async key=>key==='nintendo-switch-2'?articles.map(({slug,title})=>({slug,title})):[]};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});t.after(()=>browser.close());
 const capture='/tmp/gameshow-react-captures/premium';await mkdir(capture,{recursive:true});
 const accessibility=[];
 for(const width of [320,390,768,1366,1920])for(const colorScheme of ['dark','light']){
   const page=await browser.newPage({viewport:{width,height:900},colorScheme,bypassCSP:true});
   await page.addInitScript(theme=>localStorage.setItem('gs-theme',theme),colorScheme);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   try{
    for(const path of ['/','/noticias/','/lancamentos/','/materias/fixture-0/','/plataformas/nintendo-switch-2/ficha/']){
     const res=await page.goto(base+path);assert.equal(res.status(),200,path);
     assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme,'actual selected theme');
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+path+' overflow');
     const header=page.locator('.nl-head-row');
     assert.ok(await header.isVisible());
     if(width>=1024)assert.ok(await page.locator('.nl-desktop-nav').isVisible(),width+' desktop sections');
     if(width<=760)assert.ok(await page.locator('.gs-mobile-menu>summary').isVisible(),width+' mobile navigation');
     if(path==='/'){
      assert.equal(await page.locator('.home-hero__link').count(),1);
      assert.equal(await page.locator('.home-rail .ds-rail-card').count(),3);
      assert.equal(await page.locator('.home-news-cards .ds-card__link').count(),6);
      const links=await page.locator('.home-hero__link,.home-rail .ds-rail-card,.home-news-cards .ds-card__link').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
      assert.equal(new Set(links).size,10);
      assert.equal(await page.locator('.home-reviews,.home-guides,.ds-more-grid').count(),0);
      assert.equal(await page.locator('.ds-calendar-list .ds-home-release-compact').count(),6);
      const cover=page.locator('.home-news-cards .ds-card__media').first();
      const box=await cover.boundingBox();assert.ok(Math.abs(box.width/box.height-16/9)<.05,JSON.stringify({width,box}));
      if(width<=760){const title=await page.locator('.home-news-cards .ds-card__body').first().boundingBox();assert.ok(title.x>=box.x+box.width-1,'compact horizontal news card');}
     }
     if(path==='/noticias/'){
      assert.equal(await page.locator('.gs-directory-row').count(),15);
      const box=await page.locator('.gs-directory-art').first().boundingBox();assert.ok(Math.abs(box.width/box.height-16/9)<.05,JSON.stringify({width,box}));
     }
     if(path==='/lancamentos/')assert.equal(await page.locator('.gs-release-day').count(),6);
     if(path.startsWith('/materias/')){
      assert.equal(await page.locator('.gs-rail-story').count(),4);
      assert.ok(await page.locator('.gs-article-meta').isVisible());
      assert.ok(await page.getByText('Fonte de teste',{exact:true}).isVisible());
      assert.equal(await page.locator('.gs-article-rail').evaluate(e=>getComputedStyle(e).overflowY),'visible');
     }
     if(path.includes('/ficha/'))assert.ok(await page.locator('section[aria-labelledby="console-related"] a').count()>0);
     assert.equal(await page.locator('[data-ad-slot]:visible:not([data-ad-placeholder="true"])').count(),0);
     if(path==='/'||path==='/noticias/'||path.startsWith('/materias/'))assert.ok(await page.locator('[data-ad-placeholder="true"]:visible').count()>0,path+' ad demonstration');
     if([390,1366].includes(width)&&path!='/plataformas/nintendo-switch-2/ficha/'){
      await page.addScriptTag({content:axe.source});
      const violations=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.map(n=>n.target)})));
      t.diagnostic(JSON.stringify({width,colorScheme,path,violations}));
      if(violations.length)accessibility.push({width,colorScheme,path,violations});
      await page.screenshot({path:capture+'/'+width+'-'+colorScheme+'-'+(path==='/'?'home':path.split('/')[1])+'.png',fullPage:true});
     }
    }
    assert.deepEqual(errors,[]);
   }finally{await page.close();}
 }
 assert.deepEqual(accessibility,[],JSON.stringify(accessibility));
});

test('mixed editorial inventory: sidebar, search, specials and transparent console art',{skip:!executablePath,timeout:120000},async t=>{
 const inventory=articles.map((a,i)=>({...a,content_type:i===4?'hardware':i===5?'retro':i===6?'analysis':i===7?'guide':'news',metadata:{...a.metadata,specialFeature:i===8}}));
 const records=consoleSeed();
 const newsroom={publicList:async type=>type?inventory.filter(a=>a.content_type===type):inventory,
 publicRecord:async(kind,key)=>kind==='media'&&key===media.slug?media:kind==='console'?records.find(r=>r.slug===key):null,
 publicRecords:async kind=>kind==='media'?[media]:kind==='console'?records:[],publicCalendar:async()=>releases,publicGet:async slug=>inventory.find(a=>a.slug===slug)};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});t.after(()=>browser.close());
 for(const width of [360,412,1440])for(const colorScheme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme});
  await page.addInitScript(theme=>localStorage.setItem('gs-theme',theme),colorScheme);
  try{
   for(const path of ['/','/especiais/','/busca/?q=Mat%C3%A9ria&platform=pc']){
    const res=await page.goto(base+path);assert.equal(res.status(),200,path);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+path+' overflow');
    if(path==='/'){
     assert.ok(await page.locator('.home-premium-side .ds-calendar-list').isVisible());
     assert.ok(await page.locator('.home-premium-extra a[href="/materias/fixture-4/"]').first().isVisible());
     assert.equal(await page.locator('.home-hero').evaluate(e=>getComputedStyle(e).clipPath),'none');
     assert.equal(await page.locator('.home-rail img').first().evaluate(e=>getComputedStyle(e).clipPath),'none');
    }else if(path==='/especiais/')assert.equal(await page.locator('.gs-directory-row').count(),1);
    else assert.equal(await page.locator('.gs-directory-row').count(),15);
   }
  }finally{await page.close();}
 }
});

test('console photos and unavailable translation stay usable on narrow and wide screens',{skip:!executablePath,timeout:60000},async t=>{
 const consoleCover={slug:'console-cover',payload:{assetPath:'/assets/next-level/media/console-preview-playstation-5.webp',alt:'PlayStation 5',verified:true,proof:'https://example.test/proof',license:'test',credit:'Teste'}};
 const hardware={...articles[0],content_type:'hardware',metadata:{...articles[0].metadata,game:'',console:'playstation-5',media:consoleCover.slug}};
 const newsroom={publicList:async type=>type?[hardware].filter(a=>a.content_type===type):[hardware],publicRecord:async(kind,key)=>kind==='media'&&key===consoleCover.slug?consoleCover:null,
 publicRecords:async kind=>kind==='media'?[consoleCover]:kind==='console'?consoleSeed():[],publicCalendar:async()=>[],publicGet:async slug=>slug===hardware.slug?hardware:null};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});t.after(()=>browser.close());
 const base='http://127.0.0.1:'+server.address().port;
 for(const width of [360,390,1366])for(const colorScheme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme});
  await page.addInitScript(theme=>localStorage.setItem('gs-theme',theme),colorScheme);
  try{
   await page.goto(base+'/materias/'+hardware.slug+'/');
   const img=page.locator('.ds-article-image--console img');assert.equal(await img.count(),1);
   const rect=await img.boundingBox();assert.ok(rect.height<=541);assert.equal(await img.evaluate(i=>getComputedStyle(i).objectFit),'contain');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.goto(base+'/hardware/');
   const thumb=page.locator('.gs-directory-art img[data-console-photo]');assert.equal(await thumb.count(),1);
   assert.equal(await thumb.evaluate(i=>getComputedStyle(i).objectFit),'contain');
   await page.goto(base+'/materias/'+hardware.slug+'/?lang=en');
   assert.ok(await page.locator('.gs-translation-missing').isVisible());
   assert.equal(await page.locator('[data-share]').count(),0);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }finally{await page.close();}
 }
});

test('home prominently shows populated editorial sections and larger visual cards',{skip:!executablePath,timeout:90000},async t=>{
 const portrait={slug:'portrait-console',payload:{assetPath:'/assets/next-level/media/console-preview-playstation-5.webp',alt:'PlayStation 5',verified:true,proof:'https://example.test/license',license:'test',credit:'Teste'}};
 const inventory=articles.map((a,i)=>({...a,content_type:i===0?'analysis':i===1?'guide':i===2?'hardware':i===4?'retro':'news',metadata:{...a.metadata,media:i===2?portrait.slug:a.metadata.media}}));
 const records=consoleSeed();
 const newsroom={publicList:async type=>type?inventory.filter(a=>a.content_type===type):inventory,
 publicRecord:async(kind,key)=>kind==='media'&&key===portrait.slug?portrait:kind==='media'&&key===media.slug?media:kind==='console'?records.find(r=>r.slug===key):null,
 publicRecords:async kind=>kind==='media'?[media,portrait]:kind==='console'?records:[],publicCalendar:async()=>releases,publicGet:async slug=>inventory.find(a=>a.slug===slug)};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});t.after(()=>browser.close());
 const base='http://127.0.0.1:'+server.address().port;
 for(const width of [360,390,768,1366,1920])for(const theme of ['dark','light']){
  const page=await browser.newPage({viewport:{width,height:900},colorScheme:theme});await page.addInitScript(v=>localStorage.setItem('gs-theme',v),theme);
  try{
   await page.goto(base+'/');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' overflow');
   for(const slug of ['fixture-0','fixture-1','fixture-2','fixture-4'])assert.ok(await page.locator('.home-premium-extra a[href="/materias/'+slug+'/"]').first().isVisible(),slug);
   assert.ok(await page.locator('.home-premium-side .ds-calendar-list').isVisible());
   assert.equal(await page.locator('.ds-console-showcase-card .gs-company-badge').count(),0);
   const first=page.locator('.ds-calendar-list time').first();assert.equal(await first.getAttribute('datetime'),'2099-01-12');
   if(width>=1366){
    assert.ok(await page.locator('.home-rail img[data-console-photo="true"]').count(),'portrait console in hero rail');const hero=await page.locator('.home-hero').boundingBox();const railCards=page.locator('.home-rail .ds-rail-card');const firstRail=await railCards.first().boundingBox(),lastRail=await railCards.last().boundingBox();assert.ok(Math.abs(firstRail.y-hero.y)<2&&Math.abs(lastRail.y+lastRail.height-hero.y-hero.height)<2,'hero and rail edges align');const primary=page.locator('.home-premium-primary');const newsBox=await primary.locator(':scope > section').first().boundingBox(),sideBox=await primary.locator(':scope > .home-premium-side').boundingBox();assert.ok(newsBox.width/sideBox.width>2.7&&newsBox.width/sideBox.width<3.3,JSON.stringify({newsBox,sideBox}));t.diagnostic(JSON.stringify(await page.evaluate(()=>Object.fromEntries(['.home-lead','.home-hero','.home-hero__copy','.home-hero h1','.home-rail','.home-rail .ds-rail-card','.home-rail img'].map(s=>{const e=document.querySelector(s),c=getComputedStyle(e),r=e.getBoundingClientRect();return [s,{width:r.width,height:r.height,font:c.fontSize,line:c.lineHeight,padding:c.padding,minHeight:c.minHeight,rows:c.gridTemplateRows}]})))));assert.ok(hero.height<460,JSON.stringify(hero));
    const dateFits=await page.locator('.ds-home-release-compact time small').first().evaluate(e=>e.scrollWidth<=e.clientWidth+1);assert.ok(dateFits,'calendar date fits');const release=page.locator('.ds-home-release-compact').first(),art=await release.locator('.home-release-art').boundingBox(),date=await release.locator('time').boundingBox(),name=await release.locator('.home-release-copy').boundingBox();assert.ok(art.width>=64,JSON.stringify(art));assert.ok(date.x<art.x&&art.x<name.x,JSON.stringify({date,art,name}));assert.ok(Math.abs(art.y-(date.y+date.height/2-art.height/2))<5,JSON.stringify({date,art}));
   }
   if([390,1366].includes(width)){await mkdir('/tmp/gameshow-react-captures/home-redesign',{recursive:true});await page.screenshot({path:'/tmp/gameshow-react-captures/home-redesign/'+width+'-'+theme+'.png',fullPage:true});}
  }finally{await page.close();}
 }
});

test('home date groups use balanced rows for five stories and mixed days',{skip:!executablePath,timeout:60000},async t=>{
 let inventory=Array.from({length:5},(_,i)=>({...articles[i],slug:'date-check-'+i,content_type:'analysis',published_at:`2026-12-25T${String(20-i).padStart(2,'0')}:00:00Z`,metadata:{...articles[i].metadata,game:''}}));
 const newsroom={publicList:async type=>type?inventory.filter(a=>a.content_type===type):inventory,
 publicRecord:async(kind,key)=>kind==='media'&&key===media.slug?media:null,
 publicRecords:async kind=>kind==='media'?[media]:[],publicCalendar:async()=>[],publicGet:async slug=>inventory.find(a=>a.slug===slug)};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1366,height:900}});t.after(()=>page.close());
 const base='http://127.0.0.1:'+server.address().port;
 await page.goto(base+'/');let feed=page.locator('.home-premium-extra .gs-home-story-feed').first();
 let rows=feed.locator('.gs-home-story-row');assert.deepEqual(await rows.evaluateAll(es=>es.map(e=>e.getAttribute('data-count'))),['2','3']);
 for(const [index,count] of [[0,2],[1,3]]){
  const boxes=await rows.nth(index).locator(':scope > *').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width}}));
  assert.equal(boxes.length,count);assert.ok(boxes.every(b=>Math.abs(b.y-boxes[0].y)<2));
  assert.ok(boxes.every(b=>Math.abs(b.width-boxes[0].width)<2));
 }
 inventory=[{...inventory[0],published_at:'2026-12-25T12:00:00Z'},...inventory.slice(1,3).map(a=>({...a,published_at:'2026-12-24T12:00:00Z'}))];
 await page.reload();feed=page.locator('.home-premium-extra .gs-home-story-feed').first();rows=feed.locator('.gs-home-story-row');
 assert.deepEqual(await rows.evaluateAll(es=>es.map(e=>e.getAttribute('data-count'))),['1','2']);
 assert.equal(await feed.locator('.ds-publication-day').count(),2);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
});
