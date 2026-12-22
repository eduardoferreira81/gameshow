import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameshow } from './app.mjs';

test('full visual preview is isolated from the CMS routes', async t => {
  const server=createGameshow({fullPreview:true}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  for(const path of ['/']) {
    const response=await fetch(base+path);
    assert.equal(response.headers.get('x-gameshow-renderer'),'full-preview');
    assert.match(response.headers.get('content-security-policy'),/connect-src 'self'/);
    const html=await response.text();
    assert.ok(html.includes('const {pages,styles,scripts,assets,searchIndex}='));
    assert.ok(html.length>1000000);
  }
  assert.equal((await fetch(base+'/homologacao/')).status,503);
  assert.equal((await fetch(base+'/redacao/')).status,200);
  assert.equal((await fetch(base+'/healthz')).status,200);
});

test('review routes use published CMS data and remain read-only',async t=>{
 const calls=[];
 const newsroom={
  publicList:async()=>[],
  publicRecords:async kind=>{calls.push(kind);return kind==='console'?[{slug:'test-console',payload:{title:'Console do CMS',kind:'home',year:2025,history:['História real'],specs:[],games:[],sources:[]}}]:[];},
  publicRecord:async(kind,slug)=>kind==='console'&&slug==='test-console'?{slug,payload:{title:'Console do CMS',kind:'home',year:2025,history:['História real'],specs:[],games:[],sources:[]}}:null,
  publicConsoleArticles:async()=>[]
 };
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await once(server,'listening');t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 const r=await fetch(base+'/homologacao/consoles/');const html=await r.text();
 assert.equal(r.status,200);assert.match(r.headers.get('x-robots-tag'),/noindex/);
 assert.match(html,/Console do CMS/);assert.match(html,/href="\/homologacao\/consoles\/test-console/);
 const detail=await fetch(base+'/homologacao/consoles/test-console/ficha/');
 assert.equal(detail.status,200);assert.match(await detail.text(),/História real/);
 assert.equal((await fetch(base+'/homologacao/api/cms',{method:'POST'})).status,404);
 assert.equal((await fetch(base+'/homologacao/consoles/',{method:'POST'})).status,405);
 assert.ok(calls.includes('console'));
});
