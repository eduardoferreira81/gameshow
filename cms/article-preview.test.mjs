import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPrivateArticlePreview} from './article-preview.mjs';
import {createNewsroomBrowser} from './newsroom-browser.mjs';
import {createServer} from 'node:http';

const article={slug:'teste',title:'Título privado',summary:'Resumo',body:'Texto privado.',
  content_type:'news',fact_state:'official',metadata:{sources:[]}};
const db={
  get:async(actor,key)=>{assert.equal(actor.id,'1');assert.equal(key,'teste');return article;},
  publicGet:async()=>null,publicList:async()=>[],publicRecord:async()=>null,publicRecords:async()=>[]
};

test('a prévia resolve apenas o rascunho autorizado e mantém os demais registros públicos',async()=>{
  const html=await renderPrivateArticlePreview(db,{id:'1',role:'editor'},'teste',{
    render:async(view,path)=>{
      assert.equal(path,'/materias/teste/');
      assert.equal(await view.publicGet('teste'),article);
      assert.equal(await view.publicGet('outro'),null);
      assert.deepEqual(await view.publicList(),[]);
      return 'conteúdo';
    },shell:async html=>'<html>'+html+'</html>'
  });
  assert.equal(html,'<html>conteúdo</html>');
  assert.equal(await db.publicGet('teste'),null);
});

test('rota exige sessão e não permite identificadores arbitrários',async()=>{
  const handler=createNewsroomBrowser({auth:{authenticate:async t=>t==='a'.repeat(64)?{id:1,role:'editor'}:null},
    newsroom:db,origin:'https://example.test',csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,assets:'/assets/',pool:{}});
  const server=createServer((req,res)=>handler(req,res,new URL(req.url,'http://localhost').pathname));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/redacao/admin/preview/';
  try {
    assert.equal((await fetch(base+'?slug=teste')).status,401);
    const headers={cookie:'__Host-gs-admin='+'a'.repeat(64)};
    assert.equal((await fetch(base+'?slug=..%2Fteste',{headers})).status,400);
    const response=await fetch(base+'?slug=teste',{headers});
    assert.equal(response.status,200);
    assert.match(response.headers.get('cache-control'),/no-store/);
    assert.match(response.headers.get('x-robots-tag'),/noindex/);
    assert.match(await response.text(),/Título privado/);
  } finally {await new Promise(r=>server.close(r));}
});

test('a página privada usa o renderizador público e inclui o bloco de vídeo verificável',async()=>{
  const url='https://www.youtube.com/watch?v=ylgT-iiYd34';
  const video={url,channel:'Sonic the Hedgehog',holder:'SEGA',evidence:url,
    conditions:'Player oficial',humanVerified:true,embedAllowed:true};
  const withVideo={...article,metadata:{sources:[],document:{type:'doc',content:[
    {type:'paragraph',content:[{type:'text',text:'Texto de teste.'}]},
    {type:'editorialBlock',attrs:{kind:'video',data:{url,rights:'sega-trailer'}}}
  ]}}};
  const view={...db,get:async()=>withVideo,publicRecord:async(kind,key)=>
    kind==='settings'&&key==='video-rights-sega-trailer'?{payload:video}:null};
  const html=await renderPrivateArticlePreview(view,{id:'1',role:'editor'},'teste');
  assert.match(html,/Texto de teste/);
  assert.match(html,/src="https:\/\/www\.youtube-nocookie\.com\/embed\/ylgT-iiYd34"/);
  assert.match(html,/editorial-blocks\.js/);
  assert.equal(await view.publicGet('teste'),null);
});

test('unverified media is resolved only for the selected private preview in test mode',async()=>{
 const image={slug:'pending',state:'draft',payload:{verified:false,assetPath:'/cms-media/'+ 'a'.repeat(64)+'.png'}};
 const draft={...article,metadata:{sources:[],media:'pending',mediaItems:[]}};
 const view={...db,get:async()=>draft,records:async()=>[image],dotImageTestMode:async()=>true};
 await renderPrivateArticlePreview(view,{id:'1',role:'editor'},'teste',{
  render:async(preview)=>{assert.equal((await preview.publicRecord('media','pending')).privatePreview,true);assert.equal(await preview.publicRecord('media','other'),null);return 'ok';},shell:async x=>x
 });
 assert.equal(await view.publicRecord('media','pending'),null);
});

test('pending media requires both an authenticated session and enabled test mode',async()=>{
 const filename='a'.repeat(64)+'.png',bytes=Buffer.from('image');let enabled=true;
 const mediaDb={...db,dotImageTestMode:async()=>enabled,records:async()=>[{state:'draft',payload:{assetPath:'/cms-media/'+filename}}]};
 const handler=createNewsroomBrowser({auth:{authenticate:async t=>t==='a'.repeat(64)?{id:1,role:'editor'}:null},
  newsroom:mediaDb,origin:'https://example.test',csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,
  assets:'/assets/',mediaDir:'/nonexistent',pool:{execute:async()=>[[{content:bytes}]]}});
 const server=createServer((req,res)=>handler(req,res,new URL(req.url,'http://localhost').pathname));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const url='http://127.0.0.1:'+server.address().port+'/cms-media/'+filename,headers={cookie:'__Host-gs-admin='+'a'.repeat(64)};
  assert.equal((await fetch(url)).status,404);
  const response=await fetch(url,{headers});assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/no-store/);
  enabled=false;assert.equal((await fetch(url,{headers})).status,404);
 }finally{await new Promise(r=>server.close(r));}
});
