import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameshow, publicOrigin, indexableHtml } from './app.mjs';

test('indexation requires an explicit HTTPS origin and safe public path',()=>{
  assert.equal(publicOrigin('http://example.com'),null);
  assert.equal(publicOrigin('https://example.com/path'),null);
  assert.equal(publicOrigin('https://user@example.com'),null);
  const html='<html><head><meta name="robots" content="noindex"/></head></html>';
  assert.equal(indexableHtml(html,null,'/'),html);
  assert.equal(indexableHtml(html,'https://example.com','/"><script>'),html);
  const result=indexableHtml(html,'https://example.com','/materias/teste/');
  assert.doesNotMatch(result,/noindex/);
  assert.match(result,/rel="canonical" href="https:\/\/example.com\/materias\/teste\/"/);
});

test('sitemap is opt-in and contains only the CMS public paths',async()=>{
  const newsroom={sitemapPaths:async()=>['/','/materias/teste/']};
  for(const origin of [null,'https://example.com']) {
    const server=createGameshow({newsroom,publicSiteOrigin:origin});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    try {
      const url='http://127.0.0.1:'+server.address().port;
      const r=await fetch(url+'/robots.txt'),body=await r.text();
      if(origin) {
        assert.match(body,/Sitemap: https:\/\/example.com\/sitemap.xml/);
        const sitemap=await (await fetch(url+'/sitemap.xml')).text();
        assert.match(sitemap,/https:\/\/example.com\/materias\/teste\//);
        assert.doesNotMatch(sitemap,/redacao/);
      } else assert.match(body,/Disallow: \//);
    } finally {await new Promise(resolve=>server.close(resolve));}
  }
});
