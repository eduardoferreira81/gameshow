import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const assets=new URL('../wp-content/themes/gameshow/design-system/',import.meta.url);
test('every newsroom area has three translated explanations and readable states',async()=>{
 const js=await readFile(new URL('newsroom.js',assets),'utf8');
 const modules=JSON.parse(js.match(/const modules=(\[[^;]+\]);/)[1].replaceAll("'",'"'));
 const context={window:{}};runInNewContext(await readFile(new URL('newsroom-guide.js',assets),'utf8'),context);
 const {entries,states,translations}=context.window.GSAdminGuide;
 for(const m of modules){
  assert.equal(entries[m]?.length,3,m);
  for(const line of entries[m]){assert.equal(line.length,3,m);assert.ok(line.every(Boolean),m);}
 }
 assert.equal(states.published,'Publicado');assert.equal(states.draft,'Rascunho');
 assert.ok(translations.some(x=>x[0]==='Versão'));
});
