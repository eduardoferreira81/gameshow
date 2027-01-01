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

test('each proposal uses CMS card metadata and removes the redundant hero action',()=>{
 const content='<html data-direction="next-level"><head></head><body><header id="topo"></header><main>'+
 '<section class="home-lead"><a class="home-hero__link" href="/materias/a/"><h1>Principal</h1><span class="ds-action">Ler matéria</span></a></section>'+
 '<section class="ds-panel"><header class="ds-section-heading"><h2>Calendário de Lançamentos</h2><a href="/lancamentos/">Ver</a></header>'+
 '<a href="/jogos/teste/" class="ds-home-release-compact"><time datetime="2027-04-23"><b>23</b><small>ABR 2027</small></time><span class="ds-home-release-copy"><b>Jogo lançado</b><small>PC</small></span></a></section>'+
 '<section class="ds-panel"><header class="ds-section-heading"><h2>Plataformas</h2></header>'+
 '<a class="ds-console-showcase-card" href="/plataformas/xbox/ficha/"><b class="gs-console-name">Xbox</b><span class="gs-company-badge" data-company="microsoft"><span class="gs-company-badge__name">Microsoft</span><span class="gs-company-badge__meta">2001</span></span></a></section></main></body></html>';
 for(const {id} of gameConcepts){
  const out=presentSite(content,{path:'/',query:new URLSearchParams({'tema-preview':id})});
  for(const s of ['Jogo lançado','2027-04-23','data-ds-component="calendarItem"','data-ds-component="companyBadge"','data-company="microsoft"','data-ds-component="consoleCard"','site-components-config.css'])
   assert.ok(out.includes(s),id+' '+s);
  assert.ok(!out.includes('class="gx-read"'),id);
 }
});

test('component settings generate selectors for every concept and both color modes',async()=>{
 const {default:catalog}=await import('../wp-content/themes/gameshow/design-system/component-catalog.js');
 const {default:components}=await import('../wp-content/themes/gameshow/design-system/site-components.js');
 const css=catalog.css({companyBadge:{radius:0,light_background:'#123456',dark_background:'#654321'}});
 for(const s of ['[data-gs-concept]','[data-ds-component="companyBadge"]','[data-theme="light"]','[data-theme="dark"]','prefers-color-scheme:dark'])
  assert.ok(css.includes(s),s);
 assert.ok(components.css(components.defaults()).includes('[data-gs-concept]'));
});

test('Universe map follows the published header menu',async()=>{
 const {default:menu}=await import('../wp-content/themes/gameshow/design-system/site-menu.js');
 const settings=menu.defaults();
 settings.header[0].labels['pt-BR']='Últimas';
 settings.header[1].enabled=false;
 const out=presentSite(fixture,{path:'/',query:new URLSearchParams({'tema-preview':'universe'}),siteMenu:settings});
 const map=out.match(/<nav class="gx-worlds"[^>]*>([\s\S]*?)<\/nav>/)[1];
 assert.ok(map.includes('Últimas'));
 assert.ok(!map.includes('data-gs-menu-item="'+settings.header[1].id+'"'));
});
