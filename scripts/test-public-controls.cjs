const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const {consoleSeed}=await import('../cms/console-seed.mjs');
 const {once}=await import('node:events');
 const newsroom={publicList:async()=>[],publicRecords:async k=>k==='console'?consoleSeed():[],publicRecord:async()=>null,publicConsoleArticles:async()=>[]};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,headless:true,args:['--no-sandbox']});
  for(const width of [320,390,768,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto(base+'/plataformas/');
   const buttons=page.locator('button[data-ds-toggle]');
   assert.equal(await buttons.count(),4);
   const metrics=await buttons.evaluateAll(els=>els.map(e=>({label:e.textContent.trim(),h:e.getBoundingClientRect().height,w:e.getBoundingClientRect().width,cls:e.className,fill:getComputedStyle(e,'::after').backgroundColor, bg:getComputedStyle(e).backgroundColor, font:getComputedStyle(e).fontSize})));
   console.log(width,JSON.stringify(metrics));
   assert.ok(metrics.every(m=>m.h>=44),JSON.stringify(metrics));
   assert.ok(metrics.every(m=>Math.abs(m.h-metrics[0].h)<1),JSON.stringify(metrics));
   assert.ok(Math.abs(metrics[0].w-metrics[1].w)<1);
   assert.ok(Math.abs(metrics[2].w-metrics[3].w)<1);
   assert.ok(metrics.every(m=>Math.abs(m.w-metrics[0].w)<1),JSON.stringify(metrics));
   assert.notEqual(metrics[0].fill,metrics[1].fill);
   assert.ok(metrics.every(m=>m.bg==='rgba(0, 0, 0, 0)'),JSON.stringify(metrics));
   assert.ok(metrics.every(m=>m.font===metrics[0].font),JSON.stringify(metrics));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+width);
   // The sticky sidebar must stop above the footer, even at the end of the catalog.
   const checkFooterGap=async()=>{
    const gap=await page.evaluate(async()=>{
     window.scrollTo(0,document.documentElement.scrollHeight);
     const rail=document.querySelector('.gs-article-rail');
     rail.scrollTop=rail.scrollHeight;
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const footer=document.querySelector('footer').getBoundingClientRect().top;
     const topics=rail.querySelector('.ds-content-card').getBoundingClientRect().bottom;
     const catalog=document.querySelector('.console-library').getBoundingClientRect().bottom;
     return footer-Math.max(topics,catalog);
    });
    assert.ok(gap>=15,width+' footer clearance: '+gap);
   };
   await checkFooterGap();
   await page.locator('[data-type-choice="portatil"]').click();
   assert.equal(await page.locator('[data-type-choice="portatil"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-console-view="brand"]').click();
   assert.equal(await page.locator('[data-console-view="brand"]').getAttribute('aria-pressed'),'true');
   await checkFooterGap();
   await page.screenshot({path:'/tmp/gameshow-ds-'+width+'.png'});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:900}});
  await page.goto(base+'/plataformas/');
  const search=page.locator('.gs-header-search input[type="search"]');
  assert.ok(await search.isVisible(),'search stays open in the mobile header');
  assert.equal(await page.locator('.gs-header-search summary').count(),0,'search has no disclosure click');
  assert.ok((await search.boundingBox()).height>=38);
  // The two-state theme button and open search field remain readable in light and dark themes.
  for(const system of [false,true]){
   await page.emulateMedia({colorScheme:'light'});
   await page.evaluate(system=>{
    if(system)document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme='light';
   },system);
   const colors=await search.evaluate(e=>({
    background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color,
    left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right
   }));
   assert.equal(colors.background,'rgb(255, 255, 255)');
   assert.equal(colors.color,'rgb(23, 33, 61)');
   assert.ok(colors.left>=0&&colors.right<=390,'search fits mobile viewport');
   const control=await page.locator('.gs-theme-toggle').evaluate(e=>({
    background:getComputedStyle(e).backgroundColor,color:getComputedStyle(e).color
   }));
   assert.notEqual(control.background,control.color,'theme icon must contrast with its background');
  }
  await page.evaluate(()=>document.documentElement.dataset.theme='dark');
  assert.notEqual(await search.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
  await page.close();
 }finally{await browser?.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1});

