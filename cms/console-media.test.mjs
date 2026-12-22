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

import {readFile} from 'node:fs/promises';
import {updatedConsolePhoto} from './console-photo-updates.mjs';
test('every default catalog photograph has a real alpha-capable WebP and replacement credits',async()=>{
 for(const {slug,payload:{image}} of consoleSeed()){
  const bytes=await readFile(new URL('../wp-content/themes/gameshow/design-system/media/'+image.path.split('/').at(-1),import.meta.url));
  assert.equal(bytes.toString('ascii',12,16),'VP8X',slug);
  assert.ok(bytes[20]&0x10,slug+' alpha channel');
 }
 for(const [slug,file,old,source] of [
  ['playstation-4','playstation-4-front.webp','Sony-PlayStation-4-PS4-Console-FL.jpg','PS4-Console-wDS4.png'],
  ['xbox-one','xbox-one-front.webp','Xbox-One-Console-FL.jpg','Xbox-One-Console-FL.png'],
  ['xbox','xbox-front.webp','Xbox-Console-Front.jpg','Xbox-Console-Set.png']]){
  const path='/assets/next-level/media/'+file;
  const original={path,source:'https://commons.wikimedia.org/wiki/File:'+old};
  const updated=updatedConsolePhoto(slug,original);
  assert.equal(updated.path,path);
  assert.ok(updated.source.endsWith('/File:'+source));
  assert.equal(updatedConsolePhoto(slug,updated),updated);
  const custom={...original,path:'/cms-media/custom.webp'};
  assert.equal(updatedConsolePhoto(slug,custom),custom);
 }
});
