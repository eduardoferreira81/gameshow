import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ArticleImage} from '../design-system/article-media.mjs';
import {validInstitutional} from '../cms/institutional.mjs';
import {renderNewsroomRoute} from '../cms/newsroom-routes.mjs';
import {indexableHtml} from './app.mjs';
test('image captions and credits are separated and external links are safe',()=>{
 const html=renderToStaticMarkup(React.createElement(ArticleImage,{image:{assetPath:'/cms-media/'+'a'.repeat(64)+'.webp',alt:'Cena do jogo',credit:'Capcom',sourceUrl:'https://example.com/press'}}));
 assert.match(html,/ds-article-image__caption/);assert.match(html,/Cena do jogo/);assert.match(html,/Crédito /);assert.match(html,/Capcom/);
 const unsafe=renderToStaticMarkup(React.createElement(ArticleImage,{image:{assetPath:'/cms-media/'+'a'.repeat(64)+'.webp',credit:'Autor',sourceUrl:'javascript:alert(1)'}}));
 assert.doesNotMatch(unsafe,/javascript:/);
});
test('institutional pages require human review and no placeholders',async()=>{
 assert.equal(validInstitutional('privacidade',{title:'Privacidade',body:'Texto com [operador] e informações de privacidade.',humanVerified:true}),false);
 const payload={title:'Sobre',body:'Portal editorial dedicado à cobertura de videogames e suas plataformas.',humanVerified:true};
 assert.equal(validInstitutional('sobre',payload),true);
 assert.equal(await renderNewsroomRoute({publicRecord:async()=>null},'/sobre/'),null);
 assert.match(await renderNewsroomRoute({publicRecord:async()=>({payload})},'/sobre/'),/Portal editorial dedicado/);
});
test('canonical article metadata uses public absolute URLs',()=>{
 const html=indexableHtml('<head><script type="application/ld+json">{"@type":"Article","image":"/cms-media/a.webp","author":{"url":"/equipe/nico/"}}</script></head>','https://example.com','/materias/teste/');
 assert.match(html,/https:\/\/example.com\/cms-media\/a.webp/);assert.match(html,/mainEntityOfPage/);
});
