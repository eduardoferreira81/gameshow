import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlToDOM} from 'html-react-parser';
import {previewBundle} from './full-preview.mjs';
import {approvedHome,approvedCalendar} from './approved-home.mjs';
import {releaseGroups,relatedStories} from './premium-editorial.mjs';
import tags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
const article=(n,type='news',metadata={})=>({slug:'story-'+n,title:'Matéria '+n,summary:'Resumo '+n,body:'Texto',content_type:type,metadata,published_at:'2026-12-25T12:00:00Z'});
const release=(n,date,status='confirmed')=>({slug:'release-'+n,payload:{title:'Jogo '+n,date,status,articleSlug:'story-'+n,platforms:['PC']}});
const now=new Date('2026-12-25T04:00:00Z');
const all=(n,p)=>[...(p(n)?[n]:[]),...(n.children??[]).flatMap(c=>all(c,p))];
const main=s=>htmlToDOM(s).find(n=>n.name==='main');
const cls=(n,c)=>n.attribs?.class?.split(' ').includes(c);
test('15 articles: 4 editorial highlights, 6 distinctive news, no empty panels, 4 future events',async()=>{
 const b=await previewBundle();
 const html=approvedHome(b.pages['/'].body,{articles:Array.from({length:15},(_,i)=>article(i)),releases:[release(0,'2026-12-24'),release(1,'2027-01-12'),release(2,'2027-02-25'),release(3,'2027-05-07'),release(4,'2027-06-22')],now});
 const root=main(html),links=all(root,n=>n.name==='a'&&n.attribs?.href?.startsWith('/materias/'));
 const storyLinks=links.filter(n=>cls(n,'home-hero__link')||cls(n,'ds-rail-card')||cls(n,'ds-card__link')).map(n=>n.attribs.href);
 assert.equal(storyLinks.length,10);assert.equal(new Set(storyLinks).size,10);
 assert.equal(all(root,n=>cls(n,'ds-home-release-compact')).length,4);
 assert.doesNotMatch(html,/Análises em Destaque|Guias em destaque|Em breve|Mais Conteúdos/);
 assert.match(html,/data-ad-slot="home-banner"/);
 assert.match(html,/Pr(?:ó|&#243;)ximos lan/);
});
test('calendar preserves dates, groups in Brazilian civil time and rejects impossible dates',async()=>{
 const records=[release(1,'2026-12-24'),release(2,'2026-12-25'),release(3,'2027-01-12','rumor'),release(4,'2027-02-31')];
 const {future,past}=releaseGroups(records,now);
 assert.deepEqual(future.map(r=>r.slug),['release-2','release-3']);assert.deepEqual(past.map(r=>r.slug),['release-1']);
 assert.equal(releaseGroups(records,new Date('2026-12-25T02:59:00Z')).future[0].slug,'release-1');
 const b=await previewBundle(),html=approvedCalendar(b.pages['/lancamentos/'].body,records,'pt-BR',now);
 assert.equal(all(main(html),n=>cls(n,'gs-release-period')).length,2);
 assert.equal(all(main(html),n=>cls(n,'gs-release-day')).length,3);
 assert.match(html,/Rumor/);assert.doesNotMatch(html,/2027-02-31|ds-calendar-release__platforms/);
 assert.ok(html.indexOf('2026-12-25')<html.indexOf('2026-12-24'));
});
test('related articles prioritize explicit, game, associated platform and company, exclude current',()=>{
 const a=article(0,'news',{game:'g1',platformSlugs:['ps5'],related:['story-5']});
 const list=[article(1),article(2,'guide',{game:'g2'}),article(3,'review',{platformSlugs:['ps5']}),article(4,'analysis',{game:'g1'}),article(5),a];
 assert.deepEqual(relatedStories(a,list,[{slug:'g1',payload:{companySlug:'c'}},{slug:'g2',payload:{companySlug:'c'}}]).map(r=>r.slug),['story-5','story-4','story-3','story-2']);
});
test('platform labels are complete and exact; no inferred Xbox or PC labels',()=>{
 const records=[{slug:'playstation-5',payload:{title:'PlayStation 5'}},{slug:'xbox-series-x',payload:{title:'Xbox Series X'}}];
 const settings=['pc','xbox-series-s'].map(id=>({slug:'editorial-tag-'+id,state:'published',payload:{title:id==='pc'?'PC':'Xbox Series S',tagStyle:{base:'#4c477b',accent:'#c6b8ff'}}}));
 const result=tags.resolve({platformSlugs:['playstation-5'],platforms:['PS5','PC','Xbox Series S','pc']},records,settings);
 assert.deepEqual(result.platformTags.map(t=>t.title),['PlayStation 5','PC','Xbox Series S']);
});
test('review and analysis reappear independently with no copied score',async()=>{
 const b=await previewBundle();
 const articles=[...Array.from({length:8},(_,i)=>article(i)),{...article(20,'review'),metadata:{score:8.2}},article(21,'analysis')];
 const root=main(approvedHome(b.pages['/'].body,{articles,now}));
 const cards=all(root,n=>cls(n,'ds-review-card'));
 assert.equal(cards.length,2);
 const review=cards.find(c=>all(c,n=>n.name==='a'&&n.attribs?.href==='/materias/story-20/').length);
 const analysis=cards.find(c=>all(c,n=>n.name==='a'&&n.attribs?.href==='/materias/story-21/').length);
 assert.equal(all(review,n=>cls(n,'ds-score')).length,1);
 assert.equal(all(analysis,n=>cls(n,'ds-score')).length,0);
});

test('home event rail uses only dated upcoming published records and does not invent events',async()=>{
 const b=await previewBundle();
 const articles=[article(1,'analysis'),article(2,'review'),article(3,'retro'),article(4,'guide')];
 const events=[{slug:'feira',payload:{title:'Feira de jogos',startsAt:'2027-05-02T12:00:00Z'}},{slug:'passado',payload:{title:'Evento passado',startsAt:'2025-01-01T12:00:00Z'}},{slug:'invalido',payload:{title:'Sem data',startsAt:'not-a-date'}}];
 const html=approvedHome(b.pages['/'].body,{articles,events,now});
 assert.match(html,/\/eventos\/feira\//);assert.match(html,/2027-05-02T12:00:00Z/);
 assert.doesNotMatch(html,/Evento passado|Sem data/);
 assert.doesNotMatch(approvedHome(b.pages['/'].body,{articles,events:[],now}),/Próximos eventos/);
});
