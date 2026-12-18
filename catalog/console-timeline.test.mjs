import test from 'node:test';
import assert from 'node:assert/strict';
import t from './console-timeline.cjs';
import {consoleSeed} from '../cms/console-seed.mjs';
import {filterPreviewConsoles,parseConsoleQuery} from './console-query.mjs';
const all=consoleSeed().map(({slug,payload})=>({...payload,id:slug,name:payload.title}));
test('worldwide launch orders Saturn before PlayStation',()=>{
 const s=all.find(x=>x.id==='sega-saturn'),p=all.find(x=>x.id==='playstation');
 assert.equal(t.firstRelease(s),'1994-11-22');assert.equal(t.firstRelease(p),'1994-12-03');
 assert.ok(t.compareRelease(s,p)<0);
 const result=filterPreviewConsoles(all,{q:'',order:'generation',page:1});
 assert.equal(result.items[0].generation,'9');
 assert.equal(parseConsoleQuery(new URLSearchParams()).order,'generation');
});
test('navigation never crosses desktop and handheld families',()=>{
 for(const c of all)for(const view of ['generation','brand']){
  const n=t.neighbors(all,c,view);
  for(const other of [n.previous,n.next].filter(Boolean))assert.equal(t.family(c.kind),t.family(other.kind));
  assert.ok(n.index>0&&n.index<=n.total);
 }
});
test('regional dates validate precision and source',()=>{
 assert.ok(t.validReleaseDates([{region:'Japão',date:'1994-11-22',sourceUrl:'https://sega.jp/'}]));
 assert.ok(t.validDate('1994-11'));assert.ok(!t.validDate('1994-02-30'));
 assert.ok(!t.validReleaseDates([{region:'Japão',date:'1994-11-22',sourceUrl:'javascript:alert(1)'}]));
 assert.equal(t.firstRelease({year:1994}), '1994');
});
