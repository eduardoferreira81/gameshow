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
