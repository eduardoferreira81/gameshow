'use strict';
const assert=require('node:assert/strict');
const {mkdir,writeFile}=require('node:fs/promises');
const {chromium}=require('playwright-core');
const axeSource=require.resolve('axe-core/axe.min.js');
const url=new URL(process.env.GS_TEST_URL||'http://127.0.0.1:43329');
const widths=[360,390,768,1024,1440,1920];
const files=process.env.GS_CAPTURES||'/tmp/gs-v02-captures';
const other={
  noticia:'/materias/fortalezas-e-cidades/',review:'/materias/limiar-celeste/',
  retro:'/retro-lab/',personagem:'/materias/lia-vetor/',categoria:'/noticias/',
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
   const height=width<768?844:width===768?1024:1080;
   const ctx=await browser.newContext({viewport:{width,height},colorScheme:theme,ignoreHTTPSErrors:url.protocol==='https:',reducedMotion:'reduce'});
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
    assert.equal(await page.locator('meta[name=gameshow-build]').getAttribute('content'),'next-level-qa-v0.2');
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
     assert.equal(await page.locator('.nl-hero-art img').evaluate(img=>img.complete&&img.naturalWidth>0),true);
     await page.screenshot({path:`${files}/dobra-${width}-${theme}.png`,animations:'disabled'});
    }
    await page.addScriptTag({path:axeSource});
    const failures=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',
      values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(failures,[],JSON.stringify({label,width,theme,failures}));
    await page.screenshot({path:`${files}/${label}-${width}-${theme}.png`,fullPage:true,animations:'disabled'});
    evidence.push({label,width,theme,...check,axe:failures});
   }
   await page.goto(url.href);
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
   if(width<1024) {
    const menu=page.locator('.gs-mobile-menu summary');
    assert((await menu.boundingBox()).width>=44 && (await menu.boundingBox()).height>=44);
    await menu.focus();await page.keyboard.press('Enter');
    const nav=page.getByRole('navigation',{name:'Navegação móvel'});
    await nav.getByRole('link',{name:'Retro Lab'}).click();
    assert.match(page.url(),/retro-lab/);await page.goBack();
   }
   const picker=page.getByLabel('Tema',{exact:true});
   const change=theme==='dark'?'light':'dark';
   await picker.selectOption(change);await page.reload();
   assert.equal(await page.locator('html').getAttribute('data-theme'),change);
   await picker.selectOption('auto');assert.equal(await page.locator('html').getAttribute('data-theme'),null);
   assert.deepEqual(faults,[]);
   await ctx.close();console.log(width,theme,'OK');
  }
  await writeFile(files+'/checks.json',JSON.stringify(evidence,null,2)+'\n');
  console.log(evidence.length,'page and theme combinations');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
