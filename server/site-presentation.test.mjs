import test from 'node:test';
import assert from 'node:assert/strict';
import { presentSite, themes, themeIds, locales } from './site-presentation.mjs';
import { localizedArticles } from './full-preview.mjs';
import { companyDirectory } from '../cms/company-directory.mjs';

test('five site themes are previewable without changing the active theme',()=>{
 assert.equal(themes.length,5);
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
test('company suggestions are unique and disabled by default',()=>{
 assert.ok(companyDirectory.length>=100);
 assert.equal(new Set(companyDirectory.map(r=>r.slug)).size,companyDirectory.length);
 for(const {payload} of companyDirectory){
  assert.equal(new URL(payload.url).protocol,'https:');assert.equal(payload.enabled,false);assert.equal(payload.category,'company');
 }
});
