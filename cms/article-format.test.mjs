import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleBlocks, formatMarker, visualMarker, parseVisualRows, serializeVisualRows } from './article-format.mjs';
import { renderPublishedArticle } from '../server/presentation.mjs';

test('plain-text articles keep their original interpretation',()=>{
  assert.deepEqual(articleBlocks('## Literal\r\n**Literal**'),[
    {kind:'p',nodes:[{kind:'text',text:'## Literal'}]},
    {kind:'p',nodes:[{kind:'text',text:'**Literal**'}]},
  ]);
});
test('structured formatting produces only allowed elements and retains literal source text',()=>{
  const body=[formatMarker,'## Contexto','Uma **palavra** com [fonte](https://example.org/noticia).','- A','- B','> Citação','<b>apenas texto</b>'].join('\n');
  assert.deepEqual(articleBlocks(body).map(x=>x.kind),['h2','p','ul','blockquote','p']);
  const html=renderPublishedArticle({slug:'teste',title:'Notícia de teste',summary:'Resumo',body});
  for(const expected of ['<h2>Contexto</h2>','<strong>palavra</strong>','href="https://example.org/noticia"','<ul><li>A</li><li>B</li></ul>','&lt;b&gt;apenas texto&lt;/b&gt;'])assert.ok(html.includes(expected),expected);
  assert.equal(articleBlocks(formatMarker+'\n').length,0);
});
test('only HTTPS URLs without embedded credentials are rendered as links',()=>{
  const body=[formatMarker,'[HTTP](http://example.org/)', '[relative](/noticia)', '[bad](https://editor@example.org/)'].join('\n');
  assert.ok(articleBlocks(body).every(block=>block.nodes.every(node=>node.kind==='text')));
});


test('visual blocks round trip in order without treating markup as HTML',()=>{
 const rows=[{kind:'h2',text:'Abertura'},{kind:'p',text:'<b>literal</b>'},{kind:'ul',text:'Um\nDois'}];
 const body=serializeVisualRows(rows);
 assert.deepEqual(parseVisualRows(body),rows);
 assert.deepEqual(articleBlocks(body).map(x=>x.kind),['h2','p','ul']);
 const rendered=renderPublishedArticle({slug:'visual',title:'Visual',summary:'QA',body});
 assert.match(rendered,/<h2>Abertura<\/h2>/u);
 assert.match(rendered,/&lt;b&gt;literal&lt;\/b&gt;/u);
 assert.match(rendered,/<ul><li>Um<\/li><li>Dois<\/li><\/ul>/u);
 assert.equal(serializeVisualRows([{kind:'script',text:'invalid'}]),null);
 assert.equal(serializeVisualRows([{kind:'p',text:'  '}]),null);
 assert.equal(parseVisualRows(visualMarker+'\n{}'),null);
 assert.deepEqual(articleBlocks(visualMarker+'\n{}'),[]);
});

test('editorial tables are rectangular, bounded, captioned and escaped in SSR',()=>{
 const table={kind:'table',caption:'Comparação QA',cells:[['Console','Estado'],['<b>Saturn</b>','Verificado']]};
 const body=serializeVisualRows([table]);
 assert.deepEqual(parseVisualRows(body),[table]);
 assert.deepEqual(articleBlocks(body),[table]);
 const html=renderPublishedArticle({slug:'tabela',title:'Tabela',summary:'QA',body});
 assert.match(html,/<caption>Comparação QA<\/caption>/u);
 assert.match(html,/<th scope="col">Console<\/th>/u);
 assert.match(html,/<td>&lt;b&gt;Saturn&lt;\/b&gt;<\/td>/u);
 assert.ok(html.includes('next-level/primitives.css'));
 for(const invalid of [
  {...table,caption:' '},{...table,cells:[['A',''],['X','Y']]},
  {...table,cells:[['A','B'],['X']]},{...table,cells:[['A','B'],['X','x'.repeat(241)]]},
  {...table,cells:Array.from({length:14},()=>['A','B'])},{...table,rawHtml:'not allowed'},
 ]){
  assert.equal(serializeVisualRows([invalid]),null);
  assert.deepEqual(articleBlocks(visualMarker+'\n'+JSON.stringify([invalid])),[]);
 }
});
