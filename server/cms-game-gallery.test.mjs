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
const document={createElementNS:(namespaceURI,tag)=>Object.assign(new Element(tag),{namespaceURI})};
const viewSwitch={create:()=>Object.assign(new Element('div'),{setValue(){}})};
const all=e=>[e,...e.children.flatMap(all)];
const words=e=>all(e).map(n=>n.textContent).join(' ');

test('picker shows the library without a game and filters when a game is selected',async()=>{
 const source=await readFile(new URL('../wp-content/themes/gameshow/design-system/newsroom.js',import.meta.url),'utf8');
 const section=source.slice(source.indexOf(' const gameNames='),source.indexOf(' async function run('))+'\n'+source.slice(source.indexOf(' function picker('),source.indexOf(' function recordTranslations('));
 const ctx={role:'admin',window:{GSViewSwitch:viewSwitch},document,node,button:(text)=>node('button',text),thumb:()=>{},empty:(p,text)=>p.append(node('p',text)),stateText:s=>s,recordInfo:()=>node('small'),Event};
 runInNewContext(section+'\nthis.api={picker,mediaLibrary,gameNames,gameCatalog,companyNames,platformNames};',ctx);
 ctx.api.gameNames.set('astro-bot','Astro Bot');ctx.api.gameNames.set('street-fighter-6','Street Fighter 6');
 const records=['astro-bot','street-fighter-6'].map(game=>({slug:game+'-cover',gameSlugs:[game],state:'published',revision:1,
  payload:{alt:game+' capa',verified:true,proof:'fonte',license:'licença',credit:'crédito'}}));
 const parent=node('div'),picker=ctx.api.picker(parent,records);
 assert.match(words(parent),/astro-bot capa/);assert.match(words(parent),/street-fighter-6 capa/);
 picker.setGame('street-fighter-6');assert.match(words(parent),/street-fighter-6 capa/);assert.doesNotMatch(words(parent),/astro-bot capa/);
 picker.setGame('astro-bot');assert.match(words(parent),/astro-bot capa/);assert.doesNotMatch(words(parent),/street-fighter-6 capa/);
 picker.setGame('missing');assert.match(words(parent),/Nenhuma imagem autorizada/);
 const library=node('div');ctx.api.mediaLibrary(library,records);
 const filter=all(library).find(e=>e.attrs['aria-label']==='Filtrar por jogo');filter.value='street-fighter-6';filter.onchange();
 assert.match(words(library),/Street Fighter 6/);assert.doesNotMatch(words(library),/astro-bot capa/);
});


test('media filters include registered companies and use explicit image and game links',async()=>{
 const source=await readFile(new URL('../wp-content/themes/gameshow/design-system/newsroom.js',import.meta.url),'utf8');
 const section=source.slice(source.indexOf(' const gameNames='),source.indexOf(' async function run('));
 const ctx={role:'admin',window:{GSViewSwitch:viewSwitch},document,node,button:(text)=>node('button',text),thumb:()=>{},empty:(p,text)=>p.append(node('p',text)),recordInfo:()=>node('small')};
 runInNewContext(section+'\nthis.api={mediaLibrary,gameCatalog,companyNames,platformNames};',ctx);
 ctx.api.companyNames.set('company-capcom','Capcom');ctx.api.companyNames.set('company-rockstar','Rockstar Games');
 ctx.api.platformNames.set('ps5','PlayStation 5');
 ctx.api.gameCatalog.set('street-fighter-6',{payload:{companySlug:'company-capcom',title:'Street Fighter 6'}});
 const records=[{slug:'street',gameSlugs:['street-fighter-6'],state:'published',payload:{title:'Street cover',platformSlug:'ps5'}},
  {slug:'gta',state:'published',payload:{title:'GTA cover',companySlug:'company-rockstar'}}];
 const root=node('div');ctx.api.mediaLibrary(root,records);
 const filter=all(root).find(e=>e.attrs['aria-label']==='Filtrar por empresa');
 assert.ok(filter.options.some(o=>o.attrs.value==='company-rockstar'));
 filter.value='company-rockstar';filter.onchange();
 assert.match(words(root),/GTA cover/);assert.doesNotMatch(words(root),/Street cover/);
});

test('image association includes draft games and preserves an existing archived association',async()=>{
 const source=await readFile(new URL('../wp-content/themes/gameshow/design-system/newsroom.js',import.meta.url),'utf8');
 const section=source.slice(source.indexOf(' function imageGameOptions('),source.indexOf(' const gameNames='));
 const ctx={};runInNewContext(section+'\nthis.options=imageGameOptions;',ctx);
 const records=[{slug:'ff',state:'draft',payload:{title:'Final Fantasy'}},
  {slug:'astro',state:'published',payload:{title:'Astro Bot'}},{slug:'old',state:'archived',payload:{title:'Antigo'}}];
 const options=JSON.stringify(ctx.options(records,'old'));
 assert.match(options,/Final Fantasy · Rascunho/);assert.match(options,/Astro Bot/);assert.match(options,/Antigo · Arquivado/);
 assert.doesNotMatch(JSON.stringify(ctx.options(records)),/Antigo/);
});
