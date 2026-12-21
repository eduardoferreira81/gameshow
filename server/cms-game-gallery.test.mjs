import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

class Element {
 constructor(tag,text='',attrs={}){this.tag=tag;this.textContent=text??'';this.attrs=attrs;this.children=[];this.value='';}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 get options(){return this.children;}
 setAttribute(k,v){this.attrs[k]=v;}
 dispatchEvent(){}
}
const node=(tag,text,attrs)=>new Element(tag,text,attrs);
const all=e=>[e,...e.children.flatMap(all)];
const words=e=>all(e).map(n=>n.textContent).join(' ');

test('game cover picker and library show only linked images',async()=>{
 const source=await readFile(new URL('../wp-content/themes/gameshow/design-system/newsroom.js',import.meta.url),'utf8');
 const section=source.slice(source.indexOf(' const gameNames='),source.indexOf(' async function run('))+'\n'+source.slice(source.indexOf(' function picker('),source.indexOf(' function recordTranslations('));
 const ctx={node,button:(text)=>node('button',text),thumb:()=>{},empty:(p,text)=>p.append(node('p',text)),stateText:s=>s,recordInfo:()=>node('small'),Event};
 runInNewContext(section+'\nthis.api={picker,mediaLibrary,gameNames};',ctx);
 ctx.api.gameNames.set('astro-bot','Astro Bot');ctx.api.gameNames.set('street-fighter-6','Street Fighter 6');
 const records=['astro-bot','street-fighter-6'].map(game=>({slug:game+'-cover',gameSlugs:[game],state:'published',revision:1,
  payload:{alt:game+' capa',verified:true,proof:'fonte',license:'licença',credit:'crédito'}}));
 const parent=node('div'),picker=ctx.api.picker(parent,records);
 assert.doesNotMatch(words(parent),/astro-bot capa|street-fighter-6 capa/);
 picker.setGame('street-fighter-6');assert.match(words(parent),/street-fighter-6 capa/);assert.doesNotMatch(words(parent),/astro-bot capa/);
 picker.setGame('astro-bot');assert.match(words(parent),/astro-bot capa/);assert.doesNotMatch(words(parent),/street-fighter-6 capa/);
 picker.setGame('missing');assert.match(words(parent),/Nenhuma imagem autorizada/);
 const library=node('div');ctx.api.mediaLibrary(library,records);
 const filter=all(library).find(e=>e.attrs['aria-label']==='Filtrar por jogo');filter.value='street-fighter-6';filter.onchange();
 assert.match(words(library),/Street Fighter 6/);assert.doesNotMatch(words(library),/astro-bot capa/);
});
