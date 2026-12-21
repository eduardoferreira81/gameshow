import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialRank} from './editorial-priority.mjs';
const now=Date.parse('2026-12-21T12:00:00Z');
test('recent major news ranks above stale community news',()=>{
 assert.ok(editorialRank({title:'Nintendo anuncia novo Mario',date:'2026-12-20'},{now})>
  editorialRank({title:'Atualização comunitária',date:'2026-08-01'},{now}));
});
test('recent independent news remains eligible and priorities add weight',()=>{
 const item={title:'Jogo independente recebe atualização',date:'2026-12-20'};
 assert.ok(editorialRank(item,{now})>0);
 assert.ok(editorialRank(item,{now,priorities:['independente']})>editorialRank(item,{now}));
});
test('missing dates do not receive freshness points',()=>{
 assert.equal(editorialRank({title:'Projeto'},{now}),0);
});
