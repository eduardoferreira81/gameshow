import test from 'node:test';
import assert from 'node:assert/strict';
import {fullPreviewHtml} from './full-preview.mjs';
import {releaseFallbackArt} from '../design-system/release-art.mjs';

test('home removes hero CTA and supplies licensed release art with attribution',async()=>{
 const article={slug:'mega-man-dual-override-estreia-abril-2027',title:'Mega Man: Dual Override',summary:'Resumo',content_type:'news',
  published_at:'2026-12-18T12:00:00Z',metadata:{}};
 const db={publicList:async()=>[article],publicRecord:async()=>null,publicCalendar:async()=>[],
  publicRecords:async kind=>kind==='release'?[{slug:'mega-man',payload:{title:article.title,date:'2027-04-23',articleSlug:article.slug}}]:[]};
 const html=await fullPreviewHtml(db);
 const hero=html.match(/<article class="home-hero"[\s\S]*?<\/article>/)?.[0];
 assert.ok(hero);assert.doesNotMatch(hero,/class="ds-action/);
 assert.match(html,/home-release-art/);assert.match(html,/mega-man-dual-override\.webp/);
 assert.match(html,/creativecommons.org\/licenses\/by\/4.0/);
 assert.equal(releaseFallbackArt('Outro jogo'),null);
});
