const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const {ArticleGallery}=await import('../design-system/article-media.mjs');
 const {createElement:h}=await import('react');
 const {renderToStaticMarkup}=await import('react-dom/server');
 const assets=path.resolve(__dirname,'../wp-content/themes/gameshow/design-system');
 const images=[14,19,21].map(n=>({assetPath:'/assets/next-level/media/game-factorio-'+n+'.webp',alt:'Cena '+n,credit:'Crédito '+n}));
 const markup=renderToStaticMarkup(h(ArticleGallery,{images}));
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.url==='/'){
    res.setHeader('Content-Type','text/html');
    return res.end('<!doctype html><html data-direction="next-level" data-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/editorial-ui.css"><link rel="stylesheet" href="/article-gallery.css"><style>body{margin:0}article{box-sizing:border-box;max-width:1000px;margin:0 auto;padding:42px}p{margin:0}@media(max-width:800px){article{padding:16px}}</style></head><body><article class="ve-article"><p id="reading">Texto</p>'+markup+'</article><script defer src="/article-gallery.js"></script></body></html>');
   }
   const name=req.url.startsWith('/assets/next-level/media/')?'media/'+path.basename(req.url):path.basename(req.url);
   res.setHeader('Content-Type',name.endsWith('.css')?'text/css':name.endsWith('.js')?'text/javascript':'image/webp');
   res.end(await fs.readFile(path.join(assets,name)));
  }catch{res.statusCode=404;res.end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.locator('.ds-gallery img').first().evaluate(img=>img.decode());
  await page.waitForFunction(()=>{const s=document.querySelector('.ds-gallery__stage'),img=s.querySelector('img'),b=s.querySelector('[data-gallery-prev]');return s.style.getPropertyValue('--gallery-image-height')&&Math.abs(b.getBoundingClientRect().top+b.getBoundingClientRect().height/2-img.getBoundingClientRect().top-img.getBoundingClientRect().height/2)<3;});
  const bounds=await page.evaluate(()=>{
   const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,height:r.height};};
   return {text:box('#reading'),image:box('.ds-gallery img'),prev:box('[data-gallery-prev]'),next:box('[data-gallery-next]')};
  });
  assert.ok(Math.abs(bounds.text.left-bounds.image.left)<2,'image aligns with text');
  assert.ok(Math.abs(bounds.text.right-bounds.image.right)<2,'image fills reading width');
  assert.ok(bounds.prev.left>=bounds.image.left&&bounds.next.right<=bounds.image.right,'arrows stay inside image');
  assert.ok(Math.abs(bounds.prev.top+bounds.prev.height/2-bounds.image.top-bounds.image.height/2)<3,'arrows centered');
  const assertArrow=async(arrow)=>{
   await page.mouse.move(0,0);
   const appearance=()=>arrow.evaluate(el=>{const s=getComputedStyle(el);return {bg:s.backgroundColor,radius:s.borderRadius,shadow:s.boxShadow,color:s.color};});
   await page.waitForFunction(el=>getComputedStyle(el).color==='rgba(255, 255, 255, 0.65)',await arrow.elementHandle());
   assert.deepEqual(await appearance(),{bg:'rgba(0, 0, 0, 0)',radius:'0px',shadow:'none',color:'rgba(255, 255, 255, 0.65)'});
   await arrow.hover();
   await page.waitForFunction(el=>getComputedStyle(el).color==='rgb(255, 255, 255)',await arrow.elementHandle());
   const hovered=await appearance();
   assert.equal(hovered.bg,'rgba(0, 0, 0, 0)');
   assert.equal(hovered.radius,'0px');
   assert.equal(hovered.shadow,'none');
   assert.equal(await arrow.evaluate(el=>getComputedStyle(el).outlineStyle),'none');
  };
  await assertArrow(page.locator('[data-gallery-next]'));
  console.log('Gallery accessibility:',await page.locator('.ds-gallery').ariaSnapshot());
  await page.locator('[data-gallery-next]').click();
  assert.equal(await page.locator('[data-gallery-slide]:visible img').getAttribute('alt'),'Cena 19');
  assert.equal(await page.locator('.ds-gallery__thumbs').count(),0);
  await page.getByRole('link',{name:'Ampliar imagem: Cena 19'}).click();
  const dialog=page.getByRole('dialog',{name:'Imagem ampliada'});
  await dialog.waitFor();
  assert.equal(await dialog.locator('.ds-gallery__thumbs button').count(),3);
  await assertArrow(dialog.getByRole('button',{name:'Imagem anterior'}));
  await dialog.getByRole('button',{name:'Imagem 3'}).click();
  assert.equal(await dialog.locator('figure img').getAttribute('alt'),'Cena 21');
  await dialog.getByRole('button',{name:'Imagem anterior'}).click();
  assert.equal(await dialog.locator('figure img').getAttribute('alt'),'Cena 19');
  await page.keyboard.press('Escape');
  assert.equal(await dialog.count(),0);
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>{
   const img=document.querySelector('.ds-gallery [data-gallery-slide]:not([hidden]) img').getBoundingClientRect();
   const b=document.querySelector('[data-gallery-next]').getBoundingClientRect();
   return Math.abs(b.top+b.height/2-img.top-img.height/2)<3;
  });
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile overflow');
  const mobile=await page.evaluate(()=>{
   const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,height:r.height};};
   return {image:rect('.ds-gallery [data-gallery-slide]:not([hidden]) img'),prev:rect('[data-gallery-prev]'),next:rect('[data-gallery-next]')};
  });
  assert.ok(mobile.prev.left>=mobile.image.left&&mobile.next.right<=mobile.image.right,'mobile arrows stay inside image');
  assert.ok(Math.abs(mobile.next.top+mobile.next.height/2-mobile.image.top-mobile.image.height/2)<3,'mobile arrows centered');
  console.log('Gallery accessibility:',await page.locator('.ds-gallery').ariaSnapshot());
  await page.locator('[data-gallery-next]').click();
  assert.equal(await page.locator('[data-gallery-slide]:visible img').getAttribute('alt'),'Cena 21');
  console.log('Gallery desktop, modal and mobile passed');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
