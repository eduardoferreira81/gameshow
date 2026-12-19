// Browser smoke test against a disposable in-memory newsroom.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const {createNewsroomBrowser}=await import('../cms/newsroom-browser.mjs');
 const article={slug:'teste',title:'Matéria de teste',summary:'Resumo editorial',body:'Texto.',content_type:'news',fact_state:'confirmed',metadata:{platforms:[],sources:[]}};
 const newsroom={publicList:async type=>!type||type==='news'?[article]:[],publicGet:async()=>article,
  publicRecords:async()=>[],publicRecord:async()=>null,publicCalendar:async()=>[]};
 const admin=createNewsroomBrowser({auth:{},newsroom,origin:'https://example.test',csrfKey:Buffer.alloc(32,1),
  authBrowser:async()=>false,assets:'/assets/next-level/',pool:{}});
 const server=createGameshow({fullPreview:true,newsroom,admin}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:'+server.address().port,layouts=new Set();
  for(const theme of ['arcade-ink','signal','museum','prism','broadcast']){
   await page.goto(base+'/?tema-preview='+theme);
   assert.equal(await page.locator('html').getAttribute('data-gs-theme'),theme);
   assert.equal(await page.locator('.gs-controller-mark').count(),2);
   layouts.add(await page.locator('.edition-home > div:nth-child(2)').getAttribute('class'));
   assert.equal(await page.locator('.edition-story h1').count(),1);
   assert.ok((await page.locator('nav.nl-desktop-nav a').first().getAttribute('href')).includes('tema-preview='+theme));
  }
  assert.equal(layouts.size,5);
  await page.route('**/api/cms/**',async route=>{
   const path=new URL(route.request().url()).pathname;
   await route.fulfill({json:path.endsWith('/session')?{role:'admin',csrf:'test'}:[]});
  });
  await page.goto(base+'/redacao/admin/');
  await page.locator('#nr-nav').getByRole('button',{name:'Aparência',exact:true}).click();
  await page.locator('.nr-theme').first().waitFor();
  assert.equal(await page.locator('.nr-theme').count(),6);
  await page.locator('#nr-nav').getByRole('button',{name:'Mídia',exact:true}).click();
  await page.locator('.nr-help').waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
