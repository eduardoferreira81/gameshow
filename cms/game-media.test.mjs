import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaGames,gameMediaRecords} from './game-media.mjs';
const image=(slug,payload={},state='published')=>({slug,state,payload:{verified:true,proof:'proof',license:'CC',...payload}});
test('game galleries use explicit links and preserve imported collection links',()=>{
 const rows=[image('collection-stk'),image('collection-factorio-14'),image('custom',{gameSlug:'factorio'}),
  image('draft',{gameSlug:'factorio'},'draft'),image('unverified',{gameSlug:'factorio',verified:false})];
 assert.deepEqual(mediaGames(rows[0]),['supertuxkart']);
 assert.deepEqual(gameMediaRecords(rows,'factorio').map(r=>r.slug),['collection-factorio-14','custom']);
 assert.deepEqual(gameMediaRecords(rows,'unknown'),[]);
});
