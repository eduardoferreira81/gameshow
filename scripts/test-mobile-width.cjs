const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const article={slug:'teste',title:'Factorio: o papel da logística na construção de fábricas',summary:'Uma matéria editorial com título longo.',body:'Texto.',content_type:'analysis',fact_state:'confirmed',published_at:'2026-12-20T12:00:00Z',metadata:{}};
 const newsroom={publicList:async type=>[{...article,content_type:type||'news'},{...article,content_type:type||'news',slug:'teste-2',published_at:'2026-12-19T12:00:00Z'}],publicGet:async()=>article,publicRecords:async()=>[],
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
   for(const path of ['/?lang=pt-BR','/?lang=en','/?lang=es','/noticias/','/plataformas/','/materias/teste/']){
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
    if(path==='/?lang=pt-BR'){
     assert.equal(await page.locator('.home-news-cards .ds-publication-day').count(),1);
     assert.equal(await page.locator('.home-news-cards .ds-publication-items .ds-card').count(),1);
    }
    if(path==='/noticias/'){
     assert.equal(await page.locator('.nl-head-row .gs-language:not(.gs-menu-language .gs-language)').isVisible(),false,'header flags hidden on phones');
     assert.equal(await page.locator('main .gs-view-switch').count(),0,'no editorial view selector');
     const separators=page.locator('.ds-publication-day');
     assert.equal(await separators.count(),2);
     assert.equal(await separators.first().locator('time').innerText(),'20 DEZ 2026');
     const marker=await separators.first().boundingBox(),row=await page.locator('.gs-directory-row').first().boundingBox();
     assert.ok(Math.abs(marker.x-row.x)<=1&&Math.abs(marker.width-row.width)<=1);
     await page.locator('.gs-mobile-menu > summary').click();
     const languages=page.locator('.gs-menu-language .gs-language');
     assert.ok(await languages.isVisible(),'language selector available in menu');
     assert.equal(await languages.locator('a:visible').count(),3);
     const active=languages.locator('a[aria-current]');
     assert.equal(await active.evaluate(e=>getComputedStyle(e).outlineStyle),'none');
     assert.equal(await active.evaluate(e=>getComputedStyle(e,'::after').height),'2px');
     await page.locator('.gs-mobile-menu > summary').click();
    }

   }
   await context.close();
  }
  // All public sections reuse the compact DS header; detail navigation stays visible.
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   for(const path of ['/noticias/','/reviews/','/analises/','/guias/','/hardware/','/retro-lab/','/plataformas/','/lancamentos/','/especiais/','/redacao/','/busca/']){
    const response=await page.goto(base+path);assert.equal(response.status(),200,path);
    const header=page.locator('main .ds-page-header').first();
    assert.ok(await header.isVisible(),path+' shared header missing');
    const metrics=await header.evaluate(e=>({h:e.getBoundingClientRect().height,bg:getComputedStyle(e).backgroundColor,shadow:getComputedStyle(e).boxShadow,style:getComputedStyle(e.querySelector('h1')).fontStyle,uppercase:getComputedStyle(e.querySelector('h1')).textTransform,art:getComputedStyle(e,'::before').backgroundImage,markRight:getComputedStyle(e,'::before').right,markTransform:getComputedStyle(e,'::before').transform,markWidth:parseFloat(getComputedStyle(e,'::before').width)}));
    assert.ok(metrics.h<=120,JSON.stringify({width,path,metrics}));
    assert.equal(metrics.bg,'rgba(0, 0, 0, 0)',path);
    assert.equal(metrics.shadow,'none',path);
    assert.equal(metrics.style,'italic',path);
    assert.equal(metrics.uppercase,'uppercase',path);
    assert.match(metrics.art,/linear-gradient/,path);
    assert.equal((metrics.art.match(/linear-gradient/g)||[]).length,1,path+' no filled field behind the title');
    assert.equal(metrics.markRight,'0px',path+' diagonal marks meet the right edge');
    assert.notEqual(metrics.markTransform,'none',path+' marks remain inclined');
    assert.ok(metrics.markWidth>=32&&metrics.markWidth<=46,path+' compact endmark');
    const crumbs=page.locator('.gs-page-crumb .ds-breadcrumb:visible');
    assert.ok(await crumbs.count()<=1,path+' duplicate breadcrumb');
    if(await crumbs.count()){
     const accent=await crumbs.first().evaluate(e=>getComputedStyle(e,'::before').content);
     assert.notEqual(accent,'none',path+' breadcrumb start mark');
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow');
    if(path!=='/busca/'){
     const columns=page.locator('.ds-page-columns');
     assert.ok(await columns.isVisible(),path+' shared columns missing');
     const box=await columns.boundingBox(),head=await header.boundingBox();
     assert.ok(head.y+head.height<=box.y+1,path+' heading must precede both columns');
     if(width===1280){
      const first=await columns.locator(':scope > :first-child').boundingBox();
      const side=await columns.locator('.gs-article-rail > :visible').first().boundingBox();
      const firstCard=columns.locator('.gs-directory-row').first();
      const aligned=await firstCard.count()?await firstCard.boundingBox():first;
      assert.ok(Math.abs(aligned.y-side.y)<=3,JSON.stringify({path,first,aligned,side}));
      assert.ok(Math.abs(head.x-first.x)<=1&&Math.abs(head.x+head.width-first.x-first.width)<=1,JSON.stringify({path,head,first,side}));
      assert.ok(head.x+head.width<side.x,path+' header must end before sidebar');
     }else{
      assert.ok(Math.abs(head.x-box.x)<=1&&Math.abs(head.width-box.width)<=1,JSON.stringify({path,head,box}));
     }
    }
    if(['/noticias/','/reviews/','/analises/','/guias/','/hardware/','/retro-lab/','/plataformas/','/lancamentos/'].includes(path)){
     assert.equal(await header.locator('p').count(),0,path+' redundant count');
     const views=path==='/plataformas/'?page.locator('.console-toolbar .gs-view-switch'):header.locator('.gs-view-switch');
     assert.equal(await views.count(),path==='/plataformas/'?1:0,path+' only platforms have a selector');
     assert.equal(await page.locator('main .gs-view-switch').count(),path==='/plataformas/'?1:0,path+' selector elsewhere');
     if(path==='/plataformas/')assert.equal(await views.isVisible(),width===1280,path+' mobile/desktop selector');
     if(path==='/plataformas/'&&width===1280){
      const filter=await page.locator('.console-toolbar [data-type-choice]').first().boundingBox(),switchBox=await views.boundingBox();
      assert.ok(Math.abs((filter.y+filter.height/2)-(switchBox.y+switchBox.height/2))<=2,path+' toolbar alignment');
      assert.ok(Math.abs(filter.height-switchBox.height)<=2,path+' toolbar control height');
     }
    }
    if(width===1280&&path==='/noticias/'){
     const first=await page.locator('.gs-directory-row').first().boundingBox(),side=await page.locator('.gs-directory-rail .ds-content-card').first().boundingBox();
     const marker=await page.locator('.ds-publication-day').first().boundingBox();
     assert.ok(Math.abs(marker.x-first.x)<=1&&Math.abs(marker.width-first.width)<=1);
     assert.equal(await page.locator('.ds-publication-day').count(),2);
     assert.ok(Math.abs(first.y-side.y)<=3,JSON.stringify({first,side}));
     assert.equal(await page.locator('.gs-directory-row').first().evaluate(e=>getComputedStyle(e).display),'grid');
    }
    if(width===1280&&path==='/plataformas/'){
     await page.locator('.console-toolbar .gs-view-switch button[data-display-choice="grid"]').click();
     assert.equal(await page.locator('main').getAttribute('data-directory-display'),'grid');
     await page.locator('.console-toolbar .gs-view-switch button[data-display-choice="list"]').click();
     assert.equal(await page.locator('main').getAttribute('data-directory-display'),'list');
    }

   }
   await page.goto(base+'/noticias/');
   const heading=page.locator('main .ds-page-header');
   const metrics=()=>heading.evaluate(e=>({theme:document.documentElement.dataset.theme,art:getComputedStyle(e,'::before').backgroundImage,color:getComputedStyle(e.querySelector('h1')).color}));
   const dark=await metrics();
   assert.equal(dark.theme,'dark');
   const themeToggle=page.locator('[data-theme-toggle]');
   await themeToggle.click();
   assert.equal((await metrics()).theme,'light','theme button switches to light');
   assert.equal(await themeToggle.getAttribute('aria-pressed'),'true');
   await themeToggle.click();
   assert.equal((await metrics()).theme,'dark','theme button switches back to dark');
   assert.equal(await themeToggle.getAttribute('aria-pressed'),'false');
   await page.evaluate(()=>localStorage.setItem('gs-theme','light'));
   await page.reload();
   const light=await metrics();
   assert.equal(light.theme,'light');
   assert.match(light.art,/linear-gradient/);
   assert.notEqual(light.art,dark.art);
   assert.notEqual(light.color,dark.color);
   const mast=await page.locator('header#topo').evaluate(e=>getComputedStyle(e).backgroundImage);
   assert.match(mast,/linear-gradient/, 'strong light-theme masthead');
   assert.equal(await page.locator('.gs-site-footer').evaluate(e=>getComputedStyle(e).backgroundImage),mast,'light mast and footer must share the same brand surface');
   assert.equal(await page.locator('.gs-site-footer .footer-main nav a').first().evaluate(e=>getComputedStyle(e).color),'rgb(241, 237, 255)','light footer links stay readable');
   assert.equal(await page.locator('.gs-site-footer .footer-word span').evaluate(e=>getComputedStyle(e).color),'rgb(184, 245, 28)','footer wordmark keeps the lime accent');
   assert.ok(!(await page.locator('.gs-viewport-art').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('48, 59, 101'),'old gray background must not obscure the light palette');
   assert.equal(await page.locator('.ds-publication-day').first().evaluate(e=>getComputedStyle(e).color),'rgb(72, 103, 9)');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'light theme overflow');
   await page.evaluate(()=>localStorage.setItem('gs-theme','dark'));
   await page.goto(base+'/materias/teste/');
   const crumb=page.locator('main .ds-breadcrumb');
   assert.ok(await crumb.isVisible());
   assert.ok(await crumb.locator('a[href="/analises/"]').isVisible());
   const current=crumb.locator('.ds-breadcrumb-current');
   assert.equal(await current.evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
   assert.equal(await current.evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
   await page.close();
  }
  for(const width of [1024,1080,1280,1366,1390,1440,1600]){
   const context=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   const page=await context.newPage();
   await page.goto(base+'/noticias/');
   const picker=page.locator('.nl-head-controls > .gs-language-picker');
   const flag=picker.locator(':scope > summary .gs-language-flag');
   assert.ok(await picker.isVisible());
   assert.equal(await flag.count(),1,'only the selected language flag is visible');
   assert.equal(await picker.locator('.gs-language a').count(),2,'other languages open from the flag control');
   const flagBox=await picker.locator(':scope > summary').boundingBox(),logo=await page.locator('.nl-head-row > a').first().boundingBox();
   const controls=await page.locator('.nl-head-row > .nl-head-controls').boundingBox();
   const theme=page.locator('.nl-head-controls > [data-theme-toggle]');
   const themeBox=await theme.boundingBox();
   const languageStyle=await picker.locator(':scope > summary').evaluate(e=>{const s=getComputedStyle(e);return {width:s.width,height:s.height,radius:s.borderRadius,border:s.borderTopWidth+' '+s.borderTopStyle}});
   const themeStyle=await theme.evaluate(e=>{const s=getComputedStyle(e);return {width:s.width,height:s.height,radius:s.borderRadius,border:s.borderTopWidth+' '+s.borderTopStyle}});
   assert.deepEqual(languageStyle,themeStyle,JSON.stringify({width,languageStyle,themeStyle}));
   const visibleMenuLinks=await page.locator('.nl-head-row > .nl-desktop-nav > .ds-nav-link').all();
   const menuBoxes=await Promise.all(visibleMenuLinks.map(link=>link.boundingBox()));
   const lastMenuLink=menuBoxes.at(-1),menuBottom=Math.max(...menuBoxes.map(box=>box.y+box.height));
   const searchBox=await page.locator('.nl-head-row > .nl-desktop-nav > .gs-header-search').boundingBox();
   assert.ok(searchBox.width<=301,JSON.stringify({width,searchBox}));
   assert.ok(searchBox.y>=menuBottom-1||searchBox.x-(lastMenuLink.x+lastMenuLink.width)>=12,JSON.stringify({width,searchBox,lastMenuLink,menuBottom}));
   assert.ok(flagBox.x-logo.x-logo.width>=18,JSON.stringify({width,flagBox,logo}));
   assert.ok(themeBox.x>=flagBox.x+flagBox.width&&themeBox.x-(flagBox.x+flagBox.width)<=12,JSON.stringify({width,themeBox,flagBox}));
   assert.ok(controls.x>=logo.x+logo.width+18,JSON.stringify({width,controls,logo}));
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
