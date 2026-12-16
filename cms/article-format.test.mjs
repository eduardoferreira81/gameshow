import { test } from 'node:test';
import assert from 'node:assert/strict';
import { articleBlocks, formatMarker } from './article-format.mjs';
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
