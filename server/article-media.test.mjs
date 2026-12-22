import test from 'node:test';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement as h} from 'react';
import {ArticleGallery,mediaLayoutFor,safeMediaPath} from '../design-system/article-media.mjs';
import {newsroomArticle} from './newsroom-public.mjs';
const image=n=>({assetPath:'/cms-media/'+String(n).repeat(64)+'.png',alt:'Cena '+n,credit:'Crédito '+n});
const article={title:'Teste',summary:'Resumo',content_type:'review',fact_state:'official',body:'Primeiro\nSegundo\nTerceiro',metadata:{sources:[]}};
test('automatic layouts and explicit overrides',()=>{
 assert.equal(mediaLayoutFor('news','auto',3),'gallery');
 assert.equal(mediaLayoutFor('review','auto',3),'gallery');
 assert.equal(mediaLayoutFor('guide','gallery',2),'gallery');
 assert.equal(mediaLayoutFor('news','gallery',1),'cover');
 assert.equal(mediaLayoutFor('news','inline',1),'inline');
 assert.equal(safeMediaPath('https://example.com/image.png'),null);
});
test('gallery exposes credits and progressive controls; inline follows paragraph placement',()=>{
 const gallery=renderToStaticMarkup(h(ArticleGallery,{images:[image(1),image(2)]}));
 assert.match(gallery,/data-ds-gallery/);assert.match(gallery,/Crédito 2/);assert.match(gallery,/aria-label="Imagem anterior"/);
 const html=renderToStaticMarkup(newsroomArticle({...article,metadata:{mediaLayout:'inline'}},null,[{image:image(1),after:0},{image:image(2),after:1}]));
 assert.ok(html.indexOf('Primeiro')<html.indexOf('Crédito 1'));
 assert.ok(html.indexOf('Crédito 1')<html.indexOf('Segundo'));
 assert.doesNotMatch(html,/data-ds-gallery/);
});

test('publication and modification dates use Brazilian time and omit unchanged updates',async()=>{
 const {articleDates}=await import('./newsroom-public.mjs');
 const dates=articleDates({published_at:'2026-12-18 12:00:00.000000',updated_at:'2026-12-18 15:00:00.000000'});
 assert.equal(dates.length,2);assert.match(dates[0].labelDate,/09:00/);
 assert.equal(articleDates({published_at:'2026-12-18 12:00:00',updated_at:'2026-12-18 12:00:00'}).length,1);
});

test('one inline image follows its selected paragraph',()=>{
 const html=renderToStaticMarkup(newsroomArticle({...article,metadata:{mediaLayout:'inline'}},null,[{image:image(1),after:1}]));
 assert.ok(html.indexOf('Segundo')<html.indexOf('Crédito 1'));
 assert.ok(html.indexOf('Crédito 1')<html.indexOf('Terceiro'));
});

test('directory cards use a single cover and Factorio uses its gallery in the article',async()=>{
 const {newsroomSection}=await import('./newsroom-public.mjs');
 const html=renderToStaticMarkup(newsroomSection('/analises/',[{
   ...article,slug:'factorio-automacao',galleryImages:[image(1),image(2)],media:image(1)
 }]));
 assert.doesNotMatch(html,/gs-directory-gallery/);
 const factorio=renderToStaticMarkup(newsroomArticle({...article,slug:'factorio-automacao',metadata:{mediaLayout:'gallery'}},null,
  [14,19,21].map((n,i)=>({media:'collection-factorio-'+n,image:image(i+1),after:i}))));
 assert.match(factorio,/data-ds-gallery/);
});

test('selected cover precedes inline text and is not duplicated',()=>{
 const html=renderToStaticMarkup(newsroomArticle({...article,metadata:{media:'cover',mediaLayout:'inline'}},null,
  [{media:'cover',image:image(1),after:0},{media:'detail',image:image(2),after:1}]));
 assert.ok(html.indexOf('Crédito 1')<html.indexOf('Primeiro'));
 assert.equal(html.split('Crédito 1').length-1,1);
 assert.ok(html.indexOf('Segundo')<html.indexOf('Crédito 2'));
});
