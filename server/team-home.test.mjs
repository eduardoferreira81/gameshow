import test from 'node:test';
import assert from 'node:assert/strict';
import {fullPreviewHtml} from './full-preview.mjs';
import {newsroomHome,newsroomRecords} from './newsroom-public.mjs';
import {renderToStaticMarkup} from 'react-dom/server';

test('editorial team remains in its directory and is absent from the home',async()=>{
 const profiles=[{slug:'lia-vetor',payload:{title:'Maya Apex',specialty:'Corridas',description:'Perfil'}}];
 const newsroom={publicList:async()=>[],publicRecord:async()=>null,
  publicRecords:async kind=>kind==='profile'?profiles:[],publicCalendar:async()=>[]};
 const html=await fullPreviewHtml(newsroom);
 const main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0]??'';
 assert.ok(main);assert.doesNotMatch(main,/ds-team-card|\/equipe\/maya-apex\//);
 assert.doesNotMatch(renderToStaticMarkup(newsroomHome([],null,[],{profiles})),/ds-team-card/);
 assert.match(renderToStaticMarkup(newsroomRecords('profile',profiles)),/Maya Apex/);
});

test('Redação and Equipe render published CMS profiles instead of the legacy directory',async()=>{
 const {createGameshow}=await import('./app.mjs');
 const {previewProfiles}=await import('../cms/preview-profiles.mjs');
 const profiles=previewProfiles.map(p=>({slug:p.id,payload:p.payload}));
 const newsroom={publicList:async()=>[],publicRecords:async kind=>kind==='profile'?profiles:[],publicRecord:async()=>null};
 const server=createGameshow({fullPreview:true,newsroom}).listen(0,'127.0.0.1');
 await new Promise(r=>server.once('listening',r));
 try{
  for(const path of ['/redacao/','/equipe/']){
   const response=await fetch('http://127.0.0.1:'+server.address().port+path);
   assert.equal(response.status,200);
   const html=await response.text(),main=html.match(/<main\b[\s\S]*?<\/main>/)?.[0]??'';
   for(const p of previewProfiles.filter(p=>p.payload.active!==false)){
    assert.ok(main.includes(p.payload.title),path+' '+p.payload.title);
    assert.ok(main.includes(p.payload.portrait),path+' '+p.payload.portrait);
   }
   assert.doesNotMatch(main,/Nico Pixel/);
   assert.doesNotMatch(main,/>Kika<|>Ryuji<|>Pixel<|>Byte</);
  }
 }finally{server.close();}
});
