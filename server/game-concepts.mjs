import {htmlToDOM} from 'html-react-parser';
import render from 'dom-serializer';
import {panelData,cardFrom} from './investor-editions.mjs';
import {gameConcepts,conceptIds} from './game-concept-definitions.mjs';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const routes=[['/noticias/','Notícias'],['/reviews/','Reviews'],['/analises/','Análises'],['/guias/','Guias'],['/lancamentos/','Lançamentos'],['/consoles/','Consoles'],['/retro-lab/','Retro Lab']];
const a=(url,label,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'">'+esc(label)+'</a>';
const mark='<svg viewBox="0 0 48 40" aria-hidden="true" fill="none"><path d="M15 7c-5 0-8 4-10 11L3 29c-1 4 3 7 6 4l8-6h15l8 6c3 3 7 0 6-4l-3-11c-2-7-5-11-10-11l-5 2h-8z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M12 14v10m-5-5h10m4 2h3m3 0h3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="14" r="2.5" fill="currentColor"/><circle cx="39" cy="19" r="2.5" fill="currentColor"/></svg>';
const brand=()=>'<a href="/" class="gx-brand" aria-label="Gameshow · Início"><span>'+mark+'</span><b>GAME<i>SHOW</i></b></a>';
const nav=path=>'<nav class="gx-nav" aria-label="Editorias">'+routes.map(([url,label])=>'<a href="'+url+'"'+(path===url?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
const search=()=>a('/busca/','Buscar','gx-search');
const menu=path=>'<details class="gx-menu"><summary>Menu</summary>'+nav(path)+search()+'</details>';
const language='<!--gs-language-->';
function header(id,path){
 const b=brand(),n=nav(path),m=menu(path),s=search();
 const heads={
  aaa:'<div class="gx-bar">'+b+n+language+s+m+'</div>',
  network:'<div class="gx-network-top"><span>PORTAL DE VIDEOGAMES</span>'+language+s+m+'</div><div class="gx-mast">'+b+'<span>Jogos, cultura e memória</span></div><div class="gx-network-nav">'+n+'</div>',
  interactive:'<div class="gx-bar">'+b+'<span class="gx-mode">INTERACTIVE / EXPLORE</span>'+language+s+m+'</div>',
  arena:'<div class="gx-bar">'+b+'<span class="gx-mode">ARENA / TRANSMISSÃO</span>'+language+s+m+'</div><div class="gx-arena-nav">'+n+'</div>',
  universe:'<div class="gx-bar">'+b+'<span class="gx-mode">UNIVERSE</span>'+language+s+m+'</div>'
 };
 return '<header id="topo" class="gx-header">'+heads[id]+'</header>';
}
function art(c,hero=false){
 if(c?.src&&/^\/(?!\/)/.test(c.src))return '<img src="'+esc(c.src)+'" alt="" decoding="async">';
 if(hero)return '<img class="gx-world-art" src="/assets/next-level/game-world.svg" alt="" decoding="async">';
 if(c?.svg)return '<div class="gx-svg-art">'+c.svg+'</div>';
 return '<div class="gx-artwork" aria-hidden="true"><span class="gx-sun"></span><span class="gx-mountain"></span><span class="gx-grid"></span><span class="gx-orbit"></span></div>';
}
function card(c,kind='tile',i=0){
 if(!c?.href||!c.title)return '';
 return '<article class="gx-card gx-'+kind+'"><a href="'+esc(c.href)+'"><div class="gx-art">'+art(c)+'</div><div class="gx-copy">'+
 '<span class="gx-kicker">'+esc(c.tag||'Gameshow')+'</span><h3>'+esc(c.title)+'</h3>'+
 (kind==='lead'||kind==='story'?c.desc?'<p>'+esc(c.desc)+'</p>':'':'')+'</div></a></article>';
}
const list=(items,kind)=>items.map((c,i)=>card(c,kind,i)).join('');
function section(title,items,cls,url=''){
 if(!items.length)return '';
 return '<section class="gx-section '+cls+'"><div class="gx-section-title"><h2>'+esc(title)+'</h2>'+(url?a(url,'Ver seção ↗','gx-more'):'')+'</div><div class="gx-items">'+list(items,'tile')+'</div></section>';
}
function unique(items){const seen=new Set();return items.filter(c=>c?.href&&c.title&&!seen.has(c.href)&&seen.add(c.href));}
function textList(items){return '<ol class="gx-ranked">'+items.map((c,i)=>'<li><span>'+String(i+1).padStart(2,'0')+'</span>'+a(c.href,c.title)+'</li>').join('')+'</ol>';}
function feature(c){return '<article class="gx-lead"><a href="'+esc(c.href)+'"><div class="gx-lead-art">'+art(c,true)+'</div><div class="gx-lead-copy"><span class="gx-kicker">'+esc(c.tag||'Destaque')+'</span><h1>'+esc(c.title)+'</h1>'+(c.desc?'<p>'+esc(c.desc)+'</p>':'')+'<span class="gx-read">Ler matéria <b>↗</b></span></div></a></article>';}
function extract(main){
 const {hero,rail,panels}=panelData(main);
 function find(n,p){if(p(n))return n;for(const x of n.children??[]){const y=find(x,p);if(y)return y;}return null;}
 const anchors=[];
 function walk(n){if(n.name==='a'&&n.attribs?.href?.startsWith('/')){
  const c=cardFrom(n);if(c){const svg=find(n,x=>x.name==='svg'&&x.attribs?.class?.includes('news-illustration'));if(svg)c.svg=render(svg);anchors.push(c);}
 }for(const x of n.children??[])walk(x);}
 walk(main);
 const all=unique([hero,...rail,...panels.flatMap(p=>p.items)]);
 for(const c of all){const match=anchors.find(x=>x.href===c.href&&(x.src||x.svg));if(match){c.src ||= match.src;c.svg=match.svg;}}
 const pick=(...terms)=>panels.find(p=>terms.some(t=>p.title.toLowerCase().includes(t)));
 return {all,panels,news:pick('notícias','noticias'),reviews:pick('reviews','análises'),retro:pick('retro'),platform:pick('plataformas','consoles'),calendar:pick('calendário','lançamentos')};
}
function home(main,id){
 const {all,panels,news,reviews,retro,platform,calendar}=extract(main);
 if(!all.length)return '<main id="conteudo" class="gx-main"><h1>Gameshow</h1><p>Nenhuma matéria publicada.</p></main>';
 const [lead,...rest]=all;
 const newsItems=unique([...(news?.items??[]),...rest]).filter(c=>c.href!==lead.href);
 const reviewItems=reviews?.items??[],secondary=unique([...newsItems,...rest]);
 const sectionOf=(p,cls)=>p?section(p.title,p.items,cls,p.href):'';
 let content='';
 if(id==='aaa'){
  const slides=all.slice(0,5);
  content='<div class="gx-cinema" data-gx-carousel><div class="gx-scenes">'+slides.map((c,i)=>'<div class="gx-scene" data-gx-slide'+(i?' hidden':'')+'>'+feature(c)+'</div>').join('')+'</div><div class="gx-controls"><button type="button" data-gx-prev aria-label="Anterior">←</button><span data-gx-count aria-live="polite">01 / '+String(slides.length).padStart(2,'0')+'</span><button type="button" data-gx-next aria-label="Próximo">→</button></div></div>'+
  '<div class="gx-wrap">'+section('Em destaque',secondary.slice(0,4),'gx-shelf')+sectionOf(reviews,'gx-shelf')+sectionOf(news,'gx-shelf')+'</div>';
 }else if(id==='network'){
  content='<div class="gx-wrap gx-network-layout"><div class="gx-network-feature">'+feature(lead)+'</div><aside class="gx-wire"><h2>Últimas notícias</h2>'+textList(secondary.slice(0,6))+'</aside>'+
  '<div class="gx-network-stream">'+sectionOf(reviews,'gx-review-desk')+sectionOf(news,'gx-news-desk')+'</div><aside class="gx-network-side"><h2>Explorar</h2>'+nav('/')+sectionOf(calendar,'gx-calendar')+'</aside></div>';
 }else if(id==='interactive'){
  content='<div class="gx-wrap gx-interactive-layout"><aside class="gx-rail"><span class="gx-kicker">Biblioteca</span><h2>Explorar</h2>'+nav('/')+search()+'</aside><div class="gx-console">'+
  '<div class="gx-console-label"><span>SELEÇÃO EDITORIAL</span></div><div class="gx-interactive-feature" data-gx-carousel>'+all.slice(0,5).map((c,i)=>'<div class="gx-scene" data-gx-slide'+(i?' hidden':'')+'>'+feature(c)+'</div>').join('')+'<div class="gx-controls"><button type="button" data-gx-prev aria-label="Anterior">←</button><span data-gx-count aria-live="polite">01 / '+String(Math.min(5,all.length)).padStart(2,'0')+'</span><button type="button" data-gx-next aria-label="Próximo">→</button></div></div>'+
  section('Selecionar conteúdo',secondary.slice(0,6),'gx-carousel-shelf')+sectionOf(reviews,'gx-console-shelf')+'</div></div>';
 }else if(id==='arena'){
  content='<div class="gx-wrap gx-arena-layout"><div class="gx-arena-feature"><div class="gx-broadcast-label"><span>COBERTURA</span><b>GAMESHOW ARENA</b></div>'+feature(lead)+'</div>'+
  '<aside class="gx-arena-wire"><h2>Radar editorial</h2>'+textList(secondary.slice(0,5))+'</aside>'+
  section('No circuito',secondary.slice(0,4),'gx-arena-cards')+sectionOf(reviews,'gx-arena-cards')+sectionOf(calendar,'gx-arena-cards')+'</div>';
 }else{
  content='<div class="gx-wrap gx-universe-layout"><div class="gx-universe-map"><div class="gx-universe-orbits" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<div class="gx-universe-center">'+brand()+'<span>EXPLORE O UNIVERSO</span></div><nav class="gx-worlds" aria-label="Mundos editoriais">'+routes.slice(0,6).map(([url,label],i)=>'<a href="'+url+'"><span>0'+(i+1)+'</span>'+esc(label)+'</a>').join('')+'</nav></div>'+
  '<div class="gx-universe-feature">'+feature(lead)+'</div>'+section('Capas em órbita',secondary.slice(0,4),'gx-world-cards')+sectionOf(reviews,'gx-world-cards')+'</div>';
 }
 const used=new Set(id==='aaa'?[news,reviews]:id==='network'?[news,reviews,calendar]:id==='interactive'?[reviews]:id==='arena'?[reviews,calendar]:[reviews]);
 content+='<div class="gx-wrap gx-extra">'+panels.filter(p=>!used.has(p)).map(p=>sectionOf(p,'gx-extra-section')).join('')+'</div>';
 return '<main id="conteudo" class="gx-main">'+content+'</main>';
}
export function gameConceptEdition(document,id,path){
 if(!conceptIds.includes(id))return document;
 document=document.replace(/<main\b[\s\S]*?<\/main>/,original=>{
  if(path!=='/')return '<main id="conteudo" class="gx-inner">'+original.replace(/^<main\b[^>]*>/,'').replace(/<\/main>$/,'')+'</main>';
  const main=htmlToDOM(original,{lowerCaseAttributeNames:false}).find(n=>n.name==='main');return main?home(main,id):original;
 });
 return document.replace(/<header\b[^>]*\bid="topo"[^>]*>[\s\S]*?<\/header>/,()=>header(id,path))
 .replace(/<footer\b[^>]*class="gs-site-footer"[^>]*>[\s\S]*?<\/footer>/,()=>'<footer class="gx-footer">'+brand()+nav(path)+'<p>© Gameshow · Portal editorial de games</p></footer>')
 .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+(attrs.includes('class=')?attrs.replace(/\bclass="([^"]*)"/,'class="$1 gx-site gx-'+id+'"'):attrs+' class="gx-site gx-'+id+'"')+'>');
}
export function gameConceptGallery(){
 const cards=gameConcepts.map((c,i)=>'<article class="gx-gallery-card gx-gallery-'+c.id+'"><div class="gx-gallery-visual"><div class="gx-gallery-shape"></div><b>0'+(i+1)+'</b></div><div class="gx-gallery-copy"><small>PROPOSTA 0'+(i+1)+'</small><h2>'+esc(c.name)+'</h2><p>'+esc(c.description)+'</p>'+a('/?tema-preview='+c.id,'Explorar proposta ↗','gx-gallery-link')+'</div></article>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gameshow · Direção de arte</title><link rel="stylesheet" href="/assets/next-level/game-concepts.css"></head><body class="gx-gallery"><header>'+brand()+'<span>Estúdio visual</span></header><main><small>DIREÇÃO DE ARTE / GAMESHOW</small><h1>Cinco mundos. Uma redação.</h1><p>Explore as propostas com o conteúdo publicado no portal.</p><div class="gx-gallery-grid">'+cards+'</div></main></body></html>';
}
