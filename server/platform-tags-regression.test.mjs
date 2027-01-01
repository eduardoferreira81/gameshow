import test from 'node:test';
import assert from 'node:assert/strict';
import tags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {readFileSync} from 'node:fs';
const records=['playstation-4','playstation-5','xbox-series-x','xbox-series-s','nintendo-switch','nintendo-switch-2','xbox-one'].map(slug=>({slug,state:'published',payload:{title:slug.replace(/-/g,' ')}}));
test('grouped and abbreviated legacy names and explicit IDs resolve together',()=>{
 assert.deepEqual(tags.resolve({platforms:['Xbox Series X|S','PS5','PS4','Switch','Nintendo Switch 2','Xbox One']},records).platformTags.map(x=>x.slug),records.map(x=>x.slug));
 assert.deepEqual(tags.resolve({platformSlugs:['playstation-5'],platforms:['Xbox Series X|S']},records).platformTags.map(x=>x.slug),['playstation-5','xbox-series-x','xbox-series-s']);
 assert.deepEqual(tags.expandPlatforms(['Xbox Series X|S','PC']),['Xbox Series X','Xbox Series S','PC']);
});
test('editor preserves archived and unresolved records while allowing deselection',async()=>{
 const source=readFileSync(new URL('../wp-content/themes/gameshow/design-system/newsroom.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf(' async function articleTags('),source.indexOf(' async function consoleForm('));
 const consoles=[...records.filter(r=>r.slug!=='xbox-series-s'),{slug:'legacy-console',state:'archived',payload:{title:'Legacy'}}];
 const GSPlatformTags=tags,role='admin';
 const fetchRecords=async kind=>kind==='console'?consoles:[{slug:'editorial-tag-review',state:'published',payload:{title:'Review'}}];
 const node=(tag,text,attrs={})=>({tag,text,attrs,children:[],append(...items){this.children.push(...items)}});
 const tagPreview=label=>node('span',label),button=label=>node('button',label);
 const readChildren=(el,tag)=>[...(el.tag===tag?[el]:[]),...el.children.flatMap(e=>readChildren(e,tag))];
 const form=node('form',null);
 const reader=await eval('('+fn+')')(form,{platformSlugs:['playstation-5','legacy-console'],platforms:['Xbox Series X|S','Switch','PC'],tagSlugs:['review']});
 const controls=Object.fromEntries(readChildren(form,'label').map(label=>[label.children[1].text,label.children[0]]));
 assert.equal(controls['xbox series x'].checked,true);
 assert.equal(controls['playstation 5'].checked,true);
 assert.equal(controls['nintendo switch'].checked,true);
 controls['xbox series x'].checked=false;
 const after=reader();
 assert(!after.platformSlugs.includes('xbox-series-x'));
 assert(after.platformSlugs.includes('legacy-console'));
 assert(after.platforms.includes('Xbox Series S'));
 assert(after.platforms.includes('PC'));
 assert(!after.platforms.includes('Xbox Series X|S'));
 assert(after.tagSlugs.includes('review'));
});
test('company settings override console defaults and keep Sega and Sony distinct',()=>{
 const settings=[
  {slug:'company-tag-sega',state:'published',payload:{title:'Sega',tagStyle:{base:'#0066aa',accent:'#99ddff'}}},
  {slug:'company-tag-sony',state:'published',payload:{title:'Sony',tagStyle:{base:'#2255aa',accent:'#aaccff'}}}
 ];
 const sega={slug:'sega-saturn',payload:{title:'Sega Saturn',makerId:'sega',tagStyle:{base:'#111111',accent:'#eeeeee'}}};
 const sony={slug:'playstation-5',payload:{title:'PlayStation 5',makerId:'sony'}};
 assert.notDeepEqual(tags.colors(sega.slug,sega.payload,settings),tags.colors(sony.slug,sony.payload,settings));
 assert.deepEqual(tags.colors(sega.slug,sega.payload,settings),{base:'#0066aa',accent:'#99ddff'});
});

test('unknown labels and explicit console links survive public resolution',()=>{
 const settings=['pc','xbox-series-s'].map(id=>({slug:'editorial-tag-'+id,state:'published',payload:{title:id==='pc'?'PC':'Xbox Series S',tagStyle:{base:'#4c477b',accent:'#c6b8ff'}}}));
 const tagsOut=tags.resolve({console:'playstation-5',platforms:['PC','Xbox Series X|S']},records.filter(r=>r.slug!=='xbox-series-s'),settings).platformTags;
 assert.deepEqual(tagsOut.map(r=>r.title),['playstation 5','xbox series x','PC','Xbox Series S']);
 assert.equal(tags.resolve({platforms:['Switch 2']},records).platformTags[0].slug,'nintendo-switch-2');
});
