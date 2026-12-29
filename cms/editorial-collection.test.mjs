import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { collectionArticles, critics, companies, games, editorialMedia, isEditorialAsset } from './editorial-collection.mjs';
import { consoleSeed, isCatalogImage } from './console-seed.mjs';
import { publicUrl } from './newsroom.mjs';
import { safeMediaPath } from '../design-system/article-media.mjs';
import {profileForGenre} from './preview-profiles.mjs';
const mediaRoot=new URL('../wp-content/themes/gameshow/design-system/media/',import.meta.url);
test('editorial collection has unique IDs, sourced content, linked profiles and licensed assets',async()=>{
 assert.equal(new Set(collectionArticles.map(a=>a.slug)).size,collectionArticles.length);
 assert.ok(collectionArticles.length>=16);
 for(const a of collectionArticles){
  assert.ok(a.body.split('\n').length>=3&&a.metadata.sources.every(s=>publicUrl(s.url)&&s.evidence));
  assert.ok(critics.some(p=>p.slug===a.metadata.profile));
  if(a.metadata.media)assert.ok(editorialMedia.some(m=>m.slug===a.metadata.media));
 }
 assert.equal(critics.length,8);
 assert.equal(profileForGenre(['esporte','futebol']),'davi-placar');
 assert.equal(profileForGenre(['puzzle','ritmo']),'mila-prisma');
 assert.equal(profileForGenre(['estratégia','simulação']),'dante-moraes');
 assert.equal(profileForGenre(['retro','luta']),'ryuji-sato');
 assert.equal(profileForGenre(['retro']),null);
 assert.equal(critics.find(p=>p.slug==='pixel').payload.active,false);
 for(const profile of critics)await access(new URL(profile.payload.portrait.split('/').pop(),mediaRoot));
 for(const m of editorialMedia){
  assert.ok(isEditorialAsset(m.payload.assetPath)&&safeMediaPath(m.payload.assetPath));
  assert.ok(publicUrl(m.payload.proof)&&m.payload.license);
  await access(new URL(m.payload.assetPath.split('/').pop(),mediaRoot));
 }
 for(const p of critics)await access(new URL(p.payload.portrait.split('/').pop(),mediaRoot));
 for(const p of companies)assert.ok(publicUrl(p.payload.url)&&!p.payload.enabled);
 assert.equal(games.length,12);
 for(const c of consoleSeed()){
  assert.ok(isCatalogImage(c.payload.image.path));
  await access(new URL(c.payload.image.path.split('/').pop(),mediaRoot));
 }
 assert.equal(safeMediaPath('/assets/next-level/media/platform-illustration-v1.webp'),null);
});
