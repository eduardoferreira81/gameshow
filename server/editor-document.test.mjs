import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDocument,documentText,safeEditorLink} from '../editor/document.mjs';
import {renderEditorialDocument} from '../editor/render.mjs';
import {renderToStaticMarkup} from 'react-dom/server';

const doc={type:'doc',content:[
 {type:'paragraph',content:[{type:'text',text:'Primeiro ',marks:[{type:'bold'}]},{type:'text',text:'texto',marks:[{type:'italic'},{type:'underline'}]}]},
 {type:'editorialImage',attrs:{media:'cena',caption:'Cena',alt:'Descrição'}},
 {type:'heading',attrs:{level:2},content:[{type:'text',text:'Próxima seção',marks:[{type:'link',attrs:{href:'/noticias/'}}]}]}
]};
test('documento preserva texto, formatação e posição da mídia',()=>{
 const {document,images}=validateDocument(doc);
 assert.deepEqual(images,['cena']);
 assert.equal(documentText(document),'Primeiro texto\nPróxima seção');
 const html=renderToStaticMarkup(renderEditorialDocument(document,new Map([['cena',{assetPath:'/assets/next-level/media/game-factorio-14.webp',alt:'Original'}]])));
 assert.match(html,/<strong>Primeiro /);
 assert.match(html,/<h2>/);
 assert.ok(html.indexOf('<figure')>html.indexOf('</p>'));
 assert.ok(html.indexOf('<figure')<html.indexOf('<h2>'));
});
test('rejeita formatação livre, URLs inseguras e imagens duplicadas',()=>{
 assert.equal(safeEditorLink('javascript:alert(1)'),null);
 assert.equal(safeEditorLink('//evil.example'),null);
 assert.equal(safeEditorLink('https://user:pass@example.com'),null);
 assert.throws(()=>validateDocument({type:'doc',content:[{type:'html',text:'<script>'}]}));
 assert.throws(()=>validateDocument({type:'doc',content:[{type:'paragraph',content:[{type:'text',text:'x',marks:[{type:'fontSize'}]}]}]}));
 assert.throws(()=>validateDocument({type:'doc',content:[doc.content[1],doc.content[1]]}));
 assert.throws(()=>validateDocument({type:'doc',content:[{type:'heading',attrs:{level:1}}]}));
});
