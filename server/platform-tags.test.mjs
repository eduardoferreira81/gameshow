import test from 'node:test';
import assert from 'node:assert/strict';
import tags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {PlatformTag,ArticleTaxonomy} from '../design-system/platform-tag.mjs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
test('platform colors use family defaults and accept only hex overrides',()=>{
 assert.deepEqual(tags.colors('playstation-5'),tags.colors('ps6'));
 assert.notDeepEqual(tags.colors('xbox-series-x'),tags.colors('playstation-5'));
 assert.deepEqual(tags.colors('xbox',{tagStyle:{base:'#123456',accent:'#abcdef'}}),{base:'#123456',accent:'#abcdef'});
 assert.equal(tags.validStyle({base:'red',accent:'#abcdef'}),false);
 assert.deepEqual(tags.colors('xbox',{tagStyle:{base:'url(bad)'}}),tags.colors('xbox'));
});
test('article tags resolve canonical published records and render shared styles',()=>{
 const consoles=[{slug:'playstation-5',payload:{title:'PlayStation 5',tagStyle:{base:'#123456',accent:'#abcdef'}}}];
 const settings=[{slug:'editorial-tag-indie',state:'published',payload:{title:'Indie'}},{slug:'editorial-tag-hidden',state:'draft',payload:{title:'Oculta'}}];
 const resolved=tags.resolve({platformSlugs:['playstation-5'],tagSlugs:['indie','hidden']},consoles,settings);
 assert.equal(resolved.platformTags[0].style['--gs-tag-base'],'#123456');
 assert.equal(resolved.editorialTags.length,1);
 assert.match(renderToStaticMarkup(React.createElement(ArticleTaxonomy,{article:resolved})),/PlayStation 5/);
 assert.match(renderToStaticMarkup(React.createElement(PlatformTag,{tag:resolved.platformTags[0]})),/gs-platform-tag/);
 assert.equal(tags.resolve({platforms:['PlayStation 5']},consoles).platformTags.length,1);
});
