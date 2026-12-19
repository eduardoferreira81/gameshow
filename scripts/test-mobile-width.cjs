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
   }
   await context.close();
  }
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
