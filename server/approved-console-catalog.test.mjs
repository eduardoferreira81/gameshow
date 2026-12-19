import test from 'node:test';
import assert from 'node:assert/strict';
import {consoleSeed,isCatalogImage} from '../cms/console-seed.mjs';
import {previewBundle} from './full-preview.mjs';
import {approvedConsoleDirectory} from './approved-home.mjs';

test('approved catalog restores preview images and portable devices without mixing hybrids',async()=>{
 const seed=consoleSeed(),byId=new Map(seed.map(r=>[r.slug,r.payload]));
 assert.equal(seed.length,33);
 for(const [slug,asset] of [['wii',76],['nintendo-switch',78],['nintendo-switch-2',80],['game-boy',99]]){
  assert.equal(byId.get(slug).image.path,'/assets/approved-media/'+asset);
  assert.ok(isCatalogImage('/assets/approved-media/'+asset));
 }
 assert.equal(byId.get('nintendo-switch-2').kind,'hybrid');
 assert.equal(byId.get('game-boy').kind,'handheld');
 const b=await previewBundle();
 for(const r of seed.filter(r=>r.payload.image.path.startsWith('/assets/approved-media/'))){
  const index=Number(r.payload.image.path.split('/').pop());
  assert.match(b.assets[index],/^data:image\/webp;base64,/);
 }
 const html=approvedConsoleDirectory(b.pages['/consoles/'].body,seed.map(r=>({...r,payload:{...r.payload,coverPath:r.payload.image.path}})));
 assert.ok(html.includes('/assets/approved-media/76'));
 assert.ok(html.includes('/assets/approved-media/78'));
 assert.ok(html.includes('/assets/approved-media/80'));
 assert.ok(!html.includes('e h&#237;bridos')&&!html.includes('e híbridos'));
});
