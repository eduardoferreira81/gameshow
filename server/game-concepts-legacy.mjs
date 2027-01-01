import {htmlToDOM} from 'html-react-parser';
import render from 'dom-serializer';
import {panelData,cardFrom} from './investor-editions.mjs';
import {previousConceptIds as conceptIds,gameConcepts} from './game-concept-definitions.mjs';

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const routes=[['/noticias/','Notícias'],['/reviews/','Reviews'],['/analises/','Análises'],['/guias/','Guias'],['/lancamentos/','Lançamentos'],['/plataformas/','Consoles'],['/retro-lab/','Retro Lab']];
const link=(url,label,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'">'+esc(label)+'</a>';
const brand=()=>'<a class="gc-brand" href="/" aria-label="Gameshow · Início"><span class="gc-brand-icon" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M31 11H15l-6 6v12h16l6-6v-6H20" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><path d="M8 8h8M25 32h8" stroke="currentColor" stroke-width="3"/></svg></span><span>GAME<b>SHOW</b></span></a>';
const nav=path=>'<nav class="gc-nav" aria-label="Navegação principal">'+routes.map(([url,label])=>'<a href="'+url+'"'+(path===url?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
const search=()=>link('/busca/','Buscar','gc-search');
function header(id,path){
 const b=brand(),n=nav(path),s='<!--gs-language-->'+search();
 const menu='<details class="gc-menu"><summary>Menu</summary>'+n+search()+'</details>';
 const layouts={
  spotlight:'<div class="gc-head-main">'+b+n+s+menu+'</div>',
  playdeck:'<div class="gc-head-main">'+b+'<span class="gc-head-caption">Games &amp; culture</span>'+s+menu+'</div><div class="gc-navline">'+n+'</div>',
  checkpoint:'<div class="gc-head-main">'+b+s+menu+'</div><div class="gc-navline">'+n+'</div>',
  'console-hub':'<div class="gc-head-main">'+b+s+menu+'</div>',
  'arcade-grid':'<div class="gc-head-main">'+b+s+menu+'</div><div class="gc-navline">'+n+'</div>'
 };
 return '<header id="topo" class="gc-header">'+layouts[id]+'</header>';
}
function art(c){
 if(c?.src&&/^\/(?!\/)/.test(c.src))return '<img src="'+esc(c.src)+'" alt="" loading="lazy" decoding="async">';
 return '<span class="gc-art-placeholder" aria-hidden="true"><i></i><i></i><i></i></span>';
}
function card(c,cls='',index=null){
 if(!c?.href||!c.title)return '';
 return '<article class="gc-card '+cls+'"><a href="'+esc(c.href)+'"><div class="gc-art">'+art(c)+'</div><div class="gc-copy">'+
 (index!==null?'<span class="gc-number">'+String(index+1).padStart(2,'0')+'</span>':'')+
 (c.tag?'<span class="gc-tag">'+esc(c.tag)+'</span>':'')+
 (cls==='gc-feature'?'<h1>'+esc(c.title)+'</h1>':'<h3>'+esc(c.title)+'</h3>')+
 (c.desc?'<p>'+esc(c.desc)+'</p>':'')+'</div></a></article>';
}
const cards=(list,cls='')=>list.map((c,i)=>card(c,cls)).join('');
function section(title,items,cls='',href=''){
 if(!items.length)return '';
 return '<section class="gc-section '+cls+'"><div class="gc-section-head"><h2>'+esc(title)+'</h2>'+
 (href?link(href,'Ver seção','gc-more'):'')+'</div><div class="gc-section-items">'+cards(items)+'</div></section>';
}
function unique(items){const seen=new Set();return items.filter(c=>c?.href&&c.title&&!seen.has(c.href)&&seen.add(c.href));}
function home(main,id){
 const {hero,rail,panels}=panelData(main);
 const consoles=[];
 function scan(n){
  if((n.attribs?.class??'').split(/\s+/).includes('ds-console-showcase-card')){
   const c=cardFrom(n,'Console');if(c)consoles.push(c);
  }
  for(const child of n.children??[])scan(child);
 }
 scan(main);
 const candidates=[hero,...rail,...panels.flatMap(p=>p.items)];
 const enrich=c=>{const hit=candidates.find(x=>x?.href===c.href&&x.src);return hit?{...c,src:hit.src}:c;};
 const all=unique(candidates).map(enrich);
 if(!all.length)return '<main id="conteudo" class="gc-main"><h1>Gameshow</h1><p>Nenhuma matéria publicada.</p></main>';
 const lead=all[0],rest=all.slice(1);
 const pick=(...terms)=>panels.find(p=>terms.some(t=>p.title.toLowerCase().includes(t)));
 const news=pick('notícias','noticias'),reviews=pick('reviews','análises','analises'),guides=pick('guias'),consolePanel=pick('plataformas','consoles'),calendar=pick('calendário','lançamentos'),retro=pick('retro');
 const newsItems=unique([...(news?.items??[]),...rest]).filter(c=>c.href!==lead.href).map(enrich);
 const featureItems=unique([...rail,...rest]).filter(c=>c.href!==lead.href);
 const sectionOf=(p,cls)=>p?section(p.title,p.items,cls,p.href):'';
 const feature=card(lead,'gc-feature');
 let content='';
 if(id==='spotlight'){
  content='<div class="gc-spotlight-lead">'+feature+'<aside class="gc-spotlight-wire"><h2>Últimas notícias</h2>'+cards(newsItems.slice(0,4),'gc-wire-card')+'</aside></div>'+
   sectionOf(reviews,'gc-review-row')+sectionOf(guides,'gc-guide-row')+sectionOf(calendar,'gc-compact-row')+sectionOf(retro,'gc-compact-row');
 }else if(id==='playdeck'){
  const slides=unique([lead,...featureItems]).slice(0,5);
  content='<section class="gc-stage" data-gc-carousel aria-label="Destaques">'+slides.map((c,i)=>
   '<div class="gc-slide" data-gc-slide'+(i?' hidden':'')+'><div class="gc-stage-art">'+art(c)+'</div><div class="gc-stage-copy"><span class="gc-tag">'+esc(c.tag||'Destaque')+'</span><h1>'+link(c.href,c.title)+'</h1>'+
   (c.desc?'<p>'+esc(c.desc)+'</p>':'')+link(c.href,'Ler matéria','gc-cta')+'</div></div>').join('')+
   '<div class="gc-stage-controls"><button type="button" data-gc-prev aria-label="Destaque anterior">←</button><span data-gc-count aria-live="polite">1 / '+slides.length+'</span><button type="button" data-gc-next aria-label="Próximo destaque">→</button></div></section>'+
   section('Na sequência',featureItems.slice(0,6),'gc-shelf')+sectionOf(news,'gc-shelf')+sectionOf(reviews,'gc-shelf')+sectionOf(guides,'gc-shelf')+sectionOf(retro,'gc-shelf');
 }else if(id==='checkpoint'){
  content='<div class="gc-check-lead">'+feature+'</div><div class="gc-check-columns">'+
   '<section class="gc-section gc-check-feed"><div class="gc-section-head"><h2>Últimas notícias</h2>'+link('/noticias/','Ver todas','gc-more')+'</div>'+cards(newsItems.slice(0,7),'gc-feed-card')+'</section>'+
   '<aside>'+sectionOf(reviews,'gc-check-side')+sectionOf(calendar,'gc-check-side')+sectionOf(guides,'gc-check-side')+'</aside></div>'+sectionOf(retro,'gc-compact-row');
 }else if(id==='console-hub'){
  const platformLinks='<div class="gc-platform-links">'+link('/plataformas/','Explorar consoles','gc-platform-link')+
   cards(unique([...consoles,...(consolePanel?.items??[])]).slice(0,5),'gc-platform-card')+'</div>';
  content='<div class="gc-hub-layout"><aside class="gc-hub-rail"><h2>Explorar</h2>'+nav('/')+search()+'</aside><div class="gc-hub-main">'+
   '<section class="gc-hub-platforms"><div class="gc-section-head"><h2>Consoles e plataformas</h2>'+link('/plataformas/','Ver catálogo','gc-more')+'</div>'+platformLinks+'</section>'+
   '<div class="gc-hub-lead">'+feature+'</div>'+section('Destaques',featureItems.slice(0,4),'gc-hub-grid')+sectionOf(news,'gc-hub-grid')+sectionOf(reviews,'gc-hub-grid')+sectionOf(retro,'gc-hub-grid')+'</div></div>';
 }else{
  content='<div class="gc-grid-lead">'+feature+'<div class="gc-grid-tiles">'+cards(featureItems.slice(0,4),'gc-grid-tile')+'</div></div>'+
   '<div class="gc-grid-bands">'+sectionOf(news,'gc-grid-band')+sectionOf(reviews,'gc-grid-band')+'</div>'+sectionOf(guides,'gc-tile-row')+sectionOf(retro,'gc-tile-row')+sectionOf(calendar,'gc-tile-row');
 }
 // Keep every available editorial section reachable, including sections absent from the chosen composition.
 const covered=new Set([news,reviews,guides,consolePanel,calendar,retro].filter(Boolean));
 content+=panels.filter(p=>!covered.has(p)).map(p=>sectionOf(p,'gc-tile-row')).join('');
 return '<main id="conteudo" class="gc-main gc-main--'+id+'">'+content+'</main>';
}
export function gameConceptEdition(document,id,path){
 if(!conceptIds.includes(id))return document;
 document=document.replace(/<main\b[\s\S]*?<\/main>/,original=>{
  if(path!=='/')return '<main id="conteudo" class="gc-inner gc-inner--'+id+'">'+original.replace(/^<main\b[^>]*>/,'').replace(/<\/main>$/,'')+'</main>';
  const main=htmlToDOM(original,{lowerCaseAttributeNames:false}).find(n=>n.name==='main');
  return main?home(main,id):original;
 });
 return document.replace(/<header\b[^>]*\bid="topo"[^>]*>[\s\S]*?<\/header>/,()=>header(id,path))
  .replace(/<footer\b[^>]*class="gs-site-footer"[^>]*>[\s\S]*?<\/footer>/,()=>'<footer class="gc-footer">'+brand()+nav(path)+'<p>© Gameshow · Portal editorial de games</p></footer>')
  .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+(attrs.includes('class=')?attrs.replace(/\bclass="([^"]*)"/,'class="$1 gc-site gc-'+id+'"'):attrs+' class="gc-site gc-'+id+'"')+'>');
}
export function gameConceptGallery(){
 const cards=gameConcepts.map((c,i)=>'<article class="gc-gallery-card gc-gallery-'+c.id+'"><div class="gc-mini" aria-hidden="true"><div class="gc-mini-head"></div><div class="gc-mini-body"><i></i><i></i><i></i><i></i><i></i></div></div>'+
  '<div class="gc-gallery-copy"><span>Proposta 0'+(i+1)+'</span><h2>'+esc(c.name)+'</h2><p>'+esc(c.description)+'</p><small>Referências · '+esc(c.reference)+'</small>'+
  link('/?tema-preview='+c.id,'Abrir proposta →','gc-cta')+'</div></article>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gameshow · Novas propostas</title><link rel="stylesheet" href="/assets/next-level/game-concepts.css"></head><body class="gc-gallery"><header>'+brand()+'<span>Estúdio visual</span></header><main><p class="gc-gallery-label">Gameshow · Conceitos 2026</p><h1>Cinco novas experiências</h1><p>O mesmo conteúdo editorial em cinco estruturas próprias. Abra cada proposta para navegar.</p><div class="gc-gallery-grid">'+cards+'</div></main></body></html>';
}
