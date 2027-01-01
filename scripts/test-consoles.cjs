const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {source:axe}=require('axe-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']});
 try{
 const base=process.env.GS_TEST_URL ?? 'http://127.0.0.1:43489';
 for(const width of [360,390,768,1024,1440,1920]){
 for(const theme of ['light','dark']){
 const context=await browser.newContext({viewport:{width,height:900},colorScheme:theme,bypassCSP:true});
 const p=await context.newPage();
 for(const route of ['/plataformas/','/plataformas/sega-saturn/','/plataformas/nintendo-64/ficha/']){
   await p.goto(base+route);await p.locator('h1').waitFor();
   await p.evaluate(async()=>{await document.fonts.ready;for(const i of document.querySelectorAll('main img')) {i.loading='eager';await i.decode();}});
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,[width,theme,route].join(' '));
   const photos=await p.locator('.gs-console-photo img').evaluateAll(xs=>xs.map(x=>({loaded:x.complete&&x.naturalWidth>0,fit:getComputedStyle(x).objectFit})));
   assert.ok(photos.length&&photos.every(x=>x.loaded&&x.fit==='contain'));
   const alfa=await p.locator('.gs-console-photo img').evaluateAll(xs=>xs.map(img=>{
     const c=document.createElement('canvas');c.width=64;c.height=64;
     const ctx=c.getContext('2d');ctx.drawImage(img,0,0,64,64);
     const rgba=ctx.getImageData(0,0,64,64).data;
     let transparent=false,opaque=false;
     for(let i=3;i<rgba.length;i+=4){if(rgba[i]<4)transparent=true;if(rgba[i]>250)opaque=true;}
     return transparent&&opaque;
   }));
   assert.ok(alfa.every(Boolean), 'Foto sem transparência alfa real: '+route);

   if(width===390||width===1440){
     await p.addScriptTag({content:axe});
     const result=await p.evaluate(()=>axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
     assert.deepEqual(result.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[],route);
     await p.screenshot({path:(process.env.GS_CAPTURES ?? '/tmp')+'/'+route.replaceAll('/','_')+width+'-'+theme+'.png',fullPage:true});
   }
 }
 await p.goto(base+'/plataformas/?pagina=2');
 await p.locator('.gs-console-card').first().waitFor();
 assert.match(p.url(),/pagina=2/);
 await p.goto(base+'/plataformas/');
 const maker=p.getByRole('combobox',{name:'Fabricante',exact:true});
 await maker.focus(); await p.keyboard.press('Enter');
 await p.getByRole('option',{name:'Sega',exact:true}).click();
 const gen=p.getByRole('combobox',{name:'Geração',exact:true});
 await gen.focus(); await p.keyboard.press('Enter');
 await p.getByRole('option',{name:'5ª geração',exact:true}).click();
 await gen.focus(); await p.keyboard.press('Enter');
 await p.keyboard.press('Home'); await p.keyboard.press('Escape');
 assert.equal(await gen.getAttribute('aria-expanded'),'false');
 assert.ok(await gen.evaluate(el=>el===document.activeElement));
 await p.getByRole('button',{name:'Aplicar filtros'}).click();
 await p.waitForURL('**/*fabricante=sega&geracao=5*');
 assert.match(await p.getByRole('main').innerText(),/1 console encontrado/);
 assert.equal(await p.getByRole('link',{name:/^Nintendo 64/}).count(),0);
 await p.getByRole('link',{name:'Limpar filtros',exact:true}).click();
 await p.waitForURL('**/plataformas/');
 await p.getByRole('searchbox',{name:'Buscar console'}).fill('Nintendo 64');
 await p.getByRole('button',{name:'Aplicar filtros'}).click();
 await p.waitForURL('**/*q=Nintendo+64*');
 await p.locator('.gs-console-card[href="/plataformas/nintendo-64/ficha/"]').focus();
 await p.keyboard.press('Enter');
 await p.waitForURL('**/plataformas/nintendo-64/ficha/');
 assert.match(await p.getByRole('main').innerText(),/32,93 milhões/);
 await context.close();
 console.log(width,theme,'OK');
 }
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
