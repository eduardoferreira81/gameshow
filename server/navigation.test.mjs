import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGameshow } from './app.mjs';
import { validNavigation } from '../config/navigation.mjs';

test('menu accepts a finite list of distinct internal section keys only',()=>{
  for(const sections of [null,[],['consoles',,],['consoles'],['consoles','consoles'],['consoles','constructor'],['consoles','https://example.com']])
    assert.equal(validNavigation(sections),false);
  assert.equal(validNavigation(['consoles','noticias']),true);
});

test('optional navigation is read during SSR, keeps active links and does not alter the footer',async t=>{
  let sections=['consoles','noticias'];
  const server=createGameshow({navigation:{publicSections:async()=>sections}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();server.close();return once(server,'close');});
  const page=()=>fetch('http://127.0.0.1:'+server.address().port+'/noticias/');
  const nav=html=>[...html.matchAll(/<nav[^>]+class="nl-nav[^"]*"[^>]*>(.*?)<\/nav>/gs)].map(x=>x[1]);
  const res=await page();
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const oldPage=await res.text();
  for(const block of nav(oldPage))assert.match(block,/href="\/consoles\/".*href="\/noticias\/" aria-current="page"/);
  assert.equal(nav(oldPage).length,2);
  sections=['guias','noticias'];
  const newPage=await (await page()).text();
  for(const block of nav(newPage)){
    assert.match(block,/href="\/guias\/".*href="\/noticias\/" aria-current="page"/);
    assert.doesNotMatch(block,/href="\/consoles\//);
  }
  assert.equal(nav(newPage).length,2);
  const footer=html=>html.match(/<nav[^>]+class="gs-footer-nav"[^>]*>.*?<\/nav>/s)?.[0];
  assert.ok(footer(oldPage));
  assert.equal(footer(oldPage),footer(newPage));
});
