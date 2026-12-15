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
  for(const width of [360,768,1440])for(const colorScheme of ['light','dark']){
    const c=await b.newContext({viewport:{width,height:900},colorScheme,bypassCSP:true});
    try{
      const p=await c.newPage();
      const articleRoutes=[['fortalezas-e-cidades','news','/noticias/'],['limiar-celeste','review','/reviews/'],['guias-da-comunidade','guide','/guias/']];
      for(const [slug,variant,section] of articleRoutes){
        const r=await p.goto(base+'/materias/'+slug+'/',{waitUntil:'load'});
        assert.equal(r.status(),200);
        assert.equal(await p.locator('main h1').count(),1);
        assert.equal(await p.getByRole('navigation',{name:'Localização'}).count(),1);
        assert.equal(await p.getByRole('navigation',{name:'Caminho',exact:true}).count(),0);
        assert.equal(await p.locator('main .gs-preview-notice').count(),1);
        assert.equal(await p.locator('article[data-ve-article="'+variant+'"]').count(),1);
        assert.equal(await p.locator('main aside a').getAttribute('href'),section);
        assert.equal(await p.locator('main figcaption a').getAttribute('href'),'/creditos/');
        assert.equal(await p.locator('main figure img').evaluate(async img=>{await img.decode(); return img.complete&&img.naturalWidth>0;}),true);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),slug);
        if(variant==='review') assert.match(await p.locator('.ve-article__review-score [aria-label]').getAttribute('aria-label'),/Nota demonstrativa/);
        if(variant==='guide') assert.equal(await p.locator('.gs-byline a').getAttribute('href'),'/redacao/lia-vetor/');
        await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const errors=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(x=>x.target)]));
        assert.deepEqual(errors,[],JSON.stringify({slug,width,colorScheme,errors}));
      }
      for(const [route,style] of [['noticias','desk'],['reviews','critique'],['retro-lab','lab'],['guias','desk']]){
        const r=await p.goto(base+'/'+route+'/',{waitUntil:'load'});
        assert.equal(r.status(),200);
        assert.equal(await p.locator('main h1').count(),1);
        assert.equal(await p.locator('main .gs-preview-notice').count(),1);
        assert.equal(await p.locator('main .ve-masthead--'+style).count(),1);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route);
        if(route==='retro-lab'){
          const nav=p.getByRole('navigation',{name:'Áreas do Retro Lab'});
          assert.equal(await nav.getByRole('link').count(),4);
          assert.equal(await p.locator('main a[href="/retro-lab/"]').count(),0);
          for(const id of ['rom-hacks','homebrews','traducoes','em-andamento']){
            await nav.locator('a[href="#'+id+'"]').click();
            assert.equal(new URL(p.url()).hash,'#'+id);
            assert.equal(await p.evaluate(()=>document.activeElement.id),id);
          }
        }
        if(route==='reviews'&&width===1440){
          const cards=await p.locator('[data-ve-card="review"]').all();
          const [a,b]=await Promise.all(cards.map(x=>x.boundingBox()));
          assert(Math.abs(a.y-b.y)<1 && b.x>a.x+a.width);
        }
        await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
        const errors=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.map(x=>x.target)]));
        assert.deepEqual(errors,[],JSON.stringify({route,width,colorScheme,errors}));
      }
    } finally {await c.close();}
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
  console.log('30 card interactions, 42 section/article accessibility checks and no-JS fallback verified.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
