'use strict';
const assert=require('node:assert/strict');
const {mkdir,writeFile}=require('node:fs/promises');
const {chromium}=require('playwright-core');
const axeSource=require.resolve('axe-core/axe.min.js');
const url=new URL(process.env.GS_TEST_URL||'http://127.0.0.1:43329');
const widths=[360,390,430,768,1024,1199,1280,1440,1920];
const legacyStatic = process.env.GS_PREVIEW_KIND === 'legacy-static';
const files=process.env.GS_CAPTURES||'/tmp/gs-v02-captures';
const other={
  noticia:'/materias/fortalezas-e-cidades/',review:'/materias/limiar-celeste/',
  retro:'/retro-lab/',perfil:'/redacao/lia-vetor/',redacao:'/redacao/',categoria:'/noticias/',
  busca:'/busca/?q=fortalezas',catalogo:'/design-system/',
};
(async()=>{
 await mkdir(files,{recursive:true});
 const launchArgs=['--disable-gpu'];
 if(url.protocol==='https:'&&process.env.HTTPS_PROXY)launchArgs.push('--proxy-server='+process.env.HTTPS_PROXY);
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:launchArgs});
 const evidence=[];
 try{
  for(const width of widths)for(const theme of ['light','dark']){
   const height={360:800,390:844,430:932,768:1024,1024:768,1199:1312,1280:800,1440:900,1920:1080}[width];
   const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,ignoreHTTPSErrors:url.protocol==='https:',bypassCSP:process.env.GS_TEST_CSP_BYPASS==='1',reducedMotion:'reduce'});
   await ctx.addInitScript(() => {
     window.gsLabVitals = {lcp_ms:null,cls:0};
     try { new PerformanceObserver(list => {
       const entries=list.getEntries();
       if(entries.length)window.gsLabVitals.lcp_ms=Math.round(entries.at(-1).startTime);
     }).observe({type:'largest-contentful-paint',buffered:true}); } catch {}
     try { new PerformanceObserver(list => {
       for(const entry of list.getEntries()) if(!entry.hadRecentInput) window.gsLabVitals.cls+=entry.value;
     }).observe({type:'layout-shift',buffered:true}); } catch {}
   });
   const page=await ctx.newPage();
   let faults=[];
   page.on('pageerror',e=>faults.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&new URL(r.url()).host===url.host)faults.push(r.status()+': '+r.url())});
   const routes=width===390||width===1440 ? {home:'/',...other} : {home:'/'};
   for(const [label,route] of Object.entries(routes)){
    const res=await page.goto(new URL(route,url).href,{waitUntil:'load',timeout:45000});
    assert.equal(res.status(),200,route);
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
    assert.equal(await page.locator('meta[name=gameshow-build]').getAttribute('content'),'next-level-qa-v0.3-redacao');
    assert.equal(await page.locator('main h1').count(),1);
    await page.evaluate(()=>document.fonts.ready);
    if(label==='busca')await page.getByRole('status').filter({hasText:'1 resultado(s)'}).waitFor();
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const check=await page.evaluate(()=>({
      scroll:document.documentElement.scrollWidth, viewport:innerWidth,
      bg:getComputedStyle(document.body).backgroundColor,
      fonts:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family),
      labVitals:window.gsLabVitals,
      metrics:performance.getEntriesByType('navigation').map(x=>({dom_ms:Math.round(x.domContentLoadedEventEnd),load_ms:Math.round(x.loadEventEnd)})),
    }));
    assert(check.scroll<=width,JSON.stringify({label,width,theme,check}));
    assert.equal(check.bg,theme==='light'?'rgb(245, 246, 250)':'rgb(16, 17, 29)');
    assert(check.fonts.includes('Inter'));
    if(label==='home'){
     assert.equal(await page.locator('.nl-feature-rail .nl-feature').count(),3);
     assert.equal(await page.locator('.nl-stories .nl-news').count(),3);
     assert.equal(await page.locator('.nl-reviews .nl-review').count(),2);
     assert.equal(await page.locator('.gs-releases > li').count(),3);
     assert.equal(await page.locator('.gs-content-grid .gs-content-card').count(),4);
     assert.deepEqual(await page.locator('.gs-edition-grid > section').evaluateAll(nodes=>nodes.map(node=>
       node.classList.contains('gs-calendar')?'calendar':node.classList.contains('gs-retro')?'retro':node.classList.contains('gs-hardware-section')?'hardware':'unexpected')),
       ['calendar','retro','hardware']);
     const retroPanel=page.getByRole('region',{name:'Retro Lab',exact:true});
     assert.equal(await retroPanel.getByRole('link',{name:'Explorar →'}).getAttribute('href'),'/retro-lab/');
     assert.deepEqual(await retroPanel.locator('.nl-retro-links a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),[
       '/retro-lab/#rom-hacks','/retro-lab/#homebrews','/retro-lab/#traducoes','/retro-lab/#em-andamento'
     ]);
     assert((await retroPanel.getByRole('link',{name:'Explorar →'}).boundingBox()).height>=44);
     if(width===1199) assert((await retroPanel.boundingBox()).height<=330);
     const ad=await page.locator('.nl-home-sections > .nl-ad-slot').boundingBox();
     assert(ad && ad.width<=width+1 && ad.x>=-1 && ad.x+ad.width<=width+1,JSON.stringify({width,ad}));
     if(width>=1440){
       const content=await page.locator('.nl-home-sections').boundingBox();
       assert(content.width<width,JSON.stringify({width,content}));
     }
     assert.equal(await page.locator('.nl-hero-art img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
     const geometry=await page.evaluate(legacyStatic=>{
       const box=s=>document.querySelector(s).getBoundingClientRect().toJSON();
       const css=(s,p,pseudo)=>getComputedStyle(document.querySelector(s),pseudo).getPropertyValue(p);
       const mark = document.querySelector(legacyStatic ? '.gs-mast .gs-brand' : '.gs-mast .ve-signature');
       const header=box('.nl-head-row'), hero=box('.gs-hero');
       const a=box('.gs-actions a:first-child'), b=box('.gs-actions a:nth-child(2)');
       const rail=box('.gs-story'), railImage=box('.gs-story img'), title=box('.gs-hero h1');
       return {header,hero,a,b,rail,railImage,title,mark:mark.getBoundingClientRect().toJSON(),
          markText:mark.textContent.trim(),hasLogo:!!mark.querySelector('img,svg'),
          legacyIcon:legacyStatic ? box('.gs-mast .gs-brand-icon') : null,
          legacyIconColor:legacyStatic ? css('.gs-brand-icon','color') : null,
          legacyIconFill:legacyStatic ? css('.gs-brand-icon','fill') : null,
          longConsoleShelf:!!document.getElementById('consoles-home-title'),
          decoration:css('.gs-story h3 a','text-decoration-line'),
          railArtRight:railImage.left>rail.left,
          hubLabel:document.querySelector('.gs-content-hub')?.getAttribute('aria-labelledby'),
          hubIcons:[...document.querySelectorAll('.gs-content-card .nl-icon')].map(e=>e.getBoundingClientRect().width),
          cover:!!document.querySelector('.gs-hero-actions .gs-hero-action'),
          coverPrimaryArt:css('.gs-hero .gs-actions a:first-child','background-image','::before'),
          coverSecondaryArt:css('.gs-hero .gs-actions a:nth-child(2)','background-image','::before'),
          secondaryInk:css('.gs-hero .gs-actions a:nth-child(2)','color'),
          pfg:css('.gs-hero .gs-actions a:first-child','color'),
          adBox:box('.nl-home-sections>.nl-ad-slot'),
          adText:css('.nl-home-sections>.nl-ad-slot small','color'),
          adLabel:css('.nl-home-sections>.nl-ad-slot b','color'),
          adBg:css('.nl-home-sections>.nl-ad-slot','background-image'),
          edition:box('.gs-edition-grid'),
          noticeHeight:document.querySelector('.gs-preview-notice')?.getBoundingClientRect().height??0,
          coverActions:[...document.querySelectorAll('.gs-hero-actions a')].map(link=>({
            label:link.textContent.trim(),href:link.getAttribute('href'),
            variant:link.dataset.variant??null,appearance:link.dataset.appearance??null,
            icons:[...link.querySelectorAll('svg')].map(svg=>({
               width:svg.getBoundingClientRect().width,hidden:svg.getAttribute('aria-hidden')
            }))
          })),
          picture:css('.gs-hero img','object-fit'), display:css('.gs-hero h1','font-family'),
          native:document.querySelector('.gs-mast select') !== null,
          layout:document.documentElement.dataset.heroLayout || 'overlay',
          fontLoaded:[...document.fonts].some(f=>f.family==='Barlow'&&f.status==='loaded'),
       };
     },legacyStatic);
     assert.equal(geometry.header.height,64);
     if (legacyStatic) {
       // The pre-SSR rollback snapshot is intentionally immutable.
       assert.equal(geometry.legacyIcon.width,width<1024?26:34);
       assert.equal(geometry.legacyIcon.height,geometry.legacyIcon.width);
       assert.equal(geometry.legacyIconColor,'rgb(197, 245, 42)');
       assert.equal(geometry.legacyIconFill,'none');
       assert(Math.abs((geometry.mark.top+geometry.mark.bottom)-(geometry.legacyIcon.top+geometry.legacyIcon.bottom))<=2);
     } else {
       assert.equal(geometry.markText,'Gameshow');
       assert.equal(geometry.hasLogo,false);
       assert.equal(geometry.longConsoleShelf,false);
       assert(geometry.mark.width>0 && geometry.mark.width<170);
       assert(Math.abs((geometry.mark.top+geometry.mark.bottom)-(geometry.header.top+geometry.header.bottom))<=2);
       if(width>=1024) assert(await page.getByRole('navigation',{name:'Navegação principal'}).getByRole('link',{name:'Consoles',exact:true}).isVisible());
     }
     assert.equal(geometry.native,false);
     assert.equal(geometry.decoration,'none');
     assert(geometry.cover,'Homepage must render the cover actions in both renderers');
     assert.deepEqual(geometry.coverActions.map(x=>[x.label,x.href]),[
       ['Ler análise','/materias/caminhos-da-antiguidade/'],['Mais análises','/analises/']
     ]);
     assert.deepEqual(geometry.coverActions.map(x=>x.icons.length),[2,0]);
     assert(geometry.coverActions[0].icons.every(x=>x.hidden==='true'&&x.width>=16&&x.width<=20));
     if(!legacyStatic) assert.deepEqual(geometry.coverActions.map(x=>[x.appearance,x.variant]),[
       ['cover','primary'],['cover','outline']
     ]);
     assert.match(geometry.coverPrimaryArt,/hero-action-primary\.svg/);
     assert.match(geometry.coverSecondaryArt,/hero-action-secondary\.svg/);
     assert.equal(geometry.pfg,'rgb(23, 20, 47)');
     assert.equal(geometry.secondaryInk,legacyStatic?'rgb(255, 255, 255)':'rgb(244, 245, 250)');
     assert.equal(geometry.a.left-geometry.hero.left,16);
     assert.equal(geometry.hubLabel,'mais-conteudos');
     assert.deepEqual(geometry.hubIcons,[42,42,42,42]);
     if(width>=1024) assert(geometry.railArtRight);
     if(width===1199){
       // The static renderer keeps its explicit preview notice above the cover.
       const coverTop=geometry.hero.top-geometry.noticeHeight;
       assert(coverTop>=64&&coverTop<=76,JSON.stringify(geometry.hero));
       assert(geometry.edition.top-geometry.noticeHeight<=770,JSON.stringify(geometry.edition));
     }
     assert.equal(geometry.adText,'rgb(255, 255, 255)');
     assert.equal(geometry.adLabel,'rgb(255, 255, 255)');
     assert(geometry.adBg.includes('rgb(23, 20, 47)'));
     assert(geometry.adBox.left>=0 && geometry.adBox.right<=width,JSON.stringify({width,ad:geometry.adBox}));
     assert(geometry.a.height>=44 && geometry.b.height>=44);
     assert(Math.max(geometry.b.left-geometry.a.right,geometry.b.top-geometry.a.bottom)>=11);
     assert.equal(geometry.picture,'cover');
     assert.match(geometry.display,/Barlow/);assert(geometry.fontLoaded);
     if(width<=390){
       assert(geometry.hero.height<=460);
       assert(geometry.rail.bottom<=height,JSON.stringify(geometry));
       assert(geometry.railImage.width/geometry.rail.width>=.32 && geometry.railImage.width/geometry.rail.width<=.38);
     }
     if(width>=1024) assert(geometry.railImage.width/geometry.rail.width>=.43 && geometry.railImage.width/geometry.rail.width<=.47);
     check.geometry=geometry;
     await page.evaluate(async()=>{
       for(const img of document.querySelectorAll('main img')) {img.scrollIntoView({block:'center',behavior:'instant'});await img.decode();}
       scrollTo(0,0);
     });
     await page.screenshot({path:`${files}/dobra-${width}-${theme}.png`,animations:'disabled'});
     if (width===390 || width===1440) {
       const crops={header:'.gs-mast',hero:'.gs-hero',acoes:'.gs-hero .gs-actions',
         destaques:'.nl-feature-rail',redacao:'.nl-split',retro:'.gs-retro',rodape:'.nl-footer'};
       for(const [component,selector] of Object.entries(crops)){
         await page.locator(selector).first().screenshot({path:`${files}/recorte-${component}-${width}-${theme}.png`,animations:'disabled'});
       }
       await page.evaluate(()=>scrollTo(0,0));
     }
    }
    await page.addScriptTag({path:axeSource});
    const failures=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(failures,[],JSON.stringify({label,width,theme,failures}));
    await page.screenshot({path:`${files}/${label}-${width}-${theme}.png`,fullPage:true,animations:'disabled'});
    evidence.push({label,width,theme,...check,axe:failures});
   }
   if(width===390||width===1440){
    const profile=new URL('/redacao/lia-vetor/',url).href;
    await page.goto(new URL('/personagens/',url).href);
    await page.waitForURL(u=>u.pathname==='/redacao/');
    await page.getByRole('link',{name:'Lia Vetor'}).click();
    await page.getByRole('heading',{name:'Perspectiva editorial'}).waitFor();
    assert.equal(page.url(),profile);
    await page.getByRole('link',{name:'Como ler a ficha de um projeto da comunidade'}).click();
    await page.locator('.gs-byline').getByRole('link',{name:'Lia Vetor'}).click();
    await page.waitForURL(profile);
    await page.goto(new URL('/materias/caio-bit/',url).href);
    await page.waitForURL(u=>u.pathname==='/redacao/caio-bit/');
    await page.getByRole('heading',{name:'Caio Bit',exact:true}).waitFor();
    await page.goto(new URL('/busca/?q=redacao',url).href);
    await page.getByRole('link',{name:'Lia Vetor · Redação'}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Caio Bit · Redação'}).getAttribute('href'),'/redacao/caio-bit/');
   }
   await page.goto(url.href);
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
   if(width<1024) {
    const menu=page.locator('.gs-mobile-menu summary');
    assert((await menu.boundingBox()).width>=44 && (await menu.boundingBox()).height>=44);
    await menu.focus();await page.keyboard.press('Enter');
    const nav=page.getByRole('navigation',{name:'Navegação móvel'});
    if (!legacyStatic) assert(await nav.getByRole('link',{name:'Consoles',exact:true}).isVisible());
    await nav.getByRole('link',{name:'Retro Lab'}).click();
    await page.waitForURL(u=>u.pathname==='/retro-lab/');
    await page.locator('main h1').waitFor();await page.goto(url.href,{waitUntil:'load'});
   }
   const change=theme==='dark'?'light':'dark';
   const themeOptions=()=>page.locator(width<1024?'.gs-theme-menu':'.gs-theme-desk');
   async function pick(name){
     const options=themeOptions();
     if(width<1024) await options.locator('summary').click();
     await options.getByRole('button',{name,exact:true}).click();
     if(width<1024) assert(await options.locator('summary').evaluate(el=>document.activeElement===el));
   }
   await pick(change==='light'?'Claro':'Escuro');await page.reload();
   assert.equal(await page.locator('html').getAttribute('data-theme'),change);
   const selected=themeOptions().locator(`[data-theme-choice="${change}"]`);
   assert.equal(await selected.getAttribute('aria-pressed'),'true');
   await pick('Sistema');assert.equal(await page.locator('html').getAttribute('data-theme'),null);
   if(width<1024){
    const s=themeOptions().locator('summary');
    await s.focus();await page.keyboard.press('Enter');
    await themeOptions().getByRole('button',{name:'Claro',exact:true}).focus();
    await page.keyboard.press('Escape');
    assert.equal(await themeOptions().getAttribute('open'),null);
    assert(await s.evaluate(el=>document.activeElement===el));
   }
   assert.deepEqual(faults,[]);
   await ctx.close();console.log(width,theme,'OK');
  }
  await writeFile(files+'/checks.json',JSON.stringify(evidence,null,2)+'\n');
  console.log(evidence.length,'page and theme combinations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
