import test from 'node:test';
import assert from 'node:assert/strict';
import { renderNewsroomRoute } from './newsroom-routes.mjs';

test('CMS home and articles render published data with the editorial design system',async()=>{
  const article={slug:'teste',title:'Matéria de teste',summary:'Resumo',body:'Texto original.',content_type:'review',
    fact_state:'official',metadata:{platforms:['PC'],score:9.5,sources:[{url:'https://example.com/',name:'Fonte'}]}};
  const newsroom={publicList:async()=>[article],publicRecord:async()=>null,publicRecords:async()=>[],publicGet:async()=>article};
  const home=await renderNewsroomRoute(newsroom,'/');
  assert.match(home,/home-lead/);assert.match(home,/Reviews em Destaque/);assert.match(home,/9,5/);
  const page=await renderNewsroomRoute(newsroom,'/materias/teste/');
  assert.match(page,/Texto original/);assert.match(page,/Fontes e créditos/);
});
