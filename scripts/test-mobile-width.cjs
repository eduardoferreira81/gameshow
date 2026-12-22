const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const article={slug:'teste',title:'Factorio: o papel da logística na construção de fábricas',summary:'Uma matéria editorial com título longo.',body:'Texto.',content_type:'analysis',fact_state:'confirmed',metadata:{}};
 const newsroom={publicList:async()=>[article],publicGet:async()=>article,publicRecords:async()=>[],
  publicRecord:async()=>null,publicCalendar:async()=>[],publicConsoleArticles:async()=>[]};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE});
  const base='http://127.0.0.1:'+server.address().port;
  for(const width of [320,360,375,390,412,480,640,760]){
   const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   const page=await context.newPage();
   for(const path of ['/?lang=pt-BR','/?lang=en','/?lang=es','/noticias/','/consoles/','/materias/teste/']){
    const response=await page.goto(base+path);
    assert.equal(response.status(),200,path);
    await page.locator('header .nl-head-row').first().waitFor();
    const sizes=await page.evaluate(()=>{
     const w=document.documentElement.clientWidth;
     const header=[...document.querySelectorAll('.nl-head-row > *, .nl-head-controls > *')]
      .filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0)
      .map(e=>({class:e.className,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}));
     return {w,inner:innerWidth,scroll:document.documentElement.scrollWidth,header};
    });
    assert.equal(sizes.w,width,JSON.stringify({width,path,sizes}));
    assert.ok(sizes.scroll<=width+1,JSON.stringify({width,path,sizes}));
    for(const e of sizes.header)assert.ok(e.left>=-1&&e.right<=width+1,JSON.stringify({width,path,e}));
    if(path==='/noticias/'){
     assert.equal(await page.locator('.nl-head-row .gs-language:not(.gs-menu-language .gs-language)').isVisible(),false,'header flags hidden on phones');
     assert.equal(await page.locator('.gs-directory-views .gs-view-switch').isVisible(),false,'view selector hidden on phones');
     await page.locator('.gs-mobile-menu > summary').click();
     const languages=page.locator('.gs-menu-language .gs-language');
     assert.ok(await languages.isVisible(),'language selector available in menu');
     assert.equal(await languages.locator('a:visible').count(),3);
     await page.locator('.gs-mobile-menu > summary').click();
    }

   }
   await context.close();
  }
  for(const width of [1024,1080,1280,1366,1390,1440,1600]){
   const context=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   const page=await context.newPage();
   await page.goto(base+'/noticias/');
   const menu=page.locator('.gs-mobile-menu');
   if(await menu.isVisible()){
    await menu.locator('summary').click();
    const layout=await menu.evaluate(el=>{
     const nav=el.querySelector('nav'),r=nav.getBoundingClientRect();
     const links=[...nav.querySelectorAll('a')].map(a=>{const b=a.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom};});
     return {left:r.left,right:r.right,links};
    });
    assert.ok(layout.left>=0&&layout.right<=width+1,JSON.stringify({width,layout}));
    assert.ok(layout.right-layout.left>=260,JSON.stringify({width,layout}));
    for(let i=0;i<layout.links.length;i++)for(let j=i+1;j<layout.links.length;j++){
     const a=layout.links[i],b=layout.links[j];
     assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,JSON.stringify({width,a,b}));
    }
   }
   await context.close();
  }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
