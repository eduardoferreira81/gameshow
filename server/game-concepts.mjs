import {htmlToDOM} from 'html-react-parser';
import render from 'dom-serializer';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Icon} from '../design-system/editorial-ui.mjs';
import {panelData,cardFrom} from './investor-editions.mjs';
import {gameConcepts,conceptIds} from './game-concept-definitions.mjs';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const routes=[['/noticias/','Notícias'],['/reviews/','Reviews'],['/analises/','Análises'],['/guias/','Guias'],['/lancamentos/','Lançamentos'],['/plataformas/','Plataformas'],['/retro-lab/','Retro Lab'],['/hardware/','Hardware'],['/especiais/','Especiais'],['/redacao/','Redação']];
const a=(url,label,cls='')=>'<a class="'+cls+'" href="'+esc(url)+'">'+esc(label)+'</a>';
const mark='<svg viewBox="0 0 48 40" aria-hidden="true" fill="none"><path d="M15 7c-5 0-8 4-10 11L3 29c-1 4 3 7 6 4l8-6h15l8 6c3 3 7 0 6-4l-3-11c-2-7-5-11-10-11l-5 2h-8z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M12 14v10m-5-5h10m4 2h3m3 0h3" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="34" cy="14" r="2.5" fill="currentColor"/><circle cx="39" cy="19" r="2.5" fill="currentColor"/></svg>';
const brand=()=>'<a href="/" class="gx-brand" aria-label="Gameshow · Início"><span>'+mark+'</span><b>GAME<i>SHOW</i></b></a>';
const nav=path=>'<nav class="gx-nav" aria-label="Editorias">'+routes.map(([url,label])=>'<a href="'+url+'"'+(path===url?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>';
const search=()=>a('/busca/','Buscar','gx-search');
const menu=path=>'<details class="gx-menu"><summary aria-label="Menu">☰</summary><div class="gx-menu-panel">'+nav(path)+'<div class="gx-menu-language"><span>Idioma</span><!--gx-mobile-language--></div>'+modes()+'</div></details>';
const modes=()=>'<div class="gx-modes" role="group" aria-label="Tema"><button type="button" data-theme-choice="light" aria-label="Claro" aria-pressed="false">☀</button><button type="button" data-theme-choice="dark" aria-label="Escuro" aria-pressed="false">☾</button><button type="button" data-theme-choice="auto" aria-label="Sistema" aria-pressed="false">◐</button></div>';
const language='<!--gs-language-->';
function header(id,path){
 const b=brand(),n=nav(path),m=menu(path);
 const tools='<div class="gx-header-tools">'+language+modes()+search()+m+'</div>';
 const heads={
  aaa:'<div class="gx-bar">'+b+n+tools+'</div>',
  network:'<div class="gx-network-top"><span>PORTAL DE VIDEOGAMES</span>'+tools+'</div><div class="gx-mast">'+b+'<span>Jogos, cultura e memória</span></div><div class="gx-network-nav">'+n+'</div>',
  interactive:'<div class="gx-bar">'+b+tools+'</div>',
  arena:'<div class="gx-bar">'+b+'<span class="gx-mode">ARENA / TRANSMISSÃO</span>'+tools+'</div><div class="gx-arena-nav">'+n+'</div>',
  universe:'<div class="gx-bar">'+b+tools+'</div>',
  mosaic:'<div class="gx-bar">'+b+tools+'</div><div class="gx-mosaic-nav">'+n+'</div>',
  chronicle:'<div class="gx-bar">'+b+tools+'</div><div class="gx-chronicle-nav">'+n+'</div>',
  studio:'<div class="gx-bar">'+b+tools+'</div><div class="gx-studio-nav">'+n+'</div>',
  command:'<div class="gx-bar">'+b+tools+'</div><div class="gx-command-nav">'+n+'</div>',
  versus:'<div class="gx-bar">'+b+tools+'</div><div class="gx-versus-nav">'+n+'</div>'
 };
 return '<header id="topo" class="gx-header">'+heads[id]+'</header>';
}
function footer(path){
 const groups=[['Explore',routes.slice(0,4)],['Acervo',routes.slice(4,7)],['Gameshow',[...routes.slice(7),['/sobre/','Sobre'],['/principios-editoriais/','Princípios editoriais'],['/como-avaliamos/','Como avaliamos'],['/fontes-e-apuracao/','Fontes e apuração'],['/correcoes/','Correções'],['/publicidade/','Publicidade'],['/privacidade/','Privacidade'],['/termos-de-uso/','Termos de uso'],['/acessibilidade/','Acessibilidade'],['/contato/','Contato']]]];
 return '<footer class="gx-footer"><div class="gx-footer-main"><div class="gx-footer-brand">'+brand()+'<p>Jogos, cultura e memória dos videogames.</p></div>'+groups.map(([label,links])=>'<nav aria-label="'+label+'"><strong>'+label+'</strong>'+links.map(([url,name])=>a(url,name)).join('')+'</nav>').join('')+'</div><div class="gx-footer-end"><p>© Gameshow · Portal editorial de games</p><a href="#topo">Voltar ao topo ↑</a></div></footer>';
}
function art(c,hero=false){
 if(c?.src&&/^\/(?!\/)/.test(c.src))return '<img src="'+esc(c.src)+'" alt="'+esc(c.alt||'')+'" decoding="async">';
 if(c?.svg)return '<div class="gx-svg-art">'+c.svg+'</div>';
 return '<div class="gx-no-cover" aria-label="Sem imagem de capa">'+mark+'<span>Sem capa</span></div>';
}
const icons={news:'bolt',review:'star',calendar:'calendar',platform:'gamepad',retro:'lab',guide:'book',default:'layers'};
function sectionIcon(title){
 const t=title.toLowerCase(),key=t.includes('not')?'news':t.includes('review')||t.includes('anális')?'review':
  t.includes('calend')||t.includes('lanç')?'calendar':t.includes('plataform')?'platform':t.includes('retro')?'retro':t.includes('guia')?'guide':'default';
 return renderToStaticMarkup(React.createElement(Icon,{name:icons[key]}));
}
function companyBadge(c){
 if(!c.company||!c.maker)return '';
 return '<span class="gs-company-badge" data-ds-component="companyBadge" data-company="'+esc(c.company)+'"><span class="gs-company-badge__name">'+esc(c.maker)+'</span>'+(c.companyMeta?'<span class="gs-company-badge__meta">'+esc(c.companyMeta)+'</span>':'')+'</span>';
}
function card(c,kind='tile',i=0){
 if(!c?.href||!c.title)return '';
 const component=c.company?'consoleCard':c.calendar?'calendarItem':'articleCard';
 return '<article class="gx-card gx-'+kind+'"><a data-ds-component="'+component+'" href="'+esc(c.href)+'"><div class="gx-art">'+art(c)+'</div><div class="gx-copy">'+
 companyBadge(c)+(c.calendar&&c.date?'<time class="gx-release-date" data-ds-component="dateBadge" datetime="'+esc(c.date)+'">'+esc(c.dayLabel||c.date)+'</time>':'')+
 '<h3>'+esc(c.title)+'</h3>'+
 (c.calendar&&c.platforms?'<p class="gx-card-meta">'+esc(c.platforms)+'</p>':'')+
 (kind==='lead'||kind==='story'?c.desc?'<p>'+esc(c.desc)+'</p>':'':'')+'</div></a></article>';
}
const list=(items,kind)=>items.map((c,i)=>card(c,kind,i)).join('');
function section(title,items,cls,url=''){
 if(!items.length)return '';
 return '<section class="gx-section '+cls+'" data-ds-component="contentCard"><header class="gx-section-title"><span class="ds-section-icon">'+sectionIcon(title)+'</span><h2>'+esc(title)+'</h2>'+(url?a(url,'Ver seção ↗','gx-more'):'')+'</header><div class="gx-items">'+(items.some(c=>c.day)?datedCards(items):list(items,'tile'))+'</div></section>';
}
function unique(items){const seen=new Set();return items.filter(c=>c?.href&&c.title&&!seen.has(c.href)&&seen.add(c.href));}
function textList(items){return '<ol class="gx-ranked">'+items.map(c=>'<li>'+a(c.href,c.title)+'</li>').join('')+'</ol>';}
function feature(c){return '<article class="gx-lead"><a data-ds-component="featureCard" href="'+esc(c.href)+'"><div class="gx-lead-art">'+art(c,true)+'</div><div class="gx-lead-copy"><span class="gx-kicker">'+esc(c.tag||'Destaque')+'</span><h1>'+esc(c.title)+'</h1>'+(c.desc?'<p>'+esc(c.desc)+'</p>':'')+'</div></a></article>';}
function datedCards(items){
 let day=null;
 return items.map(c=>{const marker=c.day&&c.day!==day?'<div class="gx-date"><time datetime="'+esc(c.day)+'">'+esc(c.dayLabel)+'</time></div>':'';day=c.day;return marker+card(c,'tile');}).join('');
}
function timeline(items){
 let last=null;
 return '<div class="gx-timeline">'+items.map(c=>{
  const day=c.day&&c.day!==last?'<div class="gx-date"><time datetime="'+esc(c.day)+'">'+esc(c.dayLabel)+'</time></div>':'';
  if(c.day)last=c.day;
  return day+card(c,'story');
 }).join('')+'</div>';
}
function extract(main){
 const {hero,rail,panels}=panelData(main);
 const consoles=[];
 function collectConsoles(n){
  if((n.attribs?.class??'').split(/\s+/).includes('ds-console-showcase-card')){const c=cardFrom(n,'Plataformas');if(c)consoles.push(c);}
  for(const child of n.children??[])collectConsoles(child);
 }
 collectConsoles(main);
 if(consoles.length&&!panels.some(p=>/plataformas|consoles/i.test(p.title)))panels.push({title:'Plataformas',href:'/plataformas/',items:consoles});
 function find(n,p){if(p(n))return n;for(const x of n.children??[]){const y=find(x,p);if(y)return y;}return null;}
 const anchors=[];
 function walk(n){if(n.name==='a'&&n.attribs?.href?.startsWith('/')){
  const c=cardFrom(n);if(c){let group=n.parent;while(group&&!group.attribs?.class?.split(/\s+/).includes('ds-publication-group'))group=group.parent;
  const time=group&&find(group,x=>x.name==='time'&&/^\d{4}-\d{2}-\d{2}$/.test(x.attribs?.datetime??x.attribs?.dateTime??''));
  if(time){c.day=time.attribs.datetime??time.attribs.dateTime;c.dayLabel=(time.children??[]).map(x=>x.data??'').join('');}
  const svg=find(n,x=>x.name==='svg'&&x.attribs?.class?.includes('news-illustration'));if(svg)c.svg=render(svg);anchors.push(c);}
 }for(const x of n.children??[])walk(x);}
 walk(main);
 const all=unique([hero,...rail,...panels.flatMap(p=>p.items)]);
 for(const c of all){const match=anchors.find(x=>x.href===c.href&&(x.src||x.svg));if(match){c.src ||= match.src;c.svg=match.svg;}}
 for(const p of panels)for(const c of p.items){
  if(/calendário|lançamentos/i.test(p.title))c.calendar=true;
  const match=anchors.find(x=>x.href===c.href&&x.day);if(match){c.day=match.day;c.dayLabel=match.dayLabel;}
 }
 const pick=(...terms)=>panels.find(p=>terms.some(t=>p.title.toLowerCase().includes(t)));
 return {all,panels,news:pick('notícias','noticias'),reviews:pick('reviews','análises'),retro:pick('retro'),platform:pick('plataformas','consoles'),calendar:pick('calendário','lançamentos')};
}
function home(main,id){
 const {all,panels,news,reviews,retro,platform,calendar}=extract(main);
 if(!all.length)return '<main id="conteudo" class="gx-main"><div class="gx-wrap"><h1>Gameshow</h1><p>Nenhum conteúdo publicado.</p></div></main>';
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
 }else if(id==='universe'){
  content='<div class="gx-wrap gx-universe-layout"><div class="gx-universe-map"><div class="gx-universe-orbits" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<div class="gx-universe-center">'+brand()+'<span>EXPLORE O UNIVERSO</span></div><nav class="gx-worlds" aria-label="Mundos editoriais">'+routes.slice(0,6).map(([url,label],i)=>'<a href="'+url+'"><span>0'+(i+1)+'</span>'+esc(label)+'</a>').join('')+'</nav></div>'+
  '<div class="gx-universe-feature">'+feature(lead)+'</div>'+section('Capas em órbita',secondary.slice(0,4),'gx-world-cards')+sectionOf(reviews,'gx-world-cards')+'</div>';
 }
 else if(id==='mosaic'){
  content='<div class="gx-wrap gx-mosaic-layout"><div class="gx-mosaic-lead">'+feature(lead)+'</div><div class="gx-mosaic-tiles">'+list(secondary.slice(0,4),'tile')+'</div></div><div class="gx-wrap gx-mosaic-sections">'+sectionOf(news,'gx-mosaic-band')+sectionOf(reviews,'gx-mosaic-band')+'</div>';
 }else if(id==='chronicle'){
  content='<div class="gx-wrap gx-chronicle-layout"><div class="gx-chronicle-stream"><h2>Últimas Notícias</h2>'+((news?.items?.length)?timeline(news.items):list(secondary,'story'))+'</div><aside class="gx-chronicle-feature">'+feature(lead)+sectionOf(reviews,'gx-chronicle-picks')+'</aside></div>';
 }else if(id==='studio'){
  content='<div class="gx-wrap gx-studio-layout"><div class="gx-studio-cover">'+feature(lead)+'</div><div class="gx-studio-strip">'+list(secondary.slice(0,3),'story')+'</div>'+sectionOf(news,'gx-studio-shelf')+sectionOf(reviews,'gx-studio-shelf')+'</div>';
 }else if(id==='command'){
  content='<div class="gx-wrap gx-command-layout"><div class="gx-command-stage">'+feature(lead)+'</div><aside class="gx-command-radar"><h2>Últimas Notícias</h2>'+((news?.items?.length)?timeline(news.items):textList(secondary))+'</aside><div class="gx-command-categories"><h2>Explorar</h2>'+nav('/')+'</div>'+sectionOf(reviews,'gx-command-module')+sectionOf(calendar,'gx-command-module')+sectionOf(platform,'gx-command-module')+'</div>';
 }else if(id==='versus'){
  content='<div class="gx-wrap gx-versus-layout"><div class="gx-versus-stage">'+feature(lead)+(secondary[0]?card(secondary[0],'story'):'')+'</div><div class="gx-versus-ribbon">'+list(secondary.slice(1,4),'tile')+'</div>'+sectionOf(news,'gx-versus-chapter')+sectionOf(reviews,'gx-versus-chapter')+'</div>';
 }
 const used=new Set(id==='aaa'?[news,reviews]:id==='network'?[news,reviews,calendar]:id==='interactive'?[reviews]:id==='arena'?[reviews,calendar]:id==='mosaic'||id==='studio'||id==='versus'||id==='chronicle'?[news,reviews]:id==='command'?[news,reviews,calendar,platform]:[reviews]);
 content+='<div class="gx-wrap gx-extra">'+panels.filter(p=>!used.has(p)).map(p=>sectionOf(p,'gx-extra-section')).join('')+'</div>';
 return '<main id="conteudo" class="gx-main">'+content+'</main>';
}
export function gameConceptEdition(document,id,path){
 if(!conceptIds.includes(id))return document;
 document=document.replace(/<main\b[\s\S]*?<\/main>/,original=>{
  if(path!=='/')return original.replace(/<main\b([^>]*)>/,(_,attrs)=>'<main'+(attrs.includes('class=')?attrs.replace(/class="([^"]*)"/,'class="$1 gx-inner"'):attrs+' class="gx-inner"')+'>');
  const main=htmlToDOM(original,{lowerCaseAttributeNames:false}).find(n=>n.name==='main');return main?home(main,id):original;
 });
 return document.replace(/<header\b[^>]*\bid="topo"[^>]*>[\s\S]*?<\/header>/,()=>header(id,path))
 .replace(/<footer\b[^>]*class="gs-site-footer"[^>]*>[\s\S]*?<\/footer>/,()=>footer(path))
 .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+(attrs.includes('class=')?attrs.replace(/\bclass="([^"]*)"/,'class="$1 gx-site gx-'+id+'"'):attrs+' class="gx-site gx-'+id+'"')+'>');
}
export function gameConceptGallery(){
 const cards=gameConcepts.map((c,i)=>'<article class="gx-gallery-card gx-gallery-'+c.id+'"><div class="gx-gallery-visual"><div class="gx-gallery-shape"></div><b>'+String(i+1).padStart(2,'0')+'</b></div><div class="gx-gallery-copy"><small>PROPOSTA '+String(i+1).padStart(2,'0')+'</small><h2>'+esc(c.name)+'</h2><p>'+esc(c.description)+'</p>'+a('/?tema-preview='+c.id,'Explorar proposta ↗','gx-gallery-link')+'</div></article>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gameshow · Direção de arte</title><link rel="stylesheet" href="/assets/next-level/game-concepts.css"></head><body class="gx-gallery"><header>'+brand()+'<span>Estúdio visual</span></header><main><small>DIREÇÃO DE ARTE / GAMESHOW</small><h1>Dez propostas. Uma redação.</h1><p>Explore as propostas com o conteúdo publicado no portal.</p><div class="gx-gallery-grid">'+cards+'</div></main></body></html>';
}
