import test from 'node:test';
import assert from 'node:assert/strict';
import {framePublicPage} from './full-preview.mjs';
test('public directories share a single breadcrumb above their content',()=>{
 for(const route of ['/consoles/','/lancamentos/','/especiais/','/redacao/','/guias/']){
  const html=framePublicPage('<main class="editorial-home"><h1>Conteúdo</h1></main>',route);
  assert.match(html,/gs-page-frame/);assert.match(html,/gs-page-crumb/);
  assert.ok(html.indexOf('ds-breadcrumb')<html.indexOf('<h1'));
  assert.equal((html.match(/class="ds-breadcrumb"/g)||[]).length,1);
 }
});
test('existing breadcrumb moves outside its article surface',()=>{
 const html=framePublicPage('<main><div class="home-shell gs-crumb-shell"><nav class="ds-breadcrumb"><ol></ol></nav></div><article><h1>Título</h1></article></main>','/materias/teste/');
 assert.equal((html.match(/class="ds-breadcrumb"/g)||[]).length,1);
 assert.doesNotMatch(html,/gs-crumb-shell/);
 assert.ok(html.indexOf('ds-breadcrumb')<html.indexOf('<article>'));
});
