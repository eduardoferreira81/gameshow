import test from 'node:test';
import assert from 'node:assert/strict';
import {editionLayout} from './edition-layouts.mjs';
const home='<html><body><main id="conteudo"><div class="home-shell"><section class="home-lead"><article class="home-hero"><a class="home-hero__link" href="/materias/teste/"><div class="home-hero__art"><img src="/cover.webp"></div><div class="home-hero__copy"><h1>Teste</h1></div></a></article><aside class="home-rail"><a href="/x/">X</a></aside></section><div class="home-news-grid"><section>News</section></div></div></main></body></html>';
test('each edition builds its own home composition and preserves story links',()=>{
 const cases=[['arcade-ink','edition-magazine'],['signal','edition-atlas'],['museum','edition-archive'],['prism','edition-cinema'],['broadcast','edition-arcade']];
 for(const [theme,layout] of cases){
  const page=editionLayout(home,theme,'/');
  assert.ok(page.includes('class="'+layout+'"'));assert.ok(page.includes('href="/materias/teste/"'));
  assert.equal((page.match(/<h1>/g)??[]).length,1);assert.ok(page.includes('News'));
 }
 assert.equal(editionLayout(home,'next-level','/'),home);
});
test('reading compositions preserve article content and heading',()=>{
 const page='<main><article class="ve-article"><header><h1>Teste</h1></header><div class="entry-content"><p>Texto</p></div></article></main>';
 const result=editionLayout(page,'signal','/materias/teste/');
 assert.ok(result.includes('edition-reading__split'));assert.ok(result.includes('<p>Texto</p>'));assert.ok(result.includes('<h1>Teste</h1>'));
});
