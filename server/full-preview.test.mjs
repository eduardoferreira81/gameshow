import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameshow } from './app.mjs';

test('full visual preview is isolated from the CMS routes', async t => {
  const server=createGameshow({fullPreview:true}).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  for(const path of ['/', '/homologacao/']) {
    const response=await fetch(base+path);
    assert.equal(response.headers.get('x-gameshow-renderer'),'full-preview');
    assert.match(response.headers.get('content-security-policy'),/connect-src 'none'/);
    const html=await response.text();
    assert.ok(html.includes('const {pages,styles,scripts,assets,searchIndex}='));
    assert.ok(html.length>1000000);
  }
  assert.equal((await fetch(base+'/redacao/')).status,200);
  assert.equal((await fetch(base+'/healthz')).status,200);
});
