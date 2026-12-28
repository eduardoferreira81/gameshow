import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceUrlKey,sourceMatchesDay,articleOrigin,articleSourceIndex,duplicateOrigin} from './article-origin.mjs';
const source=(url,publishedOn='2026-12-27',kind='primary')=>({url,name:'Empresa',kind,evidence:'Comunicado',publishedOn});
const url='https://www.sega.jp/topics/123/';
test('normalizes safe tracking variants but preserves distinct query IDs, paths and SPA routes',()=>{
 const base=sourceUrlKey('https://www.sega.jp/topics/123/');
 assert.equal(base.urlHash,sourceUrlKey('https://WWW.SEGA.JP/topics/123?utm_source=email&fbclid=1#top').urlHash);
 assert.equal(base.urlHash.length,64);
 assert.notEqual(base.urlHash,sourceUrlKey('https://www.sega.jp/topics/124/').urlHash);
 assert.notEqual(sourceUrlKey('https://example.com/news?p=1').urlHash,sourceUrlKey('https://example.com/news?p=2').urlHash);
 assert.equal(sourceUrlKey('https://example.com/news?p=1&lang=ja').urlHash,sourceUrlKey('https://example.com/news?lang=ja&p=1&utm_medium=a').urlHash);
 assert.notEqual(sourceUrlKey('https://example.com/#/news/1').urlHash,sourceUrlKey('https://example.com/#/news/2').urlHash);
 for(const bad of ['http://example.com','https://localhost/news','https://127.0.0.1/a','https://foo:bar@example.com','javascript:alert(1)'])assert.equal(sourceUrlKey(bad),null);
});
test('requires an explicit timezone for timestamps and uses the editorial day in Brasilia',()=>{
 assert.equal(sourceMatchesDay('2026-12-28T01:00:00Z','2026-12-27'),true);
 assert.equal(sourceMatchesDay('2026-12-28T01:00:00','2026-12-27'),false);
 assert.equal(sourceMatchesDay('2026-12-27','2026-12-27'),true);
 assert.equal(sourceMatchesDay('2026-12-28','2026-12-27'),false);
});
test('source hashes survive indexing, declared origins are linked to evidence and old records are labeled',()=>{
 const a=source(url),b=source('https://www.sega.com/news/other');
 let m={editorialDate:'2026-12-27',sources:[a,b],originUrl:url+'?utm_source=x'};
 assert.equal(articleOrigin(m).basis,'declared');
 assert.equal(articleOrigin(m).url,url);
 assert.equal(articleOrigin({...m,originUrl:'https://other.com/news'}).basis,'candidate');
 assert.equal(articleOrigin({...m,originUrl:''}).basis,'candidate');
 assert.equal(articleOrigin({editorialDate:m.editorialDate,sources:[a]}).basis,'inferred');
 assert.equal(articleOrigin({sources:[a]}).date,'');
 assert.equal(articleOrigin({editorialDate:m.editorialDate,sources:[{...a,evidence:''}]}),null);
 const index=articleSourceIndex(m);
 assert.equal(index.sources[0].urlHash,index.origin.urlHash);
 assert.equal(index.sources[0].evidence,undefined);
 assert.equal(index.sources[1].url,b.url);
});
test('exact dated lead blocks repeats across all states, not background references, other facts or dates',()=>{
 const meta={sources:[source(url)],editorialDate:'2026-12-27',originUrl:url};
 const origin=articleOrigin(meta);
 const proposed={slug:'new-title',type:'news',origin};
 for(const state of ['draft','review','approved','published','archived']){
  assert.equal(duplicateOrigin(proposed,[{slug:'old',type:'release',state,origin}]).slug,'old');
 }
 assert.equal(duplicateOrigin(proposed,[{...proposed,slug:'new-title'}]),null);
 assert.equal(duplicateOrigin(proposed,[{slug:'old',type:'analysis',origin}]),null);
 assert.equal(duplicateOrigin(proposed,[{slug:'old',type:'news',origin:{...origin,date:'2026-12-26'}}]),null);
 assert.equal(duplicateOrigin(proposed,[{slug:'old',type:'news',origin:{...origin,basis:'candidate'}}]),null);
 assert.equal(duplicateOrigin(proposed,[{slug:'old',type:'news',origin:articleOrigin({...meta,sources:[source('https://www.sega.jp/topics/124')],originUrl:'https://www.sega.jp/topics/124'})}]),null);
});
