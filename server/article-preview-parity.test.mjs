import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameshow} from './app.mjs';
import {createNewsroomBrowser} from '../cms/newsroom-browser.mjs';

test('prévia autenticada e página pública passam pela mesma apresentação',async()=>{
 const url='https://www.youtube.com/watch?v=ylgT-iiYd34';
 const video={url,channel:'Sonic the Hedgehog',holder:'SEGA',evidence:url,conditions:'Player oficial',humanVerified:true,embedAllowed:true};
 const article={slug:'teste',title:'Título',summary:'Resumo',body:'Texto.',content_type:'news',fact_state:'official',
  metadata:{sources:[],document:{type:'doc',content:[
   {type:'paragraph',content:[{type:'text',text:'Texto.'}]},
   {type:'editorialBlock',attrs:{kind:'video',data:{url,rights:'sega-trailer'}}}
  ]}}};
 const db={get:async()=>article,publicGet:async key=>key==='teste'?article:null,
  publicList:async()=>[article],publicRecords:async()=>[],
  publicRecord:async(kind,key)=>kind==='settings'&&key==='video-rights-sega-trailer'?{payload:video}:null};
 const admin=createNewsroomBrowser({auth:{authenticate:async()=>({id:1,role:'editor'})},newsroom:db,
  origin:'https://example.test',csrfKey:Buffer.alloc(32,1),authBrowser:async()=>false,assets:'/assets/',pool:{}});
 const server=createGameshow({fullPreview:true,newsroom:db,admin});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  const live=await fetch(origin+'/materias/teste/');
  const preview=await fetch(origin+'/redacao/admin/preview/?slug=teste',{headers:{cookie:'__Host-gs-admin='+'a'.repeat(64)}});
  assert.equal(live.status,200);assert.equal(preview.status,200);
  const a=await live.text(),b=await preview.text();
  const main=html=>html.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  assert.ok(main(a));assert.equal(main(b),main(a));
  for(const html of [a,b]){
   assert.match(html,/gs-language/);assert.match(html,/gs-share/);
   assert.match(html,/<iframe[^>]+youtube-nocookie\.com\/embed\/ylgT-iiYd34/);
   assert.match(html,/page-header\.css/);
  }
  assert.match(await (await fetch(origin+'/redacao/admin/preview/?slug=teste')).text(),/Entre no CMS/);
 }finally{await new Promise(r=>server.close(r));}
});
