import test from 'node:test';
import assert from 'node:assert/strict';
import {subjectMedia} from '../cms/article-media-scope.mjs';
import {duplicateCandidate} from '../cms/duplicate-articles.mjs';
const media=[{slug:'a',payload:{gameSlug:'openttd'}},{slug:'b',payload:{gameSlug:'factorio'}},{slug:'c',payload:{consoleSlug:'switch'}}];
test('subject scope never defaults to all media',()=>{
 assert.deepEqual(subjectMedia(media),[]);
 assert.deepEqual(subjectMedia(media,{game:'openttd'}).map(r=>r.slug),['a']);
 assert.equal(subjectMedia([{slug:'d',gameSlugs:['openttd'],payload:{}}],{game:'openttd'}).length,1);
 assert.deepEqual(subjectMedia(media,{title:'OpenTTD recebe atualização',games:[{slug:'openttd',payload:{title:'OpenTTD'}}]}).map(r=>r.slug),['a']);
 assert.deepEqual(subjectMedia(media,{consoleId:'switch'}).map(r=>r.slug),['c']);
});
test('duplicate detection preserves distinct topics and ignores tracking parameters',()=>{
 const rows=[{slug:'a',title:'OpenTTD 16.0 chega com trens reversíveis',state:'draft',metadata:{sources:[{url:'https://example.org/news'}]}}];
 assert.equal(duplicateCandidate({url:'https://example.org/news?utm_source=x',title:'Outro título'},rows).slug,'a');
 assert.equal(duplicateCandidate({url:'https://example.org/guide',title:'OpenTTD: um guia para montar sua primeira rede'},rows),null);
 assert.equal(duplicateCandidate({url:'https://example.org/news',title:'Outro título'},rows,'a'),null);
});
