import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import React from 'react';
import {DirectoryRow} from './newsroom-public.mjs';
import {isSpecialFeature,displayHeadline,coverFocus} from './premium-editorial.mjs';
import {renderNewsroomRoute} from '../cms/newsroom-routes.mjs';
import {publicSearch} from './public-search.mjs';
import {approvedHome} from './approved-home.mjs';
import {previewBundle} from './full-preview.mjs';
import {publicationGroups} from '../design-system/publication-day.mjs';
const article=(slug,type='news',metadata={})=>({slug,title:'Jogo '+slug,summary:'Resumo',body:'Texto',content_type:type,fact_state:'official',published_at:'2026-12-25T12:00:00Z',metadata});
test('explicit special metadata and exact legacy tags; no title inference',()=>{
 assert.equal(isSpecialFeature(article('especial')),false);
 assert.equal(isSpecialFeature(article('a','news',{tags:['Especial']})),true);
 assert.equal(isSpecialFeature(article('a','news',{tags:['especial edição']})),false);
 assert.equal(isSpecialFeature(article('a','news',{tags:['Especial'],specialFeature:false})),false);
});
test('approved cover takes precedence over console logo',()=>{
 const a={...article('console','hardware',{coverFocus:'top'}),media:{assetPath:'/cms-media/'+'a'.repeat(64)+'.webp'},consoleIdentity:{src:'/logo.png',name:'Console'}};
 const html=renderToStaticMarkup(React.createElement(DirectoryRow,{article:a,locale:'pt-BR'}));
 assert.match(html,/cms-media/);assert.match(html,/data-cover-focus="top"/);assert.doesNotMatch(html,/logo\.png/);
});
test('source date does not move an article backwards in actual publication feed',()=>{
 const a=article('a','news',{editorialDate:'2026-12-10'});
 assert.equal(publicationGroups([a])[0].day,'2026-12-25');
 assert.equal(a.metadata.editorialDate,'2026-12-10');
});
test('mixed home keeps valid full title and curated calling title, plus side sections',async()=>{
 const a=article('hero','news',{headline:'Chamada curta',coverFocus:'left'});
 assert.equal(displayHeadline(a),'Chamada curta');assert.equal(coverFocus(a),'left');
 const list=[a,...Array.from({length:10},(_,i)=>article('news-'+i)),article('hardware','hardware'),article('retro','retro'),article('analysis','analysis'),article('guide','guide')];
 const b=await previewBundle(),html=approvedHome(b.pages['/'].body,{articles:list});
 assert.match(html,/Chamada curta/);assert.match(html,/title="Jogo hero"/);assert.match(html,/home-premium-extra/);
 for(const slug of ['hardware','retro','analysis','guide'])assert.match(html,new RegExp('/materias/'+slug+'/'));
});
test('specials and search include only published structured matches',async()=>{
 const articles=[article('special','news',{tags:['Especial'],platforms:['PC']}),article('other','news',{platforms:['PS5']})];
 const db={publicList:async()=>articles,publicRecords:async()=>[],publicRecord:async()=>null};
 const specials=await renderNewsroomRoute(db,'/especiais/');
 assert.match(specials,/\/materias\/special\//);assert.doesNotMatch(specials,/\/materias\/other\//);
 const search=await publicSearch(db,new URLSearchParams({q:'Jogo',platform:'pc'}),'pt-BR');
 assert.match(search,/\/materias\/special\//);assert.doesNotMatch(search,/\/materias\/other\//);
});
