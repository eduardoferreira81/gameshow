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
