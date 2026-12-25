import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {access} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {createGameshow} from './app.mjs';
import {createNewsroomBrowser} from '../cms/newsroom-browser.mjs';
import {articleWorkflow} from '../cms/article-workflow.mjs';
let executablePath=process.env.CHROMIUM_PATH||chromium.executablePath();
try{await access(executablePath);}catch{executablePath='';}
test('CMS renders only eligible article workflow controls and reloads after review',{skip:!executablePath},async t=>{
 const handler=createNewsroomBrowser({auth:{},newsroom:{},origin:'https://example.test',
  csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,pool:{},assets:'/assets/next-level/'});
 const server=createGameshow({admin:handler}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.setDefaultTimeout(10000);
 let actor={role:'admin',id:'1'},article={slug:'demo',title:'Matéria de teste',summary:'Resumo',body:'Texto inicial.',
  state:'review',type:'news',factState:'official',revision:2,metadata:{sources:[]},actor_kind:'human',author_id:'5'};
 let mutationCount=0;
 await page.route('**/api/cms/auth/session',r=>r.fulfill({json:{role:actor.role,csrf:'test'}}));
 await page.route('**/api/cms/workspace/**',async r=>{
  const u=new URL(r.request().url()),op=u.pathname.split('/').at(-1);
  if(op==='action'){
   const data=r.request().postDataJSON();assert.equal(data.action,'review');assert.equal(data.revision,2);assert.equal(data.detail.passed,true);
   mutationCount++;article={...article,revision:3,review:{passed:true,actor:'admin:1',notes:data.detail.notes}};
   return r.fulfill({json:{slug:article.slug,revision:3,state:'review'}});
  }
  const json=op==='articles'?[article]:op==='article'?{...article,workflow:articleWorkflow(article,actor)}:op==='article-localizations'?{}:[];
  return r.fulfill({json});
 });
 async function open(){
  await page.goto(url+'/redacao/admin/');
  await page.getByRole('button',{name:'Matérias',exact:true}).click();
  await page.locator('.nr-article-row').getByRole('button',{name:'Abrir'}).click();
  await page.locator('.nr-form-footer').waitFor();
 }
 const footer=page.locator('.nr-form-footer');
 const count=label=>footer.getByRole('button',{name:label,exact:true}).count();
 await open();
 assert.equal(await count('Registrar parecer'),1);
 assert.equal(await count('Aprovar'),0);
 assert.equal(await count('Salvar rascunho'),0);
 assert.equal(await page.locator('#nr-article-form input[name="title"]').first().evaluate(e=>e.readOnly),true);
 // Stub only the confirmation dialog in this local UI fixture, with no live writes.
 await page.evaluate(()=>{window.GSDialog.input=async()=> 'Parecer positivo para teste';window.GSDialog.confirm=async()=>true;});
 await footer.getByRole('button',{name:'Registrar parecer',exact:true}).click();
 await footer.getByRole('button',{name:'Aprovar',exact:true}).waitFor();
 assert.equal(mutationCount,1);assert.equal(await count('Registrar parecer'),0);
 assert.match(await footer.innerText(),/Parecer positivo para teste/);
 actor={role:'editor',id:'3'};
 await open();assert.equal(await count('Aprovar'),0);assert.equal(await count('Devolver'),0);
 actor={role:'admin',id:'1'};
 article={...article,state:'approved',revision:4,approved_revision:4,review:{...article.review,approvedBy:'admin:1'}};
 await open();assert.equal(await count('Publicar'),1);assert.equal(await count('Agendar'),1);assert.equal(await count('Aprovar'),0);
 article={...article,state:'draft',revision:5,review:{passed:false,notes:'Corrigir'}};
 await open();assert.equal(await count('Salvar rascunho'),1);assert.equal(await count('Enviar à revisão'),1);assert.equal(await count('Publicar'),0);
});
