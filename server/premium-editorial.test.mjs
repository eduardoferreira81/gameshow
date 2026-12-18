import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {newsroomSection,newsroomArticle,newsroomRecords,newsroomSearch} from './newsroom-public.mjs';
const html=element=>renderToStaticMarkup(element);
test('editorial directories identify category and do not require article images',()=>{
 const page=html(newsroomSection('/noticias/',[{slug:'teste',title:'Notícia',summary:'Resumo',content_type:'news',fact_state:'official'}]));
 assert.match(page,/Acervo editorial/);assert.match(page,/ds-card__placeholder/);
 assert.match(page,/\/materias\/teste\//);assert.match(page,/Notícias/);
});
test('release calendar uses semantic dates and links only when available',()=>{
 const page=html(newsroomRecords('release',[{slug:'jogo',payload:{title:'Jogo',date:'2027-04-23',platforms:['PC'],articleSlug:'materia'}}]));
 assert.match(page,/dateTime="2027-04-23"/i);assert.match(page,/\/materias\/materia\//);
 assert.match(page,/ds-release-card/);
});
test('article header displays author name and dates',()=>{
 const page=html(newsroomArticle({title:'Título',content_type:'analysis',fact_state:'confirmed',summary:'Resumo',
 body:'Texto',profileTitle:'Nome',published_at:'2026-12-18T12:00:00Z',metadata:{profile:'nome'}}));
 assert.match(page,/ds-article-head/);assert.match(page,/Nome/);assert.match(page,/Publicado em/);
});

test('search matches accents and escapes user input',()=>{
 const page=html(newsroomSearch('acao',[{slug:'acao',title:'Ação',summary:'',content_type:'news'}]));
 assert.match(page,/\/materias\/acao\//);assert.match(page,/Ação/);
 const unsafe=html(newsroomSearch('<script>'));assert.doesNotMatch(unsafe,/<script>/);
});
