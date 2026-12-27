import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {access} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {createGameshow} from './app.mjs';
import {createNewsroomBrowser} from '../cms/newsroom-browser.mjs';

let executablePath=process.env.CHROMIUM_PATH||chromium.executablePath();
try{await access(executablePath);}catch{executablePath='';}

test('CMS navigation keeps views isolated and dashboard shortcuts useful', {skip:!executablePath}, async t=>{
 const handler=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',
  csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,pool:{},assets:'/assets/next-level/'});
 const server=createGameshow({admin:handler}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);
 const articles=[{slug:'draft',title:'Rascunho de teste',state:'draft',revision:1},
  {slug:'published',title:'Publicada de teste',state:'published',revision:1}];
 let release;const delayed=new Promise(resolve=>{release=resolve;});let first=true;
 await page.route('**/api/cms/auth/session',r=>r.fulfill({json:{role:'admin',csrf:'test'}}));
 await page.route('**/api/cms/workspace/**',async r=>{
  const op=new URL(r.request().url()).pathname.split('/').at(-1);
  if(op==='articles'&&first){first=false;await delayed;}
  return r.fulfill({json:op==='articles'?articles:[]});
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/redacao/admin/');
 await page.getByRole('button',{name:'Matérias',exact:true}).click();
 await page.locator('.nr-article-row').first().waitFor();release();
 const toolbar=page.locator('#nr-content .nr-toolbar');
 const searchBounds=await toolbar.locator('input[type="search"]').boundingBox();
 const stateBounds=await toolbar.locator('.gs-choice').first().boundingBox();
 assert.ok(searchBounds&&stateBounds&&Math.abs(searchBounds.y-stateBounds.y)<2,'desktop filters share a row');
 await page.waitForTimeout(100);
 assert.equal(await page.locator('#nr-content h1').innerText(),'Matérias');
 assert.equal(await page.locator('#nr-content .nr-stat').count(),0);
 await page.getByRole('button',{name:'Painel',exact:true}).click();
 await page.locator('.nr-stat').first().waitFor();
 await page.locator('.nr-stat').filter({hasText:'Rascunhos'}).getByRole('button',{name:'Abrir'}).click();
 await page.locator('.nr-article-row').first().waitFor();
 assert.equal(await page.locator('select[aria-label="Todos os estados"]').inputValue(),'draft');
 assert.equal(await page.locator('.nr-article-row:visible').count(),1);
 assert.match(await page.locator('.nr-article-row:visible').innerText(),/Rascunho de teste/);
 const search=page.getByLabel('Buscar área do CMS');await search.fill('midia');
 assert.equal(await page.getByRole('button',{name:'Mídia de jogos',exact:true}).isVisible(),true);
 await search.fill('nenhumaarea');assert.equal(await page.getByText('Nenhuma área encontrada.').isVisible(),true);
 await search.fill('');await page.getByRole('button',{name:'Painel',exact:true}).click();
 await page.locator('.nr-stat').first().waitFor();
 await page.locator('#nr-content').getByRole('button',{name:'Mídia de consoles',exact:true}).click();
 assert.equal(await page.locator('#nr-content h1').innerText(),'Mídia de consoles');
 await page.getByRole('button',{name:'Importar fotos do catálogo de consoles'}).waitFor();
 await page.locator('.nr-media-filters').waitFor();
 const consoleFilters=await page.locator('.nr-media-filters>label').all();
 assert.equal(consoleFilters.length,5);
 const consoleBounds=await Promise.all(consoleFilters.map(x=>x.boundingBox()));
 assert.ok(consoleBounds[0].width>consoleBounds[1].width*1.5,'busca ocupa o espaço restante na primeira linha');
 await page.getByRole('button',{name:'Mídia de jogos',exact:true}).click();
 await page.locator('.nr-media-filters').waitFor();
 const gameFilters=await page.locator('.nr-media-filters>label').all();assert.equal(gameFilters.length,6);
 const gameBounds=await Promise.all(gameFilters.map(x=>x.boundingBox()));
 assert.ok(Math.abs(gameBounds[0].y-gameBounds[2].y)<2&&Math.abs(gameBounds[3].y-gameBounds[5].y)<2&&gameBounds[3].y>gameBounds[0].y,'seis filtros divididos em duas linhas iguais');
 assert.equal(await page.getByRole('button',{name:'Importar fotos do catálogo de consoles'}).count(),0);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
});

test('CMS respects role-specific navigation and groups console media by console', {skip:!executablePath}, async t=>{
 const handler=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',
  csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,pool:{},assets:'/assets/next-level/'});
 const server=createGameshow({admin:handler}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);
 let role='editor';
 await page.route('**/api/cms/auth/session',r=>r.fulfill({json:{role,csrf:'test'}}));
 await page.route('**/api/cms/workspace/**',r=>{
  const u=new URL(r.request().url()),op=u.pathname.split('/').at(-1),kind=u.searchParams.get('kind');
  let json=[];
  if(op==='proposals')json=[{id:1,slug:'teste',reason:'Correção',payload:{title:'Teste',body:'Conteúdo'}}];
  if(op==='discoveries')json=[{fingerprint:'teste',state:'new',payload:{title:'Pauta de teste'}}];
  if(op==='records'&&kind==='media')json=[{slug:'foto-ps5',state:'published',revision:1,payload:{title:'PS5',assetType:'console-photo',platformSlug:'ps5'}}];
  if(op==='records'&&kind==='console')json=[{slug:'ps5',state:'published',payload:{title:'PlayStation 5'}}];
  return r.fulfill({json});
 });
 const open=()=>page.goto('http://127.0.0.1:'+server.address().port+'/redacao/admin/');
 await open();await page.getByRole('button',{name:'Matérias',exact:true}).waitFor();
 for(const name of ['Operação','Tarefas','Auditoria','Assessorias','Usuários'])
  assert.equal(await page.getByRole('button',{name,exact:true}).count(),0,name+' indisponível para editor');
 await page.getByRole('button',{name:'Correções',exact:true}).click();
 await page.locator('.nr-proposal').waitFor();
 assert.equal(await page.getByRole('button',{name:'Aceitar e publicar'}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Rejeitar'}).count(),0);
 await page.getByRole('button',{name:'Radar',exact:true}).click();
 await page.getByText('Pauta de teste',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Preparar matéria'}).count(),0);
 await page.getByRole('button',{name:'Mídia de consoles',exact:true}).click();
 await page.locator('.nr-media-game-folder summary').filter({hasText:'PlayStation 5'}).waitFor();
 assert.equal(await page.getByText('Sem jogo vinculado').count(),0);
 assert.equal(await page.getByRole('button',{name:'Novo registro'}).count(),0);
 role='contributor';await open();await page.getByRole('button',{name:'Matérias',exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Radar',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Correções',exact:true}).count(),0);
 assert.equal(await page.getByRole('button',{name:'Matérias',exact:true}).count(),1);
});

test('administrator can select articles and receives per-item batch results', {skip:!executablePath}, async t=>{
 const handler=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',
  csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,pool:{},assets:'/assets/next-level/'});
 const server=createGameshow({admin:handler}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);
 const articles=[{slug:'ok',title:'Matéria válida',state:'draft',revision:2},
  {slug:'blocked',title:'Matéria sem capa',state:'draft',revision:3}];
 const requests=[];
 await page.route('**/api/cms/auth/session',r=>r.fulfill({json:{role:'admin',csrf:'test'}}));
 await page.route('**/api/cms/workspace/**',r=>{
  const op=new URL(r.request().url()).pathname.split('/').at(-1);
  if(op==='action'||op==='delete-article'){
   const data=r.request().postDataJSON();requests.push(data);
   return data.slug==='blocked'?r.fulfill({status:422,json:{error:'BLOCKED',message:'Imagem pendente'}}):r.fulfill({json:{state:'published',revision:3}});
  }
  return r.fulfill({json:op==='articles'?articles:[]});
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/redacao/admin/');
 await page.getByRole('button',{name:'Matérias',exact:true}).click();
 const row=page.locator('.nr-article-row').first();await row.waitFor();
 const boxes=await Promise.all([row.boundingBox(),row.locator('input[type=checkbox]').boundingBox(),row.locator('strong').boundingBox(),row.getByRole('button',{name:'Abrir'}).boundingBox()]);
 assert.ok(boxes.every(Boolean));
 assert.ok(boxes[1].x+boxes[1].width<=boxes[2].x,'checkbox e título não se sobrepõem');
 assert.ok(boxes[3].x>=boxes[2].x+boxes[2].width-1&&boxes[3].x+boxes[3].width<=boxes[0].x+boxes[0].width+5,'botão permanece ao lado e dentro da linha');
 assert.ok(Math.abs((boxes[3].y+boxes[3].height/2)-(boxes[2].y+boxes[2].height/2))<12,'botão e título alinhados verticalmente');
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 const mobileRow=await row.boundingBox(),mobileButton=await row.getByRole('button',{name:'Abrir'}).boundingBox();
 assert.ok(mobileRow&&mobileButton&&mobileButton.x>=mobileRow.x-2&&mobileButton.x+mobileButton.width<=mobileRow.x+mobileRow.width+5,'botão visível na linha móvel');
 await page.setViewportSize({width:1440,height:900});
 await page.getByRole('checkbox',{name:'Selecionar Matéria válida'}).check();
 await page.getByRole('checkbox',{name:'Selecionar Matéria sem capa'}).check();
 await page.evaluate(()=>{window.GSDialog.confirm=async()=>true;});
 await page.getByRole('button',{name:'Publicar selecionadas',exact:true}).click();
 await page.getByText(/1 concluída/).waitFor();
 assert.equal(requests.length,2);assert.ok(requests.every(x=>x.action==='fast-publish'));
 assert.match(await page.locator('#nr-status').innerText(),/Matéria sem capa/);
 await page.getByRole('checkbox',{name:'Selecionar Matéria válida'}).check();
 await page.getByRole('button',{name:'Despublicar selecionadas',exact:true}).click();
 await page.getByText(/1 concluída/).waitFor();
 assert.equal(requests[2].action,'archive');assert.equal(requests[2].revision,2);
 await page.getByRole('checkbox',{name:'Selecionar Matéria válida'}).check();
 await page.evaluate(()=>{window.GSDialog.ask=async()=>({confirmation:'EXCLUIR'});});
 await page.getByRole('button',{name:'Excluir selecionadas',exact:true}).click();
 await page.getByText(/1 concluída/).waitFor();
 assert.equal(requests[3].confirm,'ok');assert.equal(requests[3].revision,2);
});

test('DOT access controls appear in admin settings', {skip:!executablePath}, async t=>{
 const handler=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,pool:{},assets:'/assets/next-level/'});
 const server=createGameshow({admin:handler}).listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(10000);
 await page.route('**/api/cms/auth/session',r=>r.fulfill({json:{role:'admin',csrf:'test'}}));
 let revoked=false;
 await page.route('**/api/cms/workspace/**',async r=>{
  const op=new URL(r.request().url()).pathname.split('/').at(-1);
  if(op==='dot-access'&&r.request().method()==='POST')revoked=JSON.parse(r.request().postData()).action==='revoke';
  return r.fulfill({json:op==='dot-access'?{configured:!revoked,managed:true}:[]});
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/redacao/admin/');
 await page.getByRole('button',{name:'Configurações',exact:true}).click();
 await page.getByRole('heading',{name:'Acesso do DOT',exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Gerar nova identificação'}).getAttribute('href'),'https://gameshow-conector-editorial.humble-fawn-4315.chatgpt.site/');
 assert.equal(await page.getByRole('button',{name:'Invalidar acesso'}).isVisible(),true);
});
