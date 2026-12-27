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
 await page.getByRole('button',{name:'Mídia de jogos',exact:true}).click();
 assert.equal(await page.getByRole('button',{name:'Importar fotos do catálogo de consoles'}).count(),0);
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
});
