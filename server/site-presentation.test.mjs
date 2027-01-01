import test from 'node:test';
import assert from 'node:assert/strict';
import { presentSite, themes, themeIds, locales } from './site-presentation.mjs';
import { localizedArticles } from './full-preview.mjs';
import { companyDirectory } from '../cms/company-directory.mjs';

test('ten site themes are previewable without changing the active theme',()=>{
 assert.equal(themes.length,10);
 const html='<html lang="pt-BR"><head></head><body><nav><a href="/noticias/">Notícias</a></nav></body></html>';
 for(const theme of themeIds){
   const out=presentSite(html,{path:'/',query:new URLSearchParams({ 'tema-preview':theme,lang:'en' }),theme:'next-level'});
   assert.ok(out.includes('data-gs-theme="'+theme+'"'));
   assert.ok(out.includes('lang="en"'));assert.ok(out.includes('>News<'));
   assert.ok(out.includes('tema-preview='+theme));assert.ok(out.includes('Exit preview'));
   assert.ok(out.includes('href="/?tema-preview='+theme+'&amp;lang=es"'));
 }
 const invalid=presentSite(html,{path:'/',query:new URLSearchParams({'tema-preview':'<script>'}),theme:'signal'});
 assert.ok(invalid.includes('data-gs-theme="signal"'));assert.ok(!invalid.includes('<script>'));
 assert.equal(presentSite(html,{path:'/redacao/admin/',query:new URLSearchParams()}),html);
 assert.deepEqual(locales,['pt-BR','en','es']);
});
test('translations apply only to published records returned by the newsroom',async()=>{
 const articles=[{slug:'one',title:'Um',summary:'Resumo'},{slug:'two',title:'Dois'}];
 const db={publicRecords:async kind=>kind==='translation'?[{slug:'en-one',payload:{locale:'en',articleSlug:'one',title:'One',summary:'Summary'}}]:[]};
 assert.equal((await localizedArticles(db,articles,'en'))[0].title,'One');
 assert.deepEqual(await localizedArticles(db,articles,'es'),[]);
 assert.equal((await localizedArticles(db,articles,'pt-BR'))[0].title,'Um');
 assert.equal(articles[0].title,'Um');
});
test('Next Level header keeps a visible search beside navigation and two-state circular utilities',()=>{
 const source='<html><head></head><body><header><div class="nl-wrap nl-head-row"><a class="nl-wordmark" href="/">Gameshow</a><nav class="nl-nav nl-desktop-nav"><a href="/noticias/">Notícias</a></nav><div class="nl-head-controls"><a class="nl-search-link" href="/busca/">Busca</a><div class="gs-theme-desk"><button data-theme-choice="auto">Sistema</button><button data-theme-choice="light">Claro</button><button data-theme-choice="dark">Escuro</button></div><details class="gs-theme-menu"><summary>Tema</summary><button data-theme-choice="auto">Sistema</button></details></div></div></header><footer>© Gameshow · Portal editorial de games</footer></body></html>';
 const html=presentSite(source,{path:'/noticias/',query:new URLSearchParams(),theme:'next-level'});
 assert.match(html,/class="gs-theme-toggle[^>]*data-theme-toggle/);
 assert.match(html,/class="gs-language-picker"/);
 assert.match(html,/class="gs-header-search__panel"/);
 assert.match(html,/class="nl-nav nl-desktop-nav">[\s\S]*class="gs-header-search"/);
 assert.doesNotMatch(html,/class="gs-header-search"><summary/);
 assert.match(html,/© 2026–2027 Gameshow · Portal editorial de games/);
});
test('company suggestions are unique and disabled by default',()=>{
 assert.ok(companyDirectory.length>=100);
 assert.equal(new Set(companyDirectory.map(r=>r.slug)).size,companyDirectory.length);
 for(const {payload} of companyDirectory){
  assert.equal(new URL(payload.url).protocol,'https:');assert.equal(payload.enabled,false);assert.equal(payload.category,'company');
 }
});
