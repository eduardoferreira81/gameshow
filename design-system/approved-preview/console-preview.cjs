const fs=require('fs'),path=require('path');
const {knownReleases,knownVariants,marks,neighbors,compareRelease}=require('./console-timeline.cjs');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const flags={'Japão':'🇯🇵','Estados Unidos':'🇺🇸','Reino Unido':'🇬🇧','Brasil':'🇧🇷','Canadá':'🇨🇦','Austrália':'🇦🇺','Coreia do Sul':'🇰🇷','China':'🇨🇳'};
const section=(body,id)=>body.match(new RegExp('<section class="gs-panel" aria-labelledby="'+id+'">[\\s\\S]*?<\\/section>'))?.[0]??'';
const dateText=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)?s.split('-').reverse().join('/'):s;
function factsCard(item,detail){
 const specs=section(detail,'console-specs').match(/<dl[\s\S]*?<\/dl>/)?.[0]?.replace('gs-console-specs','console-facts-specs')??'<p>Especificações em apuração.</p>';
 const sales=section(detail,'console-sales').match(/<p>[\s\S]*?<\/p>/)?.[0]??'<p>Dados em apuração.</p>';
 const dates=item.releaseDates??[];
 return '<aside class="console-facts-card" aria-labelledby="console-facts-title"><h2 id="console-facts-title">Ficha técnica</h2>'+specs+
  '<h3>Lançamentos por mercado</h3>'+(dates.length?'<ul class="console-market-list">'+dates.map(r=>
   '<li><span class="console-market-flag" aria-hidden="true">'+(flags[r.region]??'🌐')+'</span><div><strong>'+esc(r.region)+'</strong><span>'+esc(dateText(r.date))+'</span>'+
   (r.launchPrice?'<span>Preço de lançamento · '+esc(r.launchPrice)+'</span>':'')+'<a href="'+esc(r.sourceUrl)+'" rel="noopener noreferrer">Fonte</a></div></li>').join('')+'</ul>':
   '<p>Estreia: '+item.year+' · mercados em apuração.</p>')+'<h3>Vendas e remessas</h3>'+sales+'</aside>';
}
function profileLayout(body,item,detail){
 const re=/<div class="gs-console-hub-hero">([\s\S]*?)(<section class="ds-gallery console-product-gallery[\s\S]*?<\/section>)<\/div>/;
 return body.replace(re,(_,intro,gallery)=>{
  const img=gallery.match(/<img[^>]*>/)?.[0]??'',caption=gallery.match(/<figcaption>[\s\S]*?<\/figcaption>/)?.[0]??'';
  const photo=img?'<figure class="gs-console-figure"><div class="gs-console-photo">'+img+'</div>'+caption+'</figure>':'';
  return '<div class="console-profile-layout"><div class="console-profile-main">'+intro.replace(/<div>\s*/,'').replace(/<\/div>\s*$/,'')+photo+'</div>'+factsCard(item,detail)+'</div>';
 });
}
function applyConsolePreview(data){
 const html=data.pages['/plataformas/'].body;
 const start=html.indexOf('data-console-group="generation"'),end=html.indexOf('data-console-group="brand"',start);
 if(start<0||end<0)throw Error('Console groups missing');
 const segment=html.slice(start,end),items=[];let type,generation;
 const tokens=/<section data-console-type="([^"]+)"|<header class="console-group-head"><h2>([^<]+)<\/h2>|<a class="ds-console-showcase-card[^"]*" href="\/plataformas\/([^/]+)\/ficha\/[^"]*">([\s\S]*?)<\/a>/g;
 for(const m of segment.matchAll(tokens)){
  if(m[1]){type=m[1];continue;}
  if(m[2]){generation=Number(m[2].match(/^(\d+)/)?.[1]);continue;}
  if(!m[3])continue;
  const name=m[4].match(/<b>([^<]+)<\/b>/)?.[1],meta=m[4].match(/<small>(\d{4}) · ([^<]+)<\/small>/);
  if(!name||!meta||!type||!generation)throw Error('Incomplete '+m[3]);
  const kind=['nintendo-switch','nintendo-switch-2'].includes(m[3])?'mesa':type;
  items.push({id:m[3],name,maker:meta[2],year:Number(meta[1]),generation,kind,releaseDates:knownReleases[m[3]]});
 }
 if(!items.length)throw Error('No platforms');
 const byId=new Map(items.map(c=>[c.id,c]));
 const groupStart=html.indexOf('<div data-console-group="generation">');
 const allCards=[...html.slice(groupStart).matchAll(/<a class="ds-console-showcase-card[^"]*" href="\/plataformas\/([^/]+)\/ficha\/[^"]*">[\s\S]*?<\/a>/g)];
 const last=allCards.at(-1),tail='</div></section></section></div>';
 if(!last||!html.slice(groupStart+last.index+last[0].length).startsWith(tail))throw Error('Catalog groups incomplete');
 const cardMap=new Map(allCards.map(m=>[m[1],m[0]]));
 const groups=view=>'<div data-console-group="'+view+'">'+['mesa','portatil'].map(kind=>{
  const matching=items.filter(i=>i.kind===kind);
  const keys=[...new Set(matching.map(i=>view==='generation'?i.generation:i.maker))].sort((a,b)=>view==='generation'?b-a:String(a).localeCompare(String(b),'pt-BR'));
  return '<section data-console-type="'+kind+'">'+keys.map(key=>{
   const list=matching.filter(i=>(view==='generation'?i.generation:i.maker)===key).sort((a,b)=>compareRelease(b,a));
   return '<section class="console-group"><header class="console-group-head"><h2>'+esc(view==='generation'?key+'ª geração':key)+'</h2><span>'+list.length+'</span></header><div class="ds-console-showcase">'+
    list.map(i=>cardMap.get(i.id).replace(/view=(generation|brand)&amp;type=(mesa|portatil)/,'view='+view+'&amp;type='+kind)).join('')+'</div></section>';
  }).join('')+'</section>';
 }).join('')+'</div>';
 const groupEnd=groupStart+last.index+last[0].length+tail.length;
 data.pages['/plataformas/'].body=html.slice(0,groupStart)+groups('generation')+groups('brand')+html.slice(groupEnd);
 let assetIndex=Math.max(...Object.keys(data.assets).map(Number))+1;
 const markIds={};
 for(const [id,mark] of Object.entries(marks)){
  const bytes=fs.readFileSync(path.join(__dirname,'marks',mark.file));
  const mime=mark.file.endsWith('.svg')?'image/svg+xml':'image/png';
  markIds[id]=assetIndex;data.assets[assetIndex++]='data:'+mime+';base64,'+bytes.toString('base64');
 }
 for(const item of items){
  const detail=data.pages['/plataformas/'+item.id+'/ficha/']?.body??'';
  for(const suffix of ['','ficha/']){
   const route='/plataformas/'+item.id+'/'+suffix,p=data.pages[route];if(!p)continue;
   const group=view=>{
    const n=neighbors(items,item,view);
    const link=(entry,dir)=>entry?'<a class="console-step" href="/plataformas/'+entry.id+'/ficha/?view='+view+'&amp;type='+n.type+'" aria-label="'+(dir==='previous'?'Anterior':'Próximo')+': '+esc(entry.name)+' · '+entry.generation+'ª geração">'+(dir==='previous'?'← ':'')+'<span>'+esc(entry.name)+'</span>'+(dir==='next'?' →':'')+'</a>':'';
    return '<div class="console-step-pair" data-console-group="'+view+'"><span class="console-nav-context">'+item.generation+'ª geração · '+(n.type==='mesa'?'Mesa':'Portáteis')+'</span>'+link(n.previous,'previous')+link(n.next,'next')+'</div>';
   };
   const nav='<div class="console-inline-nav" data-initial-view="__GS_VIEW__">'+group('generation')+group('brand')+'</div>';
   p.body=p.body.replace(/<div class="console-inline-nav"[\s\S]*?<\/div><\/div><\/div>(?=<div class="home-shell gs-internal")/,nav+'</div></div>');
   p.body=p.body.replace('<a href="/plataformas/?view=__GS_VIEW__">Todos os consoles</a>',
     '<a href="/plataformas/?view=__GS_VIEW__&amp;type='+(item.kind==='mesa'?'mesa':'portatil')+'">Todas as plataformas</a>');
   p.body=p.body.replace(/(<div class="gs-console-hub-hero">[\s\S]*?<h1[^>]*>[\s\S]*?<\/h1>)/,
     '$1<ul class="gs-tags console-generation-tag" aria-label="Identificação da plataforma"><li>'+item.generation+'ª geração</li><li>'+(item.kind==='mesa'?'Mesa':'Portáteis')+'</li></ul>');
   if(marks[item.id]){
    const mark=marks[item.id],block='<div class="console-mark-block"><span class="console-mark"><img src="__GS_ASSET_'+markIds[item.id]+'__" alt="'+esc(mark.label)+'"></span><a class="console-mark-credit" href="'+esc(mark.source)+'" rel="noopener noreferrer">Marca · fonte e direitos</a></div>';
    p.body=p.body.replace(/<div class="console-mark-block">[\s\S]*?<\/div>/,block);
   }
   p.body=profileLayout(p.body,item,detail);
   for(const id of ['console-specs','console-sales']){const old=section(p.body,id);if(old)p.body=p.body.replace(old,'');}
   const revisions=section(p.body,'console-revisions');
   if(knownVariants[item.id]){
    const cards=knownVariants[item.id].map(v=>'<article class="console-variant-card"><h3>'+esc(v.name)+'</h3><p>'+esc(v.description)+'</p><a href="'+esc(v.sourceUrl)+'" rel="noopener noreferrer">Fonte</a></article>').join('');
    const variants='<section class="gs-panel console-variants" aria-labelledby="console-variants-title"><h2 id="console-variants-title">Modelos e cores</h2><div class="console-variant-grid">'+cards+'</div></section>';
    if(revisions)p.body=p.body.replace(revisions,variants);
    else p.body=p.body.replace('</aside></div>','</aside></div>'+variants);
   }else if(revisions){
    const cards=[...revisions.matchAll(/<div><dt>([\s\S]*?)<\/dt><dd>([\s\S]*?)<\/dd><\/div>/g)];
    const replacement=cards.length?'<section class="gs-panel console-variants" aria-labelledby="console-revisions"><h2 id="console-revisions">Modelos e cores</h2><div class="console-variant-grid">'+
      cards.map(c=>'<article class="console-variant-card"><h3>'+c[1]+'</h3><p>'+c[2]+'</p></article>').join('')+'</div></section>':
      revisions.replace('class="gs-panel"','class="gs-panel console-variants"').replace('Modelos e revisões','Modelos e cores');
    p.body=p.body.replace(revisions,replacement);
   }
  }
 }
 return items.length;
}
module.exports={applyConsolePreview};
