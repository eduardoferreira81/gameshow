import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ViewSwitch} from '../design-system/view-switch.mjs';
import {consoleMediaEntries} from '../cms/console-media-migration.mjs';
import {consoleSeed,isCatalogImage} from '../cms/console-seed.mjs';
import {ArticleGallery} from '../design-system/article-media.mjs';
import {newsroomRecord} from './newsroom-public.mjs';
test('view switch exposes accessible icon controls without visible labels',()=>{
 const html=renderToStaticMarkup(React.createElement(ViewSwitch));
 assert.match(html,/aria-label="Lista"/);assert.match(html,/aria-label="Grade"/);
 assert.equal((html.match(/<svg/g)||[]).length,2);assert.doesNotMatch(html,/>Lista<|>Grade</);
});
test('console media migration preserves original provenance and uses catalog assets',()=>{
 for(const r of consoleSeed())for(const m of consoleMediaEntries(r.slug,r.payload)){
  assert.ok(isCatalogImage(m.payload.assetPath),m.payload.assetPath);
  assert.equal(m.payload.consoleSlug,r.slug);assert.ok(m.payload.proof);
 }
});
test('gallery exposes zoom links and accessible navigation',()=>{
 const images=['14','19'].map(n=>({assetPath:'/assets/next-level/media/game-factorio-'+n+'.webp',alt:n}));
 const html=renderToStaticMarkup(React.createElement(ArticleGallery,{images}));
 assert.match(html,/data-ds-gallery/);assert.match(html,/data-gallery-next/);
 assert.equal((html.match(/data-image-zoom/g)||[]).length,2);
});
test('profile uses the editorial rail and linked story cards',()=>{
 const html=renderToStaticMarkup(newsroomRecord('profile',{payload:{title:'Theo',specialty:'Estratégia'},articles:[{slug:'factorio',title:'Factorio',content_type:'review'}]}));
 assert.match(html,/gs-article-rail/);assert.match(html,/Leia também/);assert.match(html,/Explore por assunto/);assert.match(html,/\/materias\/factorio\//);
 assert.ok(html.indexOf('Leia também')<html.indexOf('Explore por assunto'));
 assert.ok(html.indexOf('Explore por assunto')<html.indexOf('gs-rail-ad'));
});
