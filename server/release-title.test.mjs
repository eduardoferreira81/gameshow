import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseGameTitle,releaseDisplayTitle,releaseDetails} from '../design-system/release-title.mjs';
import {calendarRecords} from '../cms/newsroom-routes.mjs';

test('only known release-label aliases are simplified, not arbitrary proper names',()=>{
 const examples=[
 ['Gaiapolis — Arcade Archives / Arcade Archives 2','Gaiapolis'],
 ['RAIDEN DX (Console Archives)','Raiden DX'],
 ['EVANGELION Pack — Sonic Racing: CrossWorlds','Sonic Racing: CrossWorlds'],
 ['ARIA BLUE I. Natsuoto (Japão)','ARIA BLUE I. Natsuoto'],
 ['Stellar Warfare 1.0','Stellar Warfare'],
 ['Sunny Grove','Sunny Grove'],
 ['Game: Subtitle (Special Edition) 2.0','Game: Subtitle (Special Edition) 2.0'],
 ['The Last of Us Part II','The Last of Us Part II']
 ];
 for(const [title,expected] of examples)assert.equal(releaseGameTitle({title}),expected);
 assert.equal(releaseDisplayTitle({title:'Sunny Grove',region:'Brasil',status:'rumor'}),'Sunny Grove · Rumor');
 assert.equal(releaseDetails({title:examples[2][0],region:'Japão'}),examples[2][0]+' · Japão');
});
test('calendar uses a published linked game name without changing original release data',async()=>{
 const row={slug:'release',payload:{title:'Pacote de expansão — Nome do jogo',gameSlug:'game',date:'2027-01-02',region:'Japão',platforms:['PC']}};
 const db={publicRecords:async kind=>kind==='release'?[row]:kind==='game'?[{slug:'game',payload:{title:'Nome do jogo: subtítulo'}}]:[],publicCalendar:async()=>[]};
 const [event]=await calendarRecords(db);
 assert.equal(releaseGameTitle(event.payload),'Nome do jogo: subtítulo');
 assert.equal(event.payload.title,row.payload.title);
 assert.equal(event.payload.date,row.payload.date);
 assert.equal(event.payload.region,row.payload.region);
 assert.deepEqual(event.payload.platforms,row.payload.platforms);
 assert.equal(row.payload.gameTitle,undefined);
});
