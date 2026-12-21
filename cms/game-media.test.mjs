import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaGames,gameMediaRecords,mediaMatchesGame} from './game-media.mjs';
const image=(slug,payload={},state='published')=>({slug,state,payload:{verified:true,proof:'proof',license:'CC',...payload}});
test('game galleries use explicit links and preserve imported collection links',()=>{
 const rows=[image('collection-stk'),image('collection-factorio-14'),image('custom',{gameSlug:'factorio'}),
  image('draft',{gameSlug:'factorio'},'draft'),image('unverified',{gameSlug:'factorio',verified:false})];
 assert.deepEqual(mediaGames(rows[0]),['supertuxkart']);
 assert.deepEqual(gameMediaRecords(rows,'factorio').map(r=>r.slug),['collection-factorio-14','custom']);
 assert.deepEqual(gameMediaRecords(rows,'unknown'),[]);
});
test('different games never share an unrelated gallery',()=>{
 const astro=image('astro',{gameSlug:'astro-bot'}),street=image('street',{gameSlug:'street-fighter-6'});
 assert.deepEqual(gameMediaRecords([astro,street],'street-fighter-6').map(r=>r.slug),['street']);
 assert.deepEqual(gameMediaRecords([astro,street],'astro-bot').map(r=>r.slug),['astro']);
 assert.equal(mediaMatchesGame(astro,''),false);
 assert.equal(mediaMatchesGame({...astro,gameSlugs:['other']},'other'),true);
});

test('organization separates platform versions without duplicating games',async()=>{
 const {mediaOrganization,mediaMatchesPlatform}=await import('./game-media.mjs');
 const game={slug:'gta-v',payload:{companySlug:'company-rockstar'}};
 const ps4=image('gta-ps4',{gameSlug:'gta-v',platformSlug:'playstation-4'});
 const ps5=image('gta-ps5',{gameSlug:'gta-v',platformSlug:'playstation-5'});
 assert.deepEqual(mediaOrganization(ps4,new Map([[game.slug,game]])),{company:'company-rockstar',platform:'playstation-4',game:'gta-v'});
 assert.equal(mediaMatchesPlatform(ps5,'playstation-4'),false);
});

test('explicit company and multiple game associations remain discoverable',async()=>{
 const {mediaOrganization}=await import('./game-media.mjs');
 const row=image('custom',{companySlug:'company-studio',gameSlug:'first',gameSlugs:['second']});
 assert.deepEqual(mediaGames(row),['first','second']);
 assert.equal(mediaOrganization(row,new Map()).company,'company-studio');
 assert.equal(mediaMatchesGame(row,'second'),true);
});
