import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../wp-content/themes/gameshow/design-system/component-catalog.js';
import {catalogPreview} from './ds-catalog-preview.mjs';
test('every registered component has a visible preview',()=>{
 for(const id of Object.keys(catalog.components)){
  const html=catalogPreview({component:id});
  assert.ok(html?.includes('data-example="'+id+'"'),id);
  const content=html.match(/data-example="[^"]+">([\s\S]*?)<\/div><\/section>/)?.[1];
  assert.ok(content?.trim(),id);
 }
 assert.match(catalogPreview({gallery:true,mode:'dark'}),/data-theme="dark"/);
 assert.equal(catalogPreview({component:'unknown'}),null);
});
