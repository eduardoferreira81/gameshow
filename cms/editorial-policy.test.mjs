import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultPolicy,validEditorialPolicy,sourceDecision,eligibleCover,validDay} from './editorial-policy.mjs';
import {archiveItem,archiveLinks} from './newsroom-worker.mjs';
import {publicationGroups} from '../design-system/publication-day.mjs';
test('archive discovery stays within article links on the registered origin',()=>{
 const html='<nav><a href="/menu">Menu</a></nav><article><a href="/news/a">A</a><a href="https://other.example/a">Other</a></article>';
 assert.deepEqual(archiveLinks(html,'https://example.com/archive'),['https://example.com/news/a']);
});
test('policy validates immutable safeguards and calendar dates',()=>{
 const p=defaultPolicy();assert.ok(validEditorialPolicy(p));
 assert.equal(validEditorialPolicy({...p,minSecondarySources:2}),false);
 assert.equal(validDay('2026-02-30'),false);
});
test('one primary suffices; secondary requires distinct verified groups and hosts',()=>{
 const secondary=['a','b','c'].map(x=>({kind:'secondary',independent:true,independenceGroup:x,url:'https://'+x+'.example.org/news'}));
 // Subdomains of one publisher must be given distinct verified groups by the editor.
 assert.ok(sourceDecision([{kind:'primary'}]).official);
 assert.ok(sourceDecision(secondary).accepted);
 assert.equal(sourceDecision([secondary[0],{...secondary[1],independenceGroup:'a'},secondary[2]]).accepted,false);
 assert.equal(sourceDecision(secondary.map(x=>({...x,url:secondary[0].url}))).accepted,false);
 assert.equal(sourceDecision(secondary.map(x=>({...x,independent:false}))).accepted,false);
});
test('only registered verified matching images qualify',()=>{
 const images=[{url:'https://example.org/a.png'}],media=[{slug:'a',payload:{sourceUrl:images[0].url,verified:true,proof:'terms',license:'editorial'}}];
 assert.equal(eligibleCover(images,media).slug,'a');
 assert.equal(eligibleCover(images,[{...media[0],payload:{...media[0].payload,verified:false}}]),null);
});
test('archive metadata preserves source dates while feed groups publication dates',()=>{
 assert.equal(archiveItem('<meta property="article:published_time" content="2026-12-15T14:00:00Z"><meta property="og:title" content="News">','https://example.org/a').date,'2026-12-15');
 assert.equal(archiveItem('<title>Undated</title>','https://example.org/a'),null);
 const groups=publicationGroups([{slug:'old',published_at:'2026-12-23T12:00:00Z',metadata:{editorialDate:'2026-12-15'}},
 {slug:'new',published_at:'2026-12-22T12:00:00Z'}]);
 assert.equal(groups[0].day,'2026-12-23');assert.equal(groups[0].articles[0].slug,'old');assert.equal(groups[0].articles[0].metadata.editorialDate,'2026-12-15');
});
