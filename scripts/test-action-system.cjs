'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const origin=process.env.GS_TEST_URL??'http://127.0.0.1:43339';
const routes=['/','/noticias/','/reviews/','/guias/','/retro-lab/','/plataformas/','/plataformas/sega-saturn/','/busca/','/design-system/'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']});
 try{
  for(const width of [360,390,768,1024,1440,1920])for(const colorScheme of ['light','dark']){
   const p=await browser.newPage({viewport:{width,height:900},colorScheme});
   for(const route of routes){
    const r=await p.goto(origin+route,{waitUntil:'domcontentloaded'});
    assert.equal(r.status(),200,route);
    assert.match((await r.allHeaders())['x-robots-tag'],/noindex/u);
    assert.equal(await p.locator('.gs-preview-notice,.nl-button').count(),0,route);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,route+' overflow');
   }
   const bench=p.locator('.ds-action-bench');
   assert.equal(await bench.locator('[data-variant][data-size]').count(),30);
   const loaded=await p.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('800 18px "Barlow Condensed"');});assert.equal(loaded,true);
   const state=await bench.locator('[data-state="focus"]').evaluate(node=>getComputedStyle(node).outlineStyle);assert.equal(state,'solid');
   const busy=bench.getByRole('button',{name:'Carregando…'});assert.equal(await busy.isDisabled(),true);assert.equal(await busy.getAttribute('aria-busy'),'true');
   const box=await bench.getByRole('button',{name:'XL',exact:true}).first().boundingBox();assert(box.height>=64);
   const target=bench.getByRole('link',{name:'Abrir biblioteca'});
   await target.focus();assert.equal(await target.evaluate(el=>getComputedStyle(el).outlineStyle),'solid');
   await p.keyboard.press('Enter');await p.waitForURL('**/plataformas/');
   await p.goto(origin+'/');
   const primary=p.locator('.gs-hero .ds-action[data-variant=primary]');const outline=p.locator('.gs-hero .ds-action[data-variant=outline]');
   const fill=loc=>loc.evaluate(el=>getComputedStyle(el,'::after').backgroundColor);
   assert.notEqual(await fill(primary),await fill(outline));
   const contrast=locator=>locator.evaluate(el=>{
    const channels=rgb=>rgb.match(/\d+(?:\.\d+)?/gu).slice(0,3).map(Number);
    const lum=rgb=>channels(rgb).reduce((sum,x,i)=>{
     const value=x/255;return sum+[.2126,.7152,.0722][i]*(value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
    },0);
    const a=lum(getComputedStyle(el).color),b=lum(getComputedStyle(el,'::after').backgroundColor);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   });
   assert(await contrast(primary)>=4.5,'primary contrast');
   assert(await contrast(outline)>=4.5,'outline contrast');
   await primary.hover();assert.notEqual(await fill(primary),'rgb(197, 245, 42)');
   await p.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await primary.locator('span.ds-action__content').evaluate(el=>getComputedStyle(el).transform),'none');
   assert.match(await p.locator('.gs-hero-heading .nl-label').textContent(),/Demonstração editorial/u);
   assert.match(await p.locator('#news-status').textContent(),/nenhum dado é enviado/u);
   assert.equal(await p.locator('.gs-newsletter button').isDisabled(),true);
   const email=await p.locator('.gs-newsletter input').boundingBox(),send=await p.locator('.gs-newsletter button').boundingBox();
   assert(width<768?send.y>=email.y+email.height+8:send.x>=email.x+email.width+8);
   await p.close();
  }
  console.log('108 route checks, plus action states, focus, reduced motion and newsletter across 12 viewport/theme combinations.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
