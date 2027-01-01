import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlToDOM} from 'html-react-parser';
import {normalizePublicControls} from '../design-system/public-controls.mjs';
import {presentSite} from './site-presentation.mjs';
import {previewBundle} from './full-preview.mjs';

const walk=(nodes,fn)=>nodes.forEach(n=>{fn(n);walk(n.children??[],fn)});
test('legacy platform switches use the same Action size and retain their state hooks',async()=>{
 const bundle=await previewBundle();
 const original=bundle.pages['/plataformas/'].body;
 const html=normalizePublicControls(original);
 const choices=[];
 walk(htmlToDOM(html),n=>{if(n.name==='button'&&(n.attribs['data-type-choice']||n.attribs['data-console-view']))choices.push(n)});
 assert.equal(choices.length,4);
 for(const n of choices){
  assert.equal(n.attribs.class,'ds-action');
  assert.equal(n.attribs['data-size'],'sm');
  assert.equal(n.attribs['data-ds-toggle'],'true');
  assert.equal(n.children[0].attribs.class,'ds-action__content');
 }
 assert.equal(normalizePublicControls(html),html);
 assert.equal(normalizePublicControls('<button data-gallery-next="true">→</button>'),'<button data-gallery-next="true">→</button>');
});
test('the Next Level public shell loads its action contract globally, without changing other themes',()=>{
 const shell='<html><head></head><body><nav></nav></body></html>';
 for(const path of ['/','/plataformas/','/noticias/','/materias/exemplo/','/busca/','/lancamentos/']){
  assert.match(presentSite(shell,{path,query:new URLSearchParams()}),/action-controls\.css/);
 }
 assert.doesNotMatch(presentSite(shell,{path:'/',query:new URLSearchParams({ 'tema-preview':'signal' })}),/action-controls\.css/);
});
