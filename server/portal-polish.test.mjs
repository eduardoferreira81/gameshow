import test from 'node:test';
import assert from 'node:assert/strict';
import {renderNewsroomRoute} from '../cms/newsroom-routes.mjs';
import {presentSite} from './site-presentation.mjs';
import {engagementMarkup} from './public-engagement.mjs';
import {searchResults} from './public-search.mjs';
const article=(slug,type='news')=>({slug,title:'Título '+slug,summary:'Resumo',body:'Texto.',content_type:type,fact_state:'official',metadata:{}});
test('article rail contains real related stories, advertising and accessible sharing',async()=>{
 const current=article('atual'),other=article('outra'),db={
  publicGet:async()=>current,publicList:async()=>[current,other],publicRecord:async()=>null,publicRecords:async()=>[]
 };
 const raw=await renderNewsroomRoute(db,'/materias/atual/');
 const html=engagementMarkup(presentSite(raw,{path:'/materias/atual/',query:new URLSearchParams()}),'/materias/atual/');
 assert.match(html,/gs-article-rail/);assert.match(html,/gs-rail-ad/);
 assert.match(html,/href="\/materias\/outra\/"/);assert.doesNotMatch(html,/gs-rail-story" href="\/materias\/atual/);
 assert.match(html,/gs-header-search/);assert.match(html,/action="\/busca\/"/);
 assert.match(html,/gs-rail-thumb/);assert.match(html,/Explore por assunto/);
 assert.match(html,/gs-language-flag/);assert.match(html,/aria-label="Português \(Brasil\)"/);
 assert.match(html,/portal-polish.css/);assert.match(html,/header-search.js/);
 assert.match(html,/data-share="copy"[^>]*aria-label="Copiar link"/);
});
test('header search returns only matching public links',async()=>{
 const db={publicList:async()=>[article('gta'),article('outro')],publicRecords:async()=>[]};
 assert.deepEqual(await searchResults(db,new URLSearchParams({q:'gta'}),'pt-BR'),[{title:'Título gta',href:'/materias/gta/'}]);
 assert.deepEqual(await searchResults(db,new URLSearchParams(),'pt-BR'),[]);
});

test('article author displays the verified profile portrait',async()=>{
 const current={...article('autor'),metadata:{profile:'lia-vetor'}},db={
  publicGet:async()=>current,publicList:async()=>[current],publicRecords:async()=>[],
  publicRecord:async(kind)=>kind==='profile'?{payload:{title:'Maya Apex',portrait:'/assets/next-level/media/critic-maya-apex.webp'}}:null
 };
 const html=await renderNewsroomRoute(db,'/materias/autor/');
 assert.match(html,/gs-author-card/);assert.match(html,/critic-maya-apex.webp/);assert.match(html,/Maya Apex/);
});

test('directory uses verified article covers, author portraits and accessible view controls',async()=>{
 const a={...article('noticia'),metadata:{media:'cover',profile:'lia-vetor'}};
 const db={publicList:async()=>[a],publicRecords:async kind=>kind==='media'?
   [{slug:'cover',payload:{verified:true,proof:'https://example.com/proof',license:'Editorial',assetPath:'/cms-media/'+'a'.repeat(64)+'.webp'}}]:
   kind==='profile'?[{slug:'lia-vetor',payload:{title:'Lia Vetor',portrait:'/assets/next-level/media/critic-maya-apex.webp'}}]:[]};
 const html=await renderNewsroomRoute(db,'/noticias/');
 assert.match(html,/gs-directory-row/);assert.match(html,/gs-directory-art/);
 assert.match(html,/critic-maya-apex.webp/);assert.match(html,/Lia Vetor/);
 assert.match(html,/directory-list/);assert.match(html,/directory-grid/);
});
