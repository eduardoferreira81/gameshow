import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import axeCore from 'axe-core';
const axe=axeCore.source;
import {createGameshow} from '../server/app.mjs';

const server=createGameshow();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const base=process.env.GS_TEST_URL??'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']});
const widths=[360,390,768,1024,1199,1440,1920];
try {
 for(const width of widths) for(const colorScheme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},colorScheme,bypassCSP:true});
  const page=await context.newPage();
  const faults=[];
  page.on('pageerror',e=>faults.push(e.message));
  try{
   await page.goto(base+'/',{waitUntil:'networkidle'});
   await page.evaluate(async()=>{await document.fonts.ready;for(const image of document.images){image.loading='eager';await image.decode();}});
   assert.equal(await page.locator('main h1').count(),1);
   assert.equal(await page.locator('.home-rail .ds-rail-card').count(),3);
   assert.equal(await page.locator('.home-news-cards .ds-card').count(),3);
   assert.equal(await page.locator('.ds-team-card').count(),4);
   assert.equal(await page.locator('.ds-calendar li').count(),3);
   assert.equal(await page.locator('.home-news-cards .ds-surface').count(),3);
   assert.equal(await page.locator('.home-reviews .ds-surface').count(),2);
   assert.equal(await page.locator('.ds-more-grid .ds-surface').count(),4);
   const surfaceStyles=await page.evaluate(()=>['.ds-card','.ds-review-card','.ds-more-card','.ds-team-card','.ds-feature-card','.ds-hardware-card'].map(selector=>{
    const style=getComputedStyle(document.querySelector(selector));
    return [style.backdropFilter,style.boxShadow];
   }));
   for(const style of surfaceStyles) assert.deepEqual(style,surfaceStyles[0],'shared card material '+width);
   assert.equal(await page.locator('.home-news-cards .ds-card').first().evaluate(el=>getComputedStyle(el).padding),'0px');

   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
   const finish=await page.evaluate(async()=>{
    const hero=document.querySelector('.home-hero__art');
    const panel=document.querySelector('.editorial-home .ds-panel');
    const more=document.querySelector('.ds-more-card');
    const brush=await fetch('/assets/next-level/editorial-brush.svg');
    return {hero:getComputedStyle(hero).clipPath,glass:getComputedStyle(panel).backdropFilter,
      more:getComputedStyle(more).boxShadow,brush:brush.ok};
   });
   assert.equal(finish.brush,true);
   assert.match(finish.glass,/blur/);
   assert.notEqual(finish.more,'none');
   assert.equal(finish.hero,'none');
   const active=page.locator('.nl-desktop-nav [aria-current="page"]');
   if(await active.isVisible()) assert.notEqual(await active.evaluate(el=>getComputedStyle(el,'::before').backgroundColor),'rgba(0, 0, 0, 0)');

   if(await page.locator('.gs-theme-menu summary').isVisible()) await page.locator('.gs-theme-menu summary').click();
   await page.getByRole('button',{name:'Claro',exact:true}).click();
   assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
   await page.reload();
   assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
   if(await page.locator('.gs-theme-menu summary').isVisible()) await page.locator('.gs-theme-menu summary').click();
   await page.getByRole('button',{name:'Escuro',exact:true}).click();
   assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
   const links=await page.locator('main a[href^="/previa/"],main .ds-team-card a').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')));
   for(const link of new Set(links)){
    const response=await context.request.get(base+link.split('#')[0]);
    assert.equal(response.status(),200,link);
   }
   if([390,1199].includes(width)){
    await page.addScriptTag({content:axe});
    const violations=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
    assert.deepEqual(violations,[],JSON.stringify({width,colorScheme,violations}));
   }
   if(process.env.GS_CAPTURES&&[390,1199].includes(width)){
    await mkdir(process.env.GS_CAPTURES,{recursive:true});
    await page.screenshot({path:process.env.GS_CAPTURES+'/editorial-'+width+'-dark.png',fullPage:true});
   }
   await page.goto(base+'/consoles/');
   assert.equal(await page.getByRole('combobox',{name:'Fabricante',exact:true}).count(),1);
   assert.deepEqual(faults,[]);
   console.log('Editorial UI',width,colorScheme,'OK');
  }finally{await context.close()}
 }
}finally{await browser.close();server.close()}
