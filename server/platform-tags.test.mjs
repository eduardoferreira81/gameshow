import test from 'node:test';
import assert from 'node:assert/strict';
import tags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {Tag,ArticleTaxonomy} from '../design-system/platform-tag.mjs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
test('platform colors come from published CMS company settings',()=>{
 const settings=[
  {slug:'company-tag-sony',state:'published',payload:{title:'Sony',tagStyle:{base:'#123456',accent:'#abcdef'}}},
  {slug:'company-tag-microsoft',state:'published',payload:{title:'Microsoft',tagStyle:{base:'#237c32',accent:'#91df91'}}},
  {slug:'company-tag-sega',state:'draft',payload:{title:'Sega',tagStyle:{base:'#0077b6',accent:'#81d4fa'}}}
 ];
 assert.deepEqual(tags.colors('playstation-5',{makerId:'sony'},settings),{base:'#123456',accent:'#abcdef'});
 assert.deepEqual(tags.colors('xbox-series-x',{makerId:'microsoft'},settings),{base:'#237c32',accent:'#91df91'});
 assert.deepEqual(tags.colors('sega-saturn',{makerId:'sega'},settings),tags.colors('sega-saturn'));
 assert.deepEqual(tags.colors('console',{makerId:'sony',tagStyle:{base:'#112233',accent:'#aabbcc'}},settings),{base:'#123456',accent:'#abcdef'});
 assert.equal(tags.validStyle({base:'red',accent:'#abcdef'}),false);
});
test('all Atari console tags share the color stored for Atari in the CMS',()=>{
 const consoles=['atari-2600','atari-jaguar','atari-lynx'].map(slug=>({slug,state:'published',payload:{title:slug,maker:'Atari',makerId:'atari'}}));
 const settings=[{slug:'company-tag-atari',state:'published',payload:{title:'Atari',tagStyle:{base:'#8a4b2d',accent:'#dfad92'}}}];
 const resolved=tags.resolve({platformSlugs:consoles.map(r=>r.slug)},consoles,settings);
 assert.deepEqual(resolved.platformTags.map(r=>r.style['--gs-tag-base']),['#8a4b2d','#8a4b2d','#8a4b2d']);
 assert.deepEqual(resolved.platformTags.map(r=>r.style['--gs-tag-accent']),['#dfad92','#dfad92','#dfad92']);
});
test('article tags resolve canonical published records and render shared styles',()=>{
 const consoles=[{slug:'playstation-5',payload:{title:'PlayStation 5',tagStyle:{base:'#123456',accent:'#abcdef'}}}];
 const settings=[{slug:'editorial-tag-indie',state:'published',payload:{title:'Indie'}},{slug:'editorial-tag-hidden',state:'draft',payload:{title:'Oculta'}}];
 const resolved=tags.resolve({platformSlugs:['playstation-5'],tagSlugs:['indie','hidden']},consoles,settings);
 assert.equal(resolved.platformTags[0].style['--gs-tag-base'],'#123456');
 assert.equal(resolved.editorialTags.length,1);
 assert.match(renderToStaticMarkup(React.createElement(ArticleTaxonomy,{article:resolved})),/PLAYSTATION 5/);
 assert.match(renderToStaticMarkup(React.createElement(Tag,{label:'PlayStation 5',color:'playstation'})),/PLAYSTATION 5/);
 assert.equal(tags.resolve({platforms:['PlayStation 5']},consoles).platformTags.length,1);
});
