'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const base=process.env.GS_TEST_URL??'http://127.0.0.1:43504';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE});
 try{
  for(const width of [390,430,768,1024,1280,1440]){
    const c=await b.newContext({viewport:{width,height:900},colorScheme:width%2?'dark':'light',reducedMotion:'reduce'});
    const p=await c.newPage();
    try{
      for(const [route,variant] of [['/noticias/','story'],['/reviews/','review'],['/guias/','story'],['/retro-lab/','story'],['/','hardware']]){
        await p.goto(base+route,{waitUntil:'domcontentloaded'});
        const card=p.locator(`[data-ve-card="${variant}"]`).first();
        const primary=card.locator('[data-ve-card-link]');
        const href=await primary.getAttribute('href');
        await card.scrollIntoViewIfNeeded();
        const r=await card.boundingBox();
        assert(r&&r.width>0&&r.height>0,[route,width,variant].join(' '));
        const image=card.locator('img').first();const art=await image.boundingBox();
        assert(art&&art.width>0&&art.height>0,route);
        const click=await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('a')?.getAttribute('href'),{x:art.x+art.width/2,y:art.y+art.height/2});
        assert.equal(click,href,route+' image target');
        await primary.focus();
        assert.equal(await card.evaluate(el=>getComputedStyle(el).outlineStyle),'solid',route+' focus');
        await p.keyboard.press('Enter');await p.waitForURL(url=>url.pathname===href);
      }
    }finally{await c.close();}
  }
  const c=await b.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  try{
   const p=await c.newPage();
   await p.goto(base+'/consoles/');
   await p.getByRole('combobox',{name:'Fabricante',exact:true}).selectOption('sega');
   await p.getByRole('button',{name:'Aplicar filtros'}).click();
   await p.waitForURL('**/*fabricante=sega*');
   assert.match(await p.getByRole('main').innerText(),/3 consoles encontrados/);
  }finally{await c.close();}
  console.log('30 editorial card interactions and no-JS filter fallback verified.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
