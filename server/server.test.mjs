import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createGameshow } from './index.mjs';
import { publicRoutes } from './presentation.mjs';

test('Node serves all tracked preview routes as React HTML with noindex and the same assets',async t=>{
  const server=createGameshow();
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const get=(path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options);
  for (const route of publicRoutes) {
    const response=await get(route);
    assert.equal(response.status,200,route);
    assert.match(response.headers.get('x-robots-tag'),/noindex/);
    assert.equal(response.headers.get('x-gameshow-renderer'),'react-ssr');
    const body=await response.text();
    assert.match(body,/^<!doctype html>/i,route);
    assert.match(body,/<html lang="pt-BR"/,route);
  }
  for(const path of ['/.env','/package.json','/server/index.mjs','/cms/migrations/001-editorial.sql','/wp-admin/','/wp-login.php'])
    assert.equal((await get(path)).status,404,path);
  const asset=await get('/assets/next-level/tokens.css');
  assert.equal(asset.status,200);
  assert.match(await asset.text(),/font-face/);
  assert.equal((await get('/review-preview/search.json')).status,200);
  assert.equal((await get('/api/public/articles')).status,404);
  const disabled=await get('/api/editorial/articles',{method:'POST'});
  assert.equal(disabled.status,404);
  const redirect=await get('/personagens/',{redirect:'manual'});
  assert.equal(redirect.status,301);assert.equal(redirect.headers.get('location'),'/redacao/');
});
