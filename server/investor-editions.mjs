import {htmlToDOM} from 'html-react-parser';

const parse=s=>htmlToDOM(s,{lowerCaseAttributeNames:false});
const has=(n,c)=>(n.attribs?.class??'').split(/\s+/).includes(c);
function all(n,p,out=[]){if(p(n))out.push(n);for(const c of n.children??[])all(c,p,out);return out}
const find=(n,p)=>all(n,p)[0];
const cls=(n,c)=>find(n,x=>has(x,c));
const txt=n=>n?.type==='text'?n.data:(n?.children??[]).map(txt).join('');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const clean=s=>s.replace(/\s+/g,' ').trim();
const routes=[
 ['/noticias/','Notícias'],['/reviews/','Reviews'],['/analises/','Análises'],['/guias/','Guias'],
 ['/lancamentos/','Lançamentos'],['/retro-lab/','Retro Lab'],['/especiais/','Especiais'],
 ['/hardware/','Hardware'],['/consoles/','Plataformas'],['/redacao/','Redação']
];
const names={'arcade-ink':'Nexus',signal:'Atlas',museum:'Vault',prism:'Cinema',broadcast:'Arcade'};
const mark='<svg viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 7c-5 0-8 4-10 11L3 29c-.8 4 2.5 6.6 5.7 4.1l8-6.5h15l8 6.5c3.2 2.5 6.5-.1 5.7-4.1L43 18c-2-7-5-11-10-11l-5 2h-8zM12 13v9m-4.5-4.5h9M20 20h2m4 0h2"/><circle cx="34" cy="14" r="1.5"/><circle cx="39" cy="18.5" r="1.5"/></svg>';
function link(h,t,path,cls=''){
 return '<a'+(cls?' class="'+cls+'"':'')+' href="'+esc(h)+'"'+(h===path?' aria-current="page"':'')+'>'+esc(t)+'</a>';
}
function nav(path,items=routes){return '<nav class="iv-nav" aria-label="Navegação principal">'+items.map(([h,t])=>link(h,t,path)).join('')+'</nav>'}
function brand(){return '<a class="iv-brand" href="/" aria-label="Gameshow · Início"><span class="iv-mark">'+mark+'</span><span>Gameshow</span></a>'}
function controls(){
 const modes=['light','dark','auto'].map((v,i)=>'<button type="button" data-theme-choice="'+v+'" aria-label="'+['Claro','Escuro','Sistema'][i]+'" aria-pressed="false">'+['☀','☾','◐'][i]+'</button>').join('');
 return '<div class="iv-controls">'+link('/busca/','Buscar','','iv-search')+'<!--gs-language--><div class="iv-modes" role="group" aria-label="Aparência">'+modes+'</div></div>';
}
function menu(path){return '<details class="iv-menu"><summary>Menu</summary>'+nav(path)+link('/busca/','Buscar','','iv-mobile-search')+'</details>'}
function header(theme,path){
 const b=brand(),n=nav(path),c=controls(),m=menu(path);
 const parts={
  'arcade-ink':'<div class="iv-top iv-nexus-top">'+b+'<span class="iv-strap">Jogos, cultura e memória</span>'+c+m+'</div><div class="iv-navline">'+n+'</div>',
  signal:'<div class="iv-top iv-atlas-top">'+b+'<span class="iv-strap">Biblioteca de videogames</span>'+c+m+'</div>',
  museum:'<div class="iv-top iv-vault-top">'+b+'<span class="iv-strap">Acervo de videogames</span>'+c+m+'</div><div class="iv-navline">'+n+'</div>',
  prism:'<div class="iv-top iv-cinema-top">'+b+n+c+m+'</div>',
  broadcast:'<div class="iv-top iv-arcade-top">'+b+c+m+'</div><div class="iv-navline">'+n+'</div>'
 };
 return '<header id="topo" class="iv-header">'+parts[theme]+'</header>';
}
function footer(path){
 return '<footer class="iv-footer"><div class="iv-footer-grid">'+brand()+nav(path)+'</div><div class="iv-footer-bottom">© Gameshow · Portal editorial de games '+link('/creditos/','Créditos',path)+'</div></footer>';
}
function cardFrom(a,kind=''){
 if(!a)return null;
 let href=a.attribs?.href;if(!href||!/^\/(?!\/)/.test(href))return null;
 href=href.replace(/^\/plataformas\//,'/consoles/');
 const source=has(a,'ds-action')&&a.parent?a.parent:a;
 const titleNode=find(source,n=>/^h[1-4]$/.test(n.name??''))??find(a,n=>n.name==='b'||n.name==='strong');
 const title=clean(txt(titleNode))||clean(txt(a));if(!title)return null;
 const img=find(source,n=>n.name==='img'&&n.attribs?.src);
 const desc=clean(txt(find(source,n=>n.name==='p')));
 const tag=clean(txt(find(a,n=>has(n,'ds-tag')||has(n,'ds-badge'))))||kind;
 return {href,title,desc,tag,src:img?.attribs?.src??'',alt:img?.attribs?.alt??''};
}
function image(c){return c.src&&/^\/(?!\/)/.test(c.src)?'<img src="'+esc(c.src)+'" alt="'+esc(c.alt)+'" loading="lazy">':'<span class="iv-no-image" aria-hidden="true">'+mark+'</span>'}
function card(c,style='',i=0){
 if(!c)return '';
 const heading=style.includes('iv-secondary-hero')?'h2':style.includes('iv-hero')?'h1':'h3';
 return '<article class="iv-card '+style+'"><a href="'+esc(c.href)+'"><div class="iv-card-image">'+image(c)+'</div><div class="iv-card-copy">'+
  (style.includes('numbered')?'<span class="iv-number">'+String(i+1).padStart(2,'0')+'</span>':'')+
  (c.tag?'<span class="iv-kicker">'+esc(c.tag)+'</span>':'')+'<'+heading+'>'+esc(c.title)+'</'+heading+'>'+
  (c.desc?'<p>'+esc(c.desc)+'</p>':'')+'</div></a></article>';
}
function cards(items,style=''){return items.map((c,i)=>card(c,style,i)).join('')}
function panelData(main){
 const lead=cls(main,'home-lead'),hero=cardFrom(cls(lead??{},'home-hero__link'),'Em destaque');
 const rail=all(cls(lead??{},'home-rail')??{},n=>n.name==='a').map(a=>cardFrom(a)).filter(Boolean);
 const panels=all(main,n=>n.name==='section'&&has(n,'ds-panel')).map(n=>{
  const head=cls(n,'ds-section-heading'),title=clean(txt(find(head??{},x=>x.name==='h2')));
  const href=find(head??{},x=>x.name==='a')?.attribs?.href??'';
  const items=all(n,x=>x.name==='a'&&!has(x,'ds-text-link')).map(a=>cardFrom(a,title)).filter(Boolean);
  return {title,href,items};
 }).filter(p=>p.title&&p.items.length);
 return {hero,rail,panels};
}
function panel(p,style='',limit=0){
 if(!p)return '';
 const items=limit?p.items.slice(0,limit):p.items;
 return '<section class="iv-panel '+style+'"><div class="iv-section-head"><h2>'+esc(p.title)+'</h2>'+
  (p.href?link(p.href,'Ver seção','','iv-more'):'')+'</div><div class="iv-panel-items">'+cards(items,style.includes('index')?'numbered':'')+'</div></section>';
}
function home(main,theme){
 const {hero,rail,panels}=panelData(main);
 const pick=(...terms)=>panels.find(p=>terms.some(t=>p.title.toLowerCase().includes(t)));
 const news=pick('notícias'),analysis=pick('análises','reviews'),guides=pick('guias'),calendar=pick('calendário'),platforms=pick('plataformas'),retro=pick('retro lab');
 const used=new Set([news,analysis,guides,calendar,platforms,retro]);
 const extra=panels.filter(p=>!used.has(p));
 const h=card(hero,['signal','museum'].includes(theme)?'iv-hero iv-secondary-hero':'iv-hero'),r=cards(rail,'iv-trend');
 let content='';
 if(theme==='arcade-ink'){
  content='<div class="iv-nexus-cover">'+h+'</div><section class="iv-nexus-spotlights"><div class="iv-section-head"><h2>Em destaque</h2></div><div>'+r+'</div></section>'+
   '<div class="iv-nexus-columns"><div>'+panel(news,'nexus-news')+panel(guides,'nexus-guides')+'</div><aside>'+panel(analysis,'nexus-side')+panel(calendar,'nexus-side')+'</aside></div>'+
   panel(platforms,'nexus-platforms')+panel(retro,'nexus-retro');
 }else if(theme==='signal'){
  content='<div class="iv-atlas-intro"><div><span class="iv-kicker">Seleção editorial</span><h1>Explore o universo dos games.</h1></div>'+h+'</div>'+
   panel(platforms,'atlas-platforms')+'<div class="iv-atlas-grid">'+panel(news,'atlas-news')+panel(analysis,'atlas-analysis')+panel(guides,'atlas-guides')+panel(calendar,'atlas-calendar')+'</div>'+panel(retro,'atlas-retro')+
   '<aside class="iv-atlas-related"><h2>Em destaque</h2>'+r+'</aside>';
 }else if(theme==='museum'){
  content='<div class="iv-vault-cover"><div class="iv-vault-caption"><span>Gameshow Vault</span><h1>O acervo dos games</h1><p>Histórias, plataformas e jogos que merecem ser revisitados.</p></div>'+h+'</div>'+
   '<div class="iv-vault-columns"><aside class="iv-vault-index"><h2>Navegar no acervo</h2>'+panels.map((p,i)=>link(p.href,String(i+1).padStart(2,'0')+' · '+p.title,'')).join('')+'</aside><div>'+
   panel(news,'vault-index')+panel(analysis,'vault-index')+panel(guides,'vault-index')+panel(retro,'vault-index')+'</div></div>'+panel(platforms,'vault-platforms')+panel(calendar,'vault-index')+'<section class="iv-vault-related"><h2>Em destaque</h2>'+r+'</section>';
 }else if(theme==='prism'){
  content='<div class="iv-cinema-stage">'+h+'</div><section class="iv-cinema-trends"><h2>Em destaque</h2><div>'+r+'</div></section>'+
   panel(news,'cinema-shelf')+panel(analysis,'cinema-shelf')+panel(guides,'cinema-shelf')+panel(platforms,'cinema-shelf')+panel(calendar,'cinema-shelf')+panel(retro,'cinema-shelf');
 }else{
  content='<div class="iv-arcade-cover"><aside class="iv-arcade-trends"><h2>Em alta</h2>'+cards(rail,'numbered iv-trend')+'</aside>'+h+'</div>'+
   '<div class="iv-arcade-grid">'+panel(news,'arcade-grid-news')+panel(analysis,'arcade-grid-analysis')+panel(calendar,'arcade-grid-calendar')+panel(guides,'arcade-grid-guides')+'</div>'+
   panel(platforms,'arcade-platforms')+panel(retro,'arcade-retro');
 }
 return '<main id="conteudo" class="iv-home">'+content+extra.map(p=>panel(p,'iv-extra')).join('')+'</main>';
}
function inner(main,theme,path){
 const root=cls(main,'ve-article');
 let content=(main.children??[]).map(htmlToString).join('');
 if(root){
  const head=find(root,n=>n.name==='header');
  const original=htmlToString(root),open=original.match(/^<article\b[^>]*>/)?.[0];
  if(head&&open){
   const heading=htmlToString(head),rest=(root.children??[]).filter(n=>n!==head).map(htmlToString).join('');
   const frames={
    'arcade-ink':'<div class="iv-read-nexus">'+heading+'<div class="iv-read-body">'+rest+'</div></div>',
    signal:'<div class="iv-read-atlas"><aside>'+heading+'</aside><div class="iv-read-body">'+rest+'</div></div>',
    museum:'<div class="iv-read-vault">'+heading+'<div class="iv-read-body">'+rest+'</div></div>',
    prism:'<div class="iv-read-cinema">'+heading+'<div class="iv-read-body">'+rest+'</div></div>',
    broadcast:'<div class="iv-read-arcade">'+heading+'<div class="iv-read-body">'+rest+'</div></div>'
   };
   content=content.replace(original,()=>open+frames[theme]+'</article>');
  }
 }
 const breadcrumb='<div class="iv-reading-label">'+link('/','Gameshow','')+' / '+esc(names[theme])+' / '+(root?'Leitura':'Acervo')+'</div>';
 return '<main id="conteudo" class="iv-inner '+(root?'iv-reading':'iv-directory')+'">'+
  (theme==='museum'?breadcrumb:'')+'<div class="iv-inner-content">'+content+'</div></main>';
}
// Serialize the original content with entities intact and preserve form controls and links.
import render from 'dom-serializer';
function htmlToString(n){return render(n)}
export function investorEdition(document,theme,path){
 if(!names[theme])return document;
 const match=document.match(/<main\b[\s\S]*?<\/main>/);
 if(!match)return document;
 const main=parse(match[0]).find(n=>n.name==='main');if(!main)return document;
 const content=path==='/'?home(main,theme):inner(main,theme,path);
 const wrapped=theme==='signal'?'<div class="iv-atlas-workspace"><aside class="iv-atlas-sidebar"><div class="iv-sidebar-label">Explorar</div>'+nav(path)+'</aside>'+content+'</div>':content;
 document=document.replace(match[0],()=>wrapped)
  .replace(/<header\b[^>]*\bid="topo"[^>]*>[\s\S]*?<\/header>/,()=>header(theme,path))
  .replace(/<footer\b[^>]*class="gs-site-footer"[^>]*>[\s\S]*?<\/footer>/,()=>footer(path))
  .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+attrs.replace(/\bclass="([^"]*)"/,(_,v)=>'class="'+v+' gs-investor"')+(!attrs.includes('class=')?' class="gs-investor"':'')+'>');
 return document;
}

export function investorGallery(){
 const descriptions=[
  ['arcade-ink','Nexus','Destaque futurista, tipografia de impacto e módulos luminosos.'],
  ['signal','Atlas','Exploração por navegação lateral e catálogo de conteúdo compacto.'],
  ['museum','Vault','Vitrines retrô, detalhes de hardware e índice de coleção.'],
  ['prism','Cinema','Imagem panorâmica, sessões visuais e navegação de catálogo.'],
  ['broadcast','Arcade','Fluxo de alta energia, destaques numerados e tipografia esportiva.']
 ];
 const samples=descriptions.map(([id,name,desc],i)=>'<article class="iv-show-card"><div class="iv-show-art iv-show-art--'+id+'" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="iv-show-copy"><span>Proposta 0'+(i+1)+'</span><h2>'+name+'</h2><p>'+desc+'</p><a href="/?tema-preview='+id+'">Abrir experiência →</a></div></article>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gameshow · Propostas visuais</title><link rel="stylesheet" href="/assets/next-level/investor-editions.css"></head><body class="iv-showroom"><header><a href="/">Gameshow</a><span>Apresentação de propostas</span></header><main><p class="iv-show-label">Gameshow · Design do portal</p><h1>Cinco experiências para o universo dos games.</h1><p class="iv-show-intro">Explore cada proposta com o mesmo conteúdo editorial. A navegação mantém a identidade escolhida durante a visita.</p><div class="iv-show-grid">'+samples+'</div></main></body></html>';
}
