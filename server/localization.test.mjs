import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleSeed} from '../cms/console-seed.mjs';
import {localizeConsole} from '../cms/console-technical-locales.mjs';
import {localizeArticle} from '../cms/localized-content.mjs';
import {editorialLocalizations} from '../cms/editorial-localizations.mjs';
import {localizeInterface} from './ui-locales.mjs';
import {readFileSync} from 'node:fs';
test('all seeded consoles have localized histories, hardware and game commentary',()=>{
 for(const lang of ['en','es'])for(const {slug,payload} of consoleSeed()){
  const t=localizeConsole({...payload,id:slug},lang);
  assert.ok(t.history.length,slug);assert.equal(t.games.filter(g=>!g.reason).length,0,slug);
  assert.equal(t.specs.length,payload.specs.length,slug);
  assert.equal(t.variants.filter(v=>!v.description).length,0,slug);
  assert.equal(t.revisions.filter(r=>!r[1]).length,0,slug);
  assert.equal(t.accessories.filter(r=>!r[1]).length,0,slug);
 }
});
test('seed translations only apply to matching original articles',()=>{
 const t=editorialLocalizations[0],a={slug:t.slug,...t.source};
 assert.ok(localizeArticle(a,t.locale));
 assert.equal(localizeArticle({...a,body:a.body+' changed'},t.locale),null);
});
test('interface labels and accessible names are localized',()=>{
 const html='<a aria-label="Ler matéria: Jogo">Notícias</a>';
 assert.equal(localizeInterface(html,'en'),'<a aria-label="Read story: Jogo">News</a>');
 const css=readFileSync(new URL('../wp-content/themes/gameshow/design-system/premium-themes.css',import.meta.url),'utf8');
 assert.match(css,/footer-word[\s\S]*?width:\s*32px/);
});
test('serialized accents and original home samples are replaced in English',async()=>{
 const {previewBundle}=await import('./full-preview.mjs');
 const {approvedHome}=await import('./approved-home.mjs');
 const b=await previewBundle(),t=editorialLocalizations.find(x=>x.locale==='en'&&x.slug==='xbox-anuncios-game-awards-2026');
 const a={slug:t.slug,title:t.title,summary:t.summary,body:t.body,content_type:'news',metadata:{}};
 const html=localizeInterface(approvedHome(b.pages['/'].body,{articles:[a,{...a,slug:'second-news',title:'Another story'}],locale:'en'}),'en');
 assert.ok(html.includes(t.title));assert.ok(!html.includes('Xbox reúne anúncios'));
 assert.ok(html.includes('Latest News'));assert.ok(!html.includes('&#218;ltimas Not&#237;cias'));
 assert.equal(localizeInterface('<p>&#218;ltimas Not&#237;cias</p>','en'),'<p>Latest News</p>');
});
test('console navigation and explicit original-language links remain usable',async()=>{
 const {presentSite}=await import('./site-presentation.mjs');
 const html='<html><head></head><body><span>5ª geração · Mesa</span><a aria-label="Anterior: Atari Jaguar · 5ª geração" href="/plataformas/sega-saturn/ficha/?lang=pt-BR">Read the original</a></body></html>';
 const out=presentSite(html,{path:'/plataformas/sega-saturn/ficha/',query:new URLSearchParams('lang=en')});
 assert.ok(out.includes('Generation 5 · Home consoles'));
 assert.ok(out.includes('Previous: Atari Jaguar · Generation 5'));
 assert.ok(out.includes('lang=pt-BR'));
});
