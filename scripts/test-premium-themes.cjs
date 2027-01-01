// Browser smoke test against a disposable in-memory newsroom.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
 const {createGameshow}=await import('../server/app.mjs');
 const {createNewsroomBrowser}=await import('../cms/newsroom-browser.mjs');
 const article={slug:'teste',published_at:'2026-12-20T12:00:00Z',title:'Matéria de teste',summary:'Resumo editorial',body:'Texto.',content_type:'news',fact_state:'confirmed',metadata:{media:'cover',platforms:[],sources:[]}};
 const media={slug:'cover',payload:{assetPath:'/assets/next-level/media/game-factorio-14.webp',alt:'Captura de jogo',verified:true,proof:'fonte',license:'licença'}};
 let menuRecord=null;
 const newsroom={publicList:async type=>!type||type==='news'?[article]:[],publicGet:async()=>article,
  publicRecords:async kind=>kind==='media'?[media]:[],publicRecord:async(kind,key)=>kind==='settings'&&key==='site-menu'?menuRecord:null,publicCalendar:async()=>[]};
 const admin=createNewsroomBrowser({auth:{},newsroom,origin:'https://example.test',csrfKey:Buffer.alloc(32,1),
  authBrowser:async()=>false,assets:'/assets/next-level/',pool:{}});
 const server=createGameshow({fullPreview:true,newsroom,admin}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:'+server.address().port,layouts=new Set(),accents=new Set();
  for(const theme of ['arcade-ink','signal','museum','prism','broadcast']){
   await page.goto(base+'/?tema-preview='+theme);
   assert.equal(await page.locator('html').getAttribute('data-gs-theme'),theme);
   assert.equal(await page.locator('.pc-header').count(),1);
   accents.add(await page.locator('body').evaluate(e=>getComputedStyle(e).getPropertyValue('--pc-accent').trim()));
   assert.equal(await page.locator('.pc-footer').count(),1);
   layouts.add(await page.locator('.pc-home').first().getAttribute('class'));
   assert.ok((await page.locator('.iv-nav a').first().getAttribute('href')).includes('tema-preview='+theme));
   const cover=page.locator('.pc-lead img').first();
   await cover.waitFor();
   assert.ok(await cover.evaluate(e=>e.complete && e.naturalWidth>0));
   await page.goto(base+'/materias/teste/?tema-preview='+theme);
   assert.equal(await page.locator('.iv-reading h1').count(),1);
   await page.goto(base+'/noticias/?tema-preview='+theme);
   assert.equal(await page.locator('.iv-directory h1').count(),1);
   await page.setViewportSize({width:390,height:844});
   await page.goto(base+'/?tema-preview='+theme);
   assert.ok(await page.locator('.iv-menu').isVisible());
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
   await page.setViewportSize({width:1440,height:900});
  }
  assert.equal(layouts.size,5);assert.equal(accents.size,5);
  await page.goto(base+'/?comparar-layouts=1');
  assert.equal(await page.locator('.gx-gallery-card').count(),10);
  const concepts=['aaa','network','interactive','arena','universe','mosaic','chronicle','studio','command','versus'];
  for(const theme of concepts){
   await page.goto(base+'/?tema-preview='+theme);
   assert.equal(await page.locator('html').getAttribute('data-gs-theme'),theme);
   assert.equal(await page.locator('.gx-header').count(),1);
   assert.equal(await page.locator('.gx-footer').count(),1);
   assert.ok(await page.locator('.gx-main h1').count());
   assert.equal(await page.locator('.gx-lead .gx-read').count(),0,theme+' redundant hero action');
   assert.ok(await page.locator('link[href="/assets/site-components-config.css"]').count(),theme+' CMS design settings');
   const radius=await page.locator('.gx-lead>a').first().evaluate(e=>getComputedStyle(e).borderTopLeftRadius);
   assert.equal(radius,'2px',theme+' shared card radius');
   const checkChrome=async()=>{
    const chrome=await page.evaluate(()=>{
     const h=document.querySelector('.gx-header'),f=document.querySelector('.gx-footer'),tools=h.querySelector('.gx-header-tools'),flags=tools.querySelector('.gs-language');
     const br=h.querySelector('.gx-brand').getBoundingClientRect(),fr=flags.getBoundingClientRect(),tr=tools.getBoundingClientRect(),hr=h.getBoundingClientRect(),a=flags.querySelector('[aria-current]');
     return {gap:fr.left-br.right,right:hr.right-tr.right,brandTop:br.top,flagsTop:fr.top,active:getComputedStyle(a).backgroundColor,underline:getComputedStyle(a,'::after').height,header:getComputedStyle(h).backgroundColor,footer:getComputedStyle(f).backgroundColor,groups:f.querySelectorAll('.gx-footer-main nav').length};
    });
    assert.ok(chrome.gap>=64||Math.abs(chrome.brandTop-chrome.flagsTop)>40,theme+' brand separation '+JSON.stringify(chrome));
    assert.ok(chrome.right<90,theme+' tools should be right aligned '+JSON.stringify(chrome));
    assert.equal(chrome.active,'rgba(0, 0, 0, 0)',theme+' active language');
    assert.equal(chrome.underline,'2px',theme+' language underline');
    assert.equal(chrome.header,chrome.footer,theme+' cohesive chrome');
    assert.equal(chrome.groups,3,theme+' footer groups');
   };
   await checkChrome();
   if(['aaa','interactive'].includes(theme) && await page.locator('[data-gx-slide]').count()>1){
    await page.locator('[data-gx-next]').click();
    assert.equal(await page.locator('[data-gx-slide]:not([hidden])').count(),1);
    await page.locator('[data-gx-prev]').click();
   }
   await page.goto(base+'/materias/teste/?tema-preview='+theme);
   assert.equal(await page.locator('.gx-inner').count(),1);
   await page.goto(base+'/noticias/?tema-preview='+theme);
   assert.ok(await page.locator('.ds-page-header').isVisible());
   assert.equal(await page.locator('.ds-publication-day').count(),1);
   assert.equal(await page.locator('main .gs-view-switch').count(),0);
   await page.locator('.gx-header .gx-modes [data-theme-choice="light"]').first().click();
   assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
   await checkChrome();
   await page.locator('.gx-header .gs-header-search>summary').click();
   assert.ok(await page.locator('.gs-header-search__panel input[type=search]').isVisible(),theme+' light search');
   await page.locator('.gx-header .gs-header-search>summary').click();
   await page.locator('.gx-header .gx-modes [data-theme-choice="dark"]').first().click();
   await page.setViewportSize({width:390,height:844});
   await page.goto(base+'/?tema-preview='+theme);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),theme+' mobile overflow');
   assert.equal(await page.locator('.gx-header-tools > .gs-language').isVisible(),false,theme+' mobile flags belong in menu');
   await page.locator('.gx-menu summary').click();
   assert.ok(await page.locator('.gx-menu-panel .gs-language').isVisible(),theme+' mobile languages');
   assert.ok(await page.locator('.gx-menu-panel .gx-modes').isVisible(),theme+' mobile modes');
   await page.locator('.gx-menu summary').click();
   await page.setViewportSize({width:1440,height:900});
  }
  let proposalPending=true,decisionAttempts=0;
  await page.route('**/api/cms/**',async route=>{
   const url=new URL(route.request().url()),path=url.pathname;
   const game={slug:'teste',state:'published',revision:1,payload:{title:'Jogo de teste',description:'Descrição',platforms:['PC']}};
   if(path.endsWith('/record')&&route.request().method()==='POST'){
    const data=route.request().postDataJSON();
    if(data.slug==='site-menu'){assert.equal(data.state,'published');menuRecord={slug:'site-menu',state:'published',revision:(menuRecord?.revision??0)+1,payload:data.payload};return route.fulfill({json:menuRecord});}
   }
   if(path.endsWith('/records')&&url.searchParams.get('kind')==='settings')return route.fulfill({json:menuRecord?[menuRecord]:[]});
   if(path.endsWith('/decide')){
    decisionAttempts++;
    if(decisionAttempts===1)return route.fulfill({status:409,json:{error:'SEPARATION',message:'Responsável independente necessário.'}});
    const data=route.request().postDataJSON();assert.ok(data.overrideReason);proposalPending=false;return route.fulfill({json:{accepted:true}});
   }
   if(path.endsWith('/proposals'))return route.fulfill({json:proposalPending?[{id:1,slug:'teste',reason:'Correção',payload:{title:'Título corrigido',summary:'Resumo',body:'Texto'}}]:[]});
   await route.fulfill({json:path.endsWith('/session')?{role:'admin',csrf:'test'}:
    path.endsWith('/records')&&url.searchParams.get('kind')==='game'?[game]:
    path.endsWith('/records')&&url.searchParams.get('kind')==='media'?[{slug:'cena',gameSlugs:['teste'],state:'published',payload:{verified:true,proof:'fonte',license:'licença',alt:'Cena teste',credit:'Crédito teste',assetPath:'/assets/next-level/media/game-factorio-14.webp'}}]:[]});
  });
  await page.goto(base+'/redacao/admin/');
  const header=page.locator('.nr-header');
  const headerHeight=async()=> (await header.boundingBox()).height;
  const closedHeight=await headerHeight();
  await page.locator('.nr-version-info summary').click();
  await page.locator('.nr-version-popover').waitFor();
  assert.equal(await headerHeight(),closedHeight,'version details must not resize header');
  await page.locator('.nr-version-info summary').press('Escape');
  await page.getByRole('button',{name:'English',exact:true}).click();
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  await page.getByRole('button',{name:'Español',exact:true}).click();
  assert.equal(await page.locator('html').getAttribute('lang'),'es');
  await page.getByRole('button',{name:'Português',exact:true}).click();
  assert.equal(await page.locator('html').getAttribute('lang'),'pt-BR');
  await page.locator('#nr-nav').getByRole('button',{name:'Aparência',exact:true}).click();
  await page.locator('.nr-theme').first().waitFor();
  assert.equal(await page.locator('.nr-theme').count(),11);
  await page.locator('#nr-nav').getByRole('button',{name:'Design system',exact:true}).click();
  const gallery=page.frameLocator('.nr-ds-gallery');
  await gallery.locator('[data-component="companyBadge"]').waitFor();
  assert.equal(await gallery.locator('.gs-company-badge').count()>=3,true);
  await gallery.locator('[data-component="companyBadge"]').click();
  assert.equal(await page.locator('select[name="component"]').inputValue(),'companyBadge');
  await page.frameLocator('.nr-ds-preview').locator('.gs-company-badge').first().waitFor();
  await gallery.locator('[data-component="actionPrimary"]').click();
  await page.frameLocator('.nr-ds-preview').locator('.ds-action[data-variant="primary"]').waitFor();
  await page.getByRole('combobox',{name:'Modo da prévia'}).click();
  await page.getByRole('option',{name:'Escuro',exact:true}).click();
  await page.frameLocator('.nr-ds-preview').locator('html[data-theme="dark"]').waitFor();
  await page.locator('#nr-nav').getByRole('button',{name:'Menus e Navegação',exact:true}).click();
  const menuRow=id=>page.locator('[data-menu-id="'+id+'"]');
  await menuRow('noticias').locator('summary').click();
  await menuRow('noticias').locator('[name="menu-label-pt-BR"]').fill('Últimas');
  await menuRow('noticias').locator('[name="menu-label-en"]').fill('Latest');
  await menuRow('noticias').locator('[name="menu-label-es"]').fill('Actualidad');
  await menuRow('reviews').getByRole('checkbox',{name:'Visível'}).uncheck();
  await menuRow('consoles').getByRole('button',{name:'Mover para cima'}).click();
  assert.ok((await page.locator('.nr-menu-preview-content').innerText()).includes('Últimas'));
  assert.ok(!(await page.locator('.nr-menu-preview-content').innerText()).includes('Reviews'));
  await page.getByRole('button',{name:'Adicionar item',exact:true}).click();
  const child=page.locator('.nr-menu-row').last();
  await child.locator('[name="menu-label-pt-BR"]').fill('Saturn');
  await child.locator('[name="menu-label-en"]').fill('Saturn');
  await child.locator('[name="menu-label-es"]').fill('Saturn');
  await child.locator('[name="menu-href"]').fill('/plataformas/sega-saturn/ficha/');
  await child.getByRole('combobox',{name:'Submenu de'}).click();
  await page.getByRole('option',{name:'Plataformas',exact:true}).click();
  await page.getByRole('button',{name:'Rodapé',exact:true}).click();
  await menuRow('consoles').getByRole('checkbox',{name:'Visível'}).uncheck();
  // Local preview has not changed the published configuration.
  assert.equal(menuRecord,null);
  await page.getByRole('button',{name:'Publicar menus',exact:true}).click();
  await page.locator('dialog[open]').getByRole('button',{name:'Confirmar',exact:true}).click();
  await page.getByText('Menus publicados.',{exact:true}).waitFor();
  assert.equal(menuRecord.payload.header.find(i=>i.id==='reviews').enabled,false);
  assert.equal(menuRecord.payload.footer.find(i=>i.id==='consoles').enabled,false);
  assert.equal(menuRecord.payload.header.find(i=>i.labels.en==='Saturn').parent,'consoles');
  assert.ok(menuRecord.payload.header.findIndex(i=>i.id==='consoles')<menuRecord.payload.header.findIndex(i=>i.id==='hardware'));
  const publicPage=await browser.newPage({viewport:{width:390,height:844}});
  await publicPage.setViewportSize({width:390,height:844});
  await publicPage.goto(base+'/noticias/?lang=en');
  await publicPage.locator('.gs-mobile-menu>summary').click();
  assert.equal(await publicPage.locator('.gs-mobile-menu [data-gs-menu-item="reviews"]').count(),0);
  assert.equal(await publicPage.locator('.gs-mobile-menu [data-gs-menu-item="noticias"]').innerText(),'Latest');
  await publicPage.locator('.gs-mobile-menu [data-gs-menu-group="consoles"]>summary').click();
  assert.ok(await publicPage.locator('.gs-mobile-menu .gs-menu-submenu').getByText('Saturn',{exact:true}).isVisible());
  assert.equal(await publicPage.locator('footer [data-gs-menu-item="consoles"]').count(),0);
  assert.ok(await publicPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await publicPage.close();
  menuRecord=null;

  await page.locator('#nr-nav').getByRole('button',{name:'Correções',exact:true}).click();
  await page.getByRole('button',{name:'Aceitar e publicar',exact:true}).click();
  await page.locator('dialog[open] textarea').fill('Informações conferidas.');
  await page.locator('dialog[open]').getByRole('button',{name:'Aceitar e publicar'}).click();
  await page.locator('dialog[open] textarea').fill('Exceção editorial justificada.');
  await page.locator('dialog[open]').getByRole('button',{name:'Autorizar e publicar'}).click();
  await page.getByText('Correção publicada.',{exact:true}).waitFor();
  assert.equal(decisionAttempts,2);
  for(const name of ['Mídia de jogos','Mídia de consoles','Outras mídias']){
   await page.locator('#nr-nav').getByRole('button',{name,exact:true}).click();
   await page.locator('.nr-guide').waitFor();
  }
  await page.locator('#nr-nav').getByRole('button',{name:'Jogos',exact:true}).click();
  await page.getByText('Jogo de teste',{exact:true}).waitFor();
  assert.equal(await page.locator('.nr-badge').first().innerText(),'Publicado');
  assert.equal(await page.locator('.nr-version').first().innerText(),'Versão 1');
  assert.match(await page.locator('.nr-guide').innerText(),/plataformas/);
  await page.getByRole('button',{name:'Editar',exact:true}).click();
  await page.locator('input[name="title"]').first().waitFor();
  assert.match(await page.locator('.nr-guide').innerText(),/capa/);
  await page.locator('#nr-nav').getByRole('button',{name:'Matérias',exact:true}).click();
  await page.getByRole('button',{name:'Nova matéria',exact:true}).click();
  const languageBox=await page.locator('.nr-language-control').boundingBox();
  assert.ok(languageBox && languageBox.width<300,'compact language control');
  await page.getByText('Vincular lançamentos ao calendário',{exact:true}).click();
  await page.getByRole('button',{name:'Vincular lançamento',exact:true}).click();
  const releaseGrid=page.locator('.nr-release-card .nr-field-grid');
  assert.equal(await releaseGrid.count(),1);
  assert.equal(await releaseGrid.evaluate(el=>getComputedStyle(el).display),'grid');
  const releaseFields=await releaseGrid.locator('.nr-field').count();
  assert.equal(releaseFields,8);
  assert.equal(await releaseGrid.locator('input[name="releaseRegion"]').count(),1);
  await page.getByRole('button',{name:'Remover lançamento',exact:true}).click();
  await page.getByText('Vincular lançamentos ao calendário',{exact:true}).click();
  await page.getByRole('combobox',{name:'Jogo relacionado',exact:true}).click();
  await page.getByRole('option',{name:'Jogo de teste',exact:true}).click();
  const editor=page.locator('.nr-rich-content');
  await editor.fill('Primeiro parágrafo');
  await editor.press('End');await editor.press('Enter');await editor.pressSequentially('Segundo parágrafo');
  await editor.press('Home');
  await page.getByRole('button',{name:/Cena teste/}).click();
  assert.equal(await page.locator('.nr-rich-surface .nr-rich-image').count(),1);
  await page.getByRole('combobox',{name:'Modo de edição',exact:true}).click();
  await page.getByRole('option',{name:'Edição e prévia',exact:true}).click();
  await page.getByRole('combobox',{name:'Dispositivo da prévia',exact:true}).click();
  await page.getByRole('option',{name:'Celular',exact:true}).click();
  assert.equal(await page.locator('.nr-rich-preview img').count(),1);
  assert.match(await page.locator('textarea[name="body"]').first().inputValue(),/Primeiro parágrafo/);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.getByRole('combobox',{name:'Modo de edição',exact:true}).click();
  await page.getByRole('option',{name:'Edição',exact:true}).click();
  const image=page.locator('.nr-rich-surface .nr-rich-image');
  const imageIndex=()=>image.evaluate(el=>[...el.parentElement.children].indexOf(el));
  const before=await imageIndex();
  if(before>0)await image.getByRole('button',{name:'↑ Subir'}).click();
  else await image.getByRole('button',{name:'↓ Descer'}).click();
  assert.notEqual(await imageIndex(),before);
  const handle=image.getByRole('button',{name:'Arrastar imagem para outra posição'});
  await handle.scrollIntoViewIfNeeded();
  const box=await handle.boundingBox(),cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+10,y:box.y+10}]});
  await page.locator('.nr-rich-drop-marker').waitFor({state:'attached'});
  const currentIndex=await imageIndex();
  const destination=await image.evaluate(el=>{
   const children=[...el.parentElement.children],i=children.indexOf(el);
   const other=i>0?children[0]:children[children.length-1],r=other.getBoundingClientRect();
   return i>0?r.top+1:r.bottom-1;
  });
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+10,y:destination}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await page.locator('.nr-rich-drop-marker').count(),0);
  assert.notEqual(await imageIndex(),currentIndex);
  await cdp.detach();
  await page.locator('.nr-nav-toggle').click();
  await page.locator('#nr-nav').getByRole('button',{name:'Jogos',exact:true}).click();
  await page.getByText('Jogo de teste',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  assert.deepEqual(errors,[]);
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
