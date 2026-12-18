import React from 'react';
const h=React.createElement;
const flags={'Japão':'🇯🇵','Estados Unidos':'🇺🇸','Reino Unido':'🇬🇧','Brasil':'🇧🇷','Canadá':'🇨🇦','Austrália':'🇦🇺','Coreia do Sul':'🇰🇷','China':'🇨🇳','França':'🇫🇷','Alemanha':'🇩🇪','Itália':'🇮🇹','Espanha':'🇪🇸','México':'🇲🇽'};
const dateText=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):s;
export function consoleFacts(item) {
 const rows=Array.isArray(item.specs)?item.specs.filter(r=>Array.isArray(r)&&r.length===2):[];
 const releases=Array.isArray(item.releaseDates)?item.releaseDates:[];
 return h('aside',{className:'console-facts-card','aria-labelledby':'console-facts-title'},
  h('h2',{id:'console-facts-title'},'Ficha técnica'),
  rows.length?h('dl',{className:'console-facts-specs'},...rows.map(([k,v],i)=>h('div',{key:i},h('dt',null,k),h('dd',null,v)))):h('p',null,'Especificações em apuração.'),
  h('h3',null,'Lançamentos por mercado'),
  releases.length?h('ul',{className:'console-market-list'},...releases.map((r,i)=>h('li',{key:i},
   h('span',{className:'console-market-flag','aria-hidden':true},flags[r.region]??'🌐'),
   h('div',null,h('strong',null,r.region),h('span',null,dateText(r.date)),
    r.launchPrice&&h('span',null,'Preço de lançamento · '+r.launchPrice),
    /^https:\/\//.test(r.sourceUrl??'')&&h('a',{href:r.sourceUrl,rel:'noopener noreferrer'},'Fonte'))))):
   h('p',null,item.year?'Estreia: '+item.year+' · mercados em apuração.':'Datas em apuração.'),
  h('h3',null,'Vendas e remessas'),h('p',null,item.sales||'Dados em apuração.'));
}
export function consoleVariants(item) {
 const variants=Array.isArray(item.variants)&&item.variants.length?item.variants:
  (item.revisions??[]).filter(r=>Array.isArray(r)&&r.length===2).map(([name,description])=>({name,description}));
 if(!variants.length)return null;
 return h('section',{className:'gs-panel console-variants','aria-labelledby':'console-variants-title'},
  h('h2',{id:'console-variants-title'},'Modelos e cores'),
  h('div',{className:'console-variant-grid'},...variants.map((v,i)=>h('article',{className:'console-variant-card',key:i},
   v.assetPath&&h('img',{src:v.assetPath,alt:v.name,loading:'lazy'}),
   h('h3',null,v.name),h('p',null,v.description),
   v.assetPath&&h('small',null,v.imageCredit,' · ',v.license),
   /^https:\/\//.test(v.sourceUrl??'')&&h('a',{href:v.sourceUrl,rel:'noopener noreferrer'},'Fonte')))));
}
