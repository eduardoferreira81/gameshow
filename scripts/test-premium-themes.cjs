// Browser smoke test against a disposable in-memory newsroom.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const {createNewsroomBrowser}=await import('../cms/newsroom-browser.mjs');
 const article={slug:'teste',title:'Matéria de teste',summary:'Resumo editorial',body:'Texto.',content_type:'news',fact_state:'confirmed',metadata:{media:'cover',platforms:[],sources:[]}};
 const media={slug:'cover',payload:{assetPath:'/assets/next-level/media/game-factorio-14.webp',alt:'Captura de jogo',verified:true,proof:'fonte',license:'licença'}};
 const newsroom={publicList:async type=>!type||type==='news'?[article]:[],publicGet:async()=>article,
  publicRecords:async kind=>kind==='media'?[media]:[],publicRecord:async()=>null,publicCalendar:async()=>[]};
 const admin=createNewsroomBrowser({auth:{},newsroom,origin:'https://example.test',csrfKey:Buffer.alloc(32,1),
  authBrowser:async()=>false,assets:'/assets/next-level/',pool:{}});
 const server=createGameshow({fullPreview:true,newsroom,admin}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:'+server.address().port,layouts=new Set(),accents=new Set();
  for(const theme of ['arcade-ink','signal','museum','prism','broadcast']){
   await page.goto(base+'/?tema-preview='+theme);
   assert.equal(await page.locator('html').getAttribute('data-gs-theme'),theme);
   assert.equal(await page.locator('.iv-header').count(),1);
   accents.add(await page.locator('html').evaluate(e=>getComputedStyle(e).getPropertyValue('--iv-accent').trim()));
   assert.equal(await page.locator('.iv-footer').count(),1);
   layouts.add(await page.locator('.iv-home > div').first().getAttribute('class'));
   assert.ok((await page.locator('.iv-nav a').first().getAttribute('href')).includes('tema-preview='+theme));
   const cover=page.locator('.iv-hero img').first();
   await cover.waitFor();
   assert.ok(await cover.evaluate(e=>e.complete && e.naturalWidth>0));
   await page.goto(base+'/materias/teste/?tema-preview='+theme);
   assert.equal(await page.locator('.iv-reading h1').count(),1);
   await page.goto(base+'/noticias/?tema-preview='+theme);
   assert.equal(await page.locator('.iv-directory h1').count(),1);
   await page.setViewportSize({width:390,height:844});
   await page.goto(base+'/?tema-preview='+theme);
   assert.ok(await page.locator('.iv-menu').isVisible());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
   await page.setViewportSize({width:1440,height:900});
  }
  assert.equal(layouts.size,5);assert.equal(accents.size,5);
  await page.setViewportSize({width:390,height:844});
  for(const path of ['/','/consoles/','/lancamentos/','/noticias/']){
   await page.goto(base+path);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),path+' overflow');
   const logo=page.locator('.gs-site-footer .footer-word .gs-controller-mark');
   if(await logo.count())assert.ok((await logo.boundingBox()).width<=32,path+' footer logo');
  }
  await page.setViewportSize({width:1440,height:900});
  await page.goto(base+'/?comparar-layouts=1');
  assert.equal(await page.locator('.iv-show-card').count(),5);
  await page.route('**/api/cms/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   await route.fulfill({json:path.endsWith('/session')?{role:'admin',csrf:'test'}:[]});
  });
  await page.goto(base+'/redacao/admin/');
  await page.locator('#nr-nav').getByRole('button',{name:'Aparência',exact:true}).click();
  await page.locator('.nr-theme').first().waitFor();
  assert.equal(await page.locator('.nr-theme').count(),6);
  await page.locator('#nr-nav').getByRole('button',{name:'Mídia',exact:true}).click();
  await page.locator('.nr-help').waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
