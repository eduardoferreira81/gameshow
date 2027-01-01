import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {publicationDay,publicationGroups,PublicationDay,PublicationTime} from '../design-system/publication-day.mjs';
import {newsroomSection} from './newsroom-public.mjs';
import {approvedHome} from './approved-home.mjs';
import {previewBundle} from './full-preview.mjs';
const article=(slug,published_at)=>({slug,published_at,updated_at:'2026-12-22T12:00:00Z',title:slug,summary:'Resumo',body:'Texto',content_type:'news',metadata:{},fact_state:'confirmed'});
const items=[article('antiga','2026-12-19 20:00:00.000000'),article('nova','2026-12-20 03:30:00.000000'),article('mesmo-dia','2026-12-20T02:59:00Z'),article('sem-data',null)];
test('publication groups descend by São Paulo calendar day, not update time',()=>{
 assert.equal(publicationDay('2026-12-20T02:59:00Z'),'2026-12-19');
 assert.equal(publicationDay('2026-12-20T03:00:00Z'),'2026-12-20');
 assert.deepEqual(publicationGroups(items).map(g=>[g.day,g.articles.map(a=>a.slug)]),[['2026-12-20',['nova']],['2026-12-19',['mesmo-dia','antiga']],[null,['sem-data']]]);
 assert.equal(publicationDay('invalid'),null);
});
test('shared time and date labels are localized and accessible',()=>{
 for(const [locale,label] of [['pt-BR','20 DEZ 2026'],['en','20 DEC 2026'],['es','20 DIC 2026']]){
  const html=renderToStaticMarkup(React.createElement(PublicationDay,{day:'2026-12-20',locale}));
  assert.match(html,/datetime="2026-12-20"/i);assert.ok(html.includes(label));
 }
 const time=renderToStaticMarkup(React.createElement(PublicationTime,{value:items[1].published_at}));
 assert.match(time,/aria-label=/);assert.match(time,/>00:30<\/time>/);
});
test('directory renders one separator per day; no fake dates, no repeated full date in card',()=>{
 const html=renderToStaticMarkup(newsroomSection('/noticias/',items));
 assert.equal((html.match(/class="[^"]*\\bds-publication-day\\b[^"]*"/g)||[]).length,2);
 assert.equal((html.match(/class="gs-directory-row"/g)||[]).length,4);
 assert.ok(html.indexOf('20 DEZ 2026')<html.indexOf('19 DEZ 2026'));
 assert.match(html,/>00:30<\/time>/);assert.doesNotMatch(html,/>20\/12\/2026,/);
});
test('approved home latest news groups actual dates, keeps curation intact',async()=>{
 const b=await previewBundle();
 const html=approvedHome(b.pages['/'].body,{articles:items,curation:{payload:{slugs:['antiga']}}});
 assert.equal((html.match(/class="[^"]*\\bds-publication-day\\b[^"]*"/g)||[]).length,2);
 assert.ok(html.indexOf('/materias/antiga/')<html.indexOf('20 DEZ 2026'));
 assert.ok(html.indexOf('20 DEZ 2026')<html.indexOf('19 DEZ 2026'));
});
