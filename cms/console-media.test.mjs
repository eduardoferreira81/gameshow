import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleIdentity,mediaTypes} from './console-media.mjs';
import {consoleSeed} from './console-seed.mjs';
test('console identities prefer verified logo media and otherwise use known marks',()=>{
 const custom={verified:true,proof:'documented',license:'permitted',assetType:'console-logo',assetPath:'/cms-media/'+'a'.repeat(64)+'.webp',credit:'Publisher'};
 assert.equal(consoleIdentity('playstation-5',{title:'PS5'},custom).src,custom.assetPath);
 assert.notEqual(consoleIdentity('playstation-5',{title:'PS5'},{...custom,verified:false}).src,custom.assetPath);
 assert.equal(consoleIdentity('unknown',{title:'Unknown'},null),null);
 assert.ok(mediaTypes.includes('console-edition'));
});
test('catalog console images have attribution and stable distinct paths',()=>{
 const entries=consoleSeed();
 assert.equal(new Set(entries.map(e=>e.slug)).size,entries.length);
 for(const e of entries){
  assert.ok(e.payload.image.path.startsWith('/assets/next-level/media/'));
  assert.ok(e.payload.image.source.startsWith('https://'));
  assert.ok(e.payload.image.license);
  assert.ok(e.payload.image.credit);
 }
});
