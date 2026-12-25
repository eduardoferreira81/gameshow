import test from 'node:test';
import assert from 'node:assert/strict';
import {articleReleaseEvents,mergeReleaseRecords} from './release-calendar.mjs';
import {createNewsroom} from './newsroom.mjs';
const release={key:'game',title:'Game',date:'2027-01-02',status:'confirmed',platforms:['PS5'],region:'Japão'};
const a={slug:'console-archives-raiden-dx-lancamento',fact_state:'official',body:'A HAMSTER confirmou que Console Archives RAIDEN DX chega digitalmente em 24 de dezembro de 2026 para PlayStation 5 e Nintendo Switch 2.',metadata:{media:'cover',sources:[{kind:'primary',url:'https://hamster.co.jp/en/release/10288/',evidence:'Data e plataformas.'}]}};
test('legacy recovery is guarded by the published claim and primary source',()=>{
 const rows=articleReleaseEvents(a);
 assert.equal(rows[0].date,'2026-12-24');
 assert.equal(rows[0].sourceUrl,a.metadata.sources[0].url);
 assert.deepEqual(articleReleaseEvents({...a,body:'Notícia diferente'}),[]);
 assert.deepEqual(articleReleaseEvents({...a,fact_state:'rumor'}),[]);
 assert.deepEqual(articleReleaseEvents({...a,metadata:{sources:[]}}),[]);
 assert.deepEqual(articleReleaseEvents({...a,metadata:{...a.metadata,releaseRecoveryDismissed:true}}),[]);
 assert.deepEqual(articleReleaseEvents({...a,metadata:{...a.metadata,releaseEvents:[release]}}),[{...release,gameSlug:''}]);
});
test('no inferred dates; separate region and platform dates and deduplicate manual overrides',()=>{
 assert.deepEqual(articleReleaseEvents({slug:'other',fact_state:'official',body:'Lançamento em 2027',metadata:{}}),[]);
 const row=(slug,payload)=>({slug,payload});
 const initial=row('game',release),same=row('different',{...release,platforms:['PlayStation 5']});
 const others=[row('game',{...release,date:'2027-02-03',region:'Brasil'}),row('game',{...release,date:'2027-01-03',platforms:['PC']})];
 const result=mergeReleaseRecords([initial,same,row('game',{...release,date:'2027-01-01'}),...others,row('invalid',{...release,date:'2027-02-30'})]);
 assert.deepEqual(result.map(r=>r.payload.date),['2027-01-02','2027-01-03','2027-02-03']);
 assert.equal(new Set(result.map(r=>r.slug)).size,3);
});
test('calendar queries only published articles and projects existing data with source and cover',async()=>{
 const n=createNewsroom({getConnection(){throw Error('read only');},async execute(sql,params){
  assert.match(sql,/a.state='published'/);assert.match(sql,/JSON_LENGTH/);assert.equal(params[0],'gameshow');
  return [[a]];
 }});
 const [r]=await n.publicCalendar();
 assert.equal(r.payload.articleSlug,a.slug);assert.equal(r.payload.imageMedia,'cover');
 assert.equal(r.payload.date,'2026-12-24');
});
