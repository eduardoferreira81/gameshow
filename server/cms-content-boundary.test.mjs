import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarRecords} from '../cms/newsroom-routes.mjs';
import {createGameshow} from './app.mjs';
import {once} from 'node:events';
test('calendar combines published CMS release records and published article events',async()=>{
 const db={publicRecords:async k=>k==='release'?[{slug:'real',payload:{title:'Real',date:'2027-01-02'}}]:[],
  publicCalendar:async()=>[{slug:'article-event',payload:{title:'Article event',date:'2027-01-01'}}]};
 assert.deepEqual((await calendarRecords(db)).map(r=>r.slug),['article-event','real']);
});
test('production preview does not serve sample pages when CMS is unavailable',async t=>{
 const s=createGameshow({fullPreview:true}).listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>s.close());
 const base='http://127.0.0.1:'+s.address().port;
 assert.equal((await fetch(base+'/')).status,503);
 assert.equal((await fetch(base+'/materias/factorio-automacao/')).status,404);
});
