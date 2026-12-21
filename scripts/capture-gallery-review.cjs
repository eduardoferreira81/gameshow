const fs=require('node:fs/promises');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const media=[14,19,21].map(n=>({slug:'collection-factorio-'+n,payload:{assetPath:'/assets/next-level/media/game-factorio-'+n+'.webp',alt:'Captura oficial de Factorio '+n,credit:'Wube Software · kit de imprensa, captura '+n+' · redimensionada e convertida para WebP',sourceUrl:'https://factorio.com/support/press-kit',verified:true,proof:'Press kit',license:'Editorial'}}));
 const article={slug:'factorio-automacao',title:'Factorio: o papel da logística na construção de fábricas',summary:'Factorio coloca a construção e a manutenção de uma fábrica no centro da experiência. O jogador combina recursos e máquinas para criar cadeias de produção.',body:'Factorio coloca a construção e a manutenção de uma fábrica no centro da experiência. O jogador combina recursos e máquinas para criar cadeias de produção.\nUma linha que funciona em pequena escala pode apresentar gargalos quando a demanda cresce.',content_type:'analysis',fact_state:'confirmed',published_at:'2026-12-18T12:00:00Z',metadata:{media:media[0].slug,mediaLayout:'gallery',mediaItems:media.map(m=>({media:m.slug})),profile:'theo-tatico',sources:[]}};
 const newsroom={publicGet:async()=>structuredClone(article),publicList:async()=>[article],publicRecords:async k=>k==='media'?media:[],publicRecord:async(k,s)=>k==='media'?media.find(m=>m.slug===s):k==='profile'?{slug:s,payload:{title:'Theo Tático'}}:null,publicCalendar:async()=>[]};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1360,height:900}});
  await page.goto('http://127.0.0.1:'+server.address().port+'/materias/factorio-automacao/');
  await page.locator('[data-ds-gallery]').waitFor();
  await page.locator('[data-ds-gallery] img').first().evaluate(i=>i.decode());
  await fs.mkdir('/tmp/gameshow-react-captures',{recursive:true});
  await page.locator('[data-ds-gallery]').scrollIntoViewIfNeeded();
  const emit=async name=>{const bytes=await page.screenshot({type:'jpeg',quality:45});const data=bytes.toString('base64');for(let i=0;i<data.length;i+=3000)console.log('GALLERY_CAPTURE_'+name+'_'+String(i/3000).padStart(4,'0')+' '+data.slice(i,i+3000));};
  const inspect=()=>page.evaluate(()=>({sheets:[...document.styleSheets].map(s=>s.href),elements:[...document.querySelectorAll('.ds-gallery,.ds-gallery__stage,.ds-gallery__slides,.ds-gallery img,.ds-gallery__controls,.ds-gallery__controls button,.ds-gallery__dialog,.ds-gallery__thumbs,.ds-gallery__thumbs img')].slice(0,25).map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {tag:e.tagName,cls:e.className,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),position:c.position,width:c.width,maxWidth:c.maxWidth,display:c.display,left:c.left,right:c.right,margin:c.margin,padding:c.padding}})}));
  console.log('GALLERY_GEOMETRY_ARTICLE '+JSON.stringify(await inspect())); await emit('ARTICLE');
  await page.screenshot({path:'/tmp/gameshow-react-captures/gallery-article.png'});
  await page.locator('[data-ds-gallery] a[data-image-zoom]').first().click();
  await page.getByRole('dialog',{name:'Imagem ampliada'}).waitFor();
  console.log('GALLERY_GEOMETRY_MODAL '+JSON.stringify(await inspect())); await emit('MODAL');
  await page.screenshot({path:'/tmp/gameshow-react-captures/gallery-modal.png'});
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
