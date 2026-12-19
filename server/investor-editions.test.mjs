import test from 'node:test';
import assert from 'node:assert/strict';
import {investorEdition,investorGallery} from './investor-editions.mjs';
import {presentSite} from './site-presentation.mjs';
const fixture='<html><head></head><body><header id="topo"></header><main><section class="home-lead"><article class="home-hero"><a class="home-hero__link" href="/materias/jogo/"><div class="home-hero__art"><img src="/cover.webp"></div><div class="home-hero__copy"><h1>Jogo de teste</h1></div></a></article><aside class="home-rail"></aside></section><section class="ds-panel"><header class="ds-section-heading"><h2>Notícias</h2><a href="/noticias/">Ver</a></header><a href="/materias/outro/"><h3>Outra matéria</h3></a></section></main><footer class="gs-site-footer"></footer></body></html>';
test('five independent shells retain the same editorial story and navigation',()=>{
 const covers=['pc-pulse-lead','pc-atlas-feature','pc-vault-cover','pc-cinema-stage','pc-arcade-bento'];
 ['arcade-ink','signal','museum','prism','broadcast'].forEach((t,i)=>{
  const out=investorEdition(fixture,t,'/');
  for(const value of [covers[i],'Jogo de teste','/materias/jogo/','Outra matéria','/noticias/','pc-header','pc-footer'])assert.ok(out.includes(value),t+' '+value);
  const page=presentSite(fixture,{path:'/',query:new URLSearchParams({'tema-preview':t})});
  assert.ok(page.includes('premium-concepts.css'));assert.ok(page.includes('tema-preview='+t));
 });
 assert.equal(investorEdition(fixture,'next-level','/'),fixture);
});
test('gallery links all five experiences without changing settings',()=>{
 const out=investorGallery();
 for(const t of ['arcade-ink','signal','museum','prism','broadcast'])assert.ok(out.includes('/?tema-preview='+t));
 assert.ok(presentSite(fixture,{path:'/',query:new URLSearchParams({'comparar-layouts':'1'})}).includes('gx-gallery-grid'));
});
