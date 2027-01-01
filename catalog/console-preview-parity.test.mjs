import test from 'node:test';
import assert from 'node:assert/strict';
import { htmlToDOM } from 'html-react-parser';
import { previewBundle } from '../server/full-preview.mjs';
import { consoleSeed } from '../cms/console-seed.mjs';
import navigation from './console-navigation.cjs';

test('all console families match the approved preview in both views',async()=>{
 const bundle=await previewBundle();
 const root={children:htmlToDOM(bundle.pages['/plataformas/'].body)};
 const groups={generation:new Map(),brand:new Map()};
 function visit(node,type,view){
  const a=node.attribs??{};
  type=a['data-console-type']??type;
  view=a['data-console-group']??view;
  const match=a.href?.match(/\/(?:plataformas|consoles)\/([^/]+)\/ficha/);
  if(match&&type&&groups[view])groups[view].set(match[1],type);
  for(const child of node.children??[])visit(child,type,view);
 }
 visit(root);
 const seed=consoleSeed();
 for(const [view,entries] of Object.entries(groups)){
  assert.equal(entries.size,seed.length,view);
  for(const {slug,payload} of seed)
   // The approved editorial correction supersedes the archived preview snapshot.
   assert.equal(navigation.family(payload.kind),
    ['nintendo-switch','nintendo-switch-2'].includes(slug)?'mesa':entries.get(slug),view+' · '+slug);
 }
});
