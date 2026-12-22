import test from 'node:test';
import assert from 'node:assert/strict';
import {gameConcepts} from './game-concept-definitions.mjs';
import {presentSite} from './site-presentation.mjs';
const fixture='<html><head></head><body><header id="topo"></header><main><section class="home-lead"><article class="home-hero"><a class="home-hero__link" href="/materias/jogo/"><div class="home-hero__art"><img src="/cover.webp"></div><div class="home-hero__copy"><h1>Jogo de teste</h1></div></a></article><aside class="home-rail"></aside></section><section class="ds-panel"><header class="ds-section-heading"><h2>Notícias</h2><a href="/noticias/">Ver</a></header><a href="/materias/outro/"><h3>Outra matéria</h3></a></section></main><footer class="gs-site-footer"></footer></body></html>';
test('ten previews have distinct structures and preserve editorial links',()=>{
 const markers=['gx-cinema','gx-network-layout','gx-interactive-layout','gx-arena-layout','gx-universe-layout','gx-mosaic-layout','gx-chronicle-layout','gx-studio-layout','gx-command-layout','gx-versus-layout'];
 assert.equal(gameConcepts.length,10);
 gameConcepts.forEach(({id},i)=>{
  const out=presentSite(fixture,{path:'/',query:new URLSearchParams({'tema-preview':id})});
  for(const value of [markers[i],'Jogo de teste','/materias/jogo/','Outra matéria','gx-footer','game-concepts.css','concept-parity.css','gx-header-tools','gx-footer-main'])assert.ok(out.includes(value),id+' '+value);
  assert.ok(!out.includes('premium-concepts.css'));
 });
 const gallery=presentSite(fixture,{path:'/',query:new URLSearchParams({'comparar-layouts':'1'})});
 for(const {id} of gameConcepts)assert.ok(gallery.includes('/?tema-preview='+id));
});
