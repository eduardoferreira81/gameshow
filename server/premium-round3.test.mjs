import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ArticleImage} from '../design-system/article-media.mjs';
import {releaseNotes} from '../design-system/release-title.mjs';
import {relatedStories} from './premium-editorial.mjs';
import {renderNewsroomRoute,calendarRecords} from '../cms/newsroom-routes.mjs';
import {engagementMarkup} from './public-engagement.mjs';
import {applySiteMenu} from './site-menu.mjs';
import menu from '../wp-content/themes/gameshow/design-system/site-menu.js';
const story=(slug,type='news',metadata={})=>({slug,title:'Story '+slug,summary:'Summary',body:'Body',content_type:type,fact_state:'official',published_at:'2026-12-25T12:00:00Z',metadata});
test('only console catalog media receives transparent, bounded console framing',()=>{
 const image={assetPath:'/assets/next-level/media/console-preview-playstation-5.webp',alt:'Console'};
 const markup=renderToStaticMarkup(React.createElement(ArticleImage,{image}));
 assert.match(markup,/ds-article-image--console/);
 const artwork=renderToStaticMarkup(React.createElement(ArticleImage,{image:{assetPath:'/cms-media/'+'a'.repeat(64)+'.webp',alt:'Artwork'}}));
 assert.doesNotMatch(artwork,/ds-article-image--console/);
});
test('hardware remains visible in header even when saved entry is disabled',()=>{
 const config=menu.defaults();config.header.find(x=>x.id==='hardware').enabled=false;
 const html='<html><nav class="nl-nav"></nav><footer><nav></nav></footer></html>';
 const result=applySiteMenu(html,config,'/');
 assert.match(result.match(/<nav class="nl-nav">.*?<\/nav>/)[0],/href="\/hardware\/"/);
 assert.equal(config.header.find(x=>x.id==='hardware').enabled,false);
});
test('related stories prioritize matching editorial type without losing platform relevance',()=>{
 const current=story('ps5','hardware',{platforms:['PS5']});
 const list=[story('latest','news'),story('hardware','hardware'),story('platform','news',{platforms:['PS5']})];
 assert.deepEqual(relatedStories(current,list).map(a=>a.slug),['platform','hardware','latest']);
});
test('release notes preserve verified event and disclose missing translation',async()=>{
 const title='EVANGELION Pack — Sonic Racing: CrossWorlds';
 assert.deepEqual(releaseNotes({title,translationMissing:true},'es'),['EVANGELION Pack','Artículo en portugués']);
 assert.deepEqual(releaseNotes({title:'Some unrelated title'},'pt-BR'),[]);
 const records=[{slug:'r',payload:{title,date:'2027-01-12',articleSlug:'sony'}}];
 const db={publicRecords:async k=>k==='release'?records:[],publicCalendar:async()=>[],publicList:async()=>[story('sony')]};
 const [row]=await calendarRecords(db,'en');
 assert.equal(row.payload.translationMissing,true);
 assert.equal(row.payload.date,'2027-01-12');
});
test('translation unavailable page has aligned content, original link and no sharing controls',async()=>{
 const db={publicGet:async()=>story('example'),publicRecords:async()=>[]};
 const raw=await renderNewsroomRoute(db,'/materias/example/',{locale:'en'});
 assert.match(raw,/gs-translation-missing/);assert.match(raw,/example\/?\?lang=pt-BR/);
 const html=engagementMarkup(raw,'/materias/example/','en');
 assert.doesNotMatch(html,/data-share=/);
});
