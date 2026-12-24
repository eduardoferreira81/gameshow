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
 const GSPlatformTags=tags;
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
test('both gradient endpoints and interior retain AA contrast',()=>{
 const rgb=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
 const lum=v=>v.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
 const mix=(a,b,w)=>a.map((x,i)=>x*w+b[i]*(1-w));
 const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
 let n=0;
 for(const base of ['#787878','#000000','#ffffff','#ff0000','#00ff00','#0000ff','#ababab','#777777','#123456','#2454a2']){
  for(const accent of ['#182137','#000000','#ff0000','#ffffff','#a6c5ff']){
   const t=tags.style('',{tagStyle:{base,accent}});
   for(let i=0;i<=100;i++){
    assert.ok(ratio(rgb(t['--gs-tag-ink']),mix(rgb(base),rgb(t['--gs-tag-end']),i/100))>=4.5);
    assert.ok(ratio(rgb(t['--gs-tag-dark-ink']),mix(rgb(t['--gs-tag-dark-start']),rgb('#182137'),i/100))>=4.5);n+=2;
   }
  }
 }
 assert.equal(n,10100);
});

test('Sega and Sony remain distinct including historical defaults',()=>{assert.notDeepEqual(tags.colors('sega-saturn'),tags.colors('playstation-5'));assert.deepEqual(tags.colors('sega-saturn',{tagStyle:tags.colors('playstation-5')}),tags.colors('sega-saturn'));});
