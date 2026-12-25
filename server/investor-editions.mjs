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
const names={'arcade-ink':'Pulse',signal:'Atlas',museum:'Vault',prism:'Cinema',broadcast:'Arcade'};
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
  'arcade-ink':'<div class="pc-pulse-top">'+b+'<span class="pc-pulse-status">● &nbsp; Gameshow Live</span>'+c+m+'</div><div class="pc-pulse-nav">'+n+'</div>',
  signal:'<div class="pc-atlas-brand">'+b+'</div><div class="pc-atlas-label">Biblioteca Gameshow</div>'+n+c+m,
  museum:'<div class="pc-vault-meta"><span>Gameshow · Acervo</span>'+c+'</div><div class="pc-vault-mast">'+b+'</div>'+n+m,
  prism:'<div class="pc-cinema-top">'+b+c+m+'</div>'+n,
  broadcast:'<div class="pc-arcade-top">'+b+c+m+'</div><div class="pc-arcade-nav">'+n+'</div>'
 };
 return '<header id="topo" class="pc-header pc-header--'+theme+'">'+parts[theme]+'</header>';
}
function footer(path){
 return '<footer class="pc-footer"><div>'+brand()+'<p>Jogos, cultura e memória dos videogames.</p></div>'+nav(path)+'<div class="pc-footer-end">© Gameshow · Portal editorial de games '+link('/creditos/','Créditos',path)+'</div></footer>';
}
export function cardFrom(a,kind=''){
 if(!a)return null;
 let href=a.attribs?.href;if(!href||!/^\/(?!\/)/.test(href))return null;
 href=href.replace(/^\/plataformas\//,'/consoles/');
 const source=has(a,'ds-action')&&a.parent?a.parent:a;
 const named=find(source,n=>has(n,'home-release-copy')||has(n,'ds-home-release-copy')||has(n,'gs-console-name'));
 const titleNode=(named&&find(named,n=>n.name==='b'||n.name==='strong'))??named??find(source,n=>/^h[1-4]$/.test(n.name??''))??find(a,n=>n.name==='b'||n.name==='strong');
 const title=clean(txt(titleNode))||clean(txt(a));if(!title)return null;
 const img=find(source,n=>n.name==='img'&&n.attribs?.src);
 const desc=clean(txt(find(source,n=>n.name==='p')));
 const tag=clean(txt(find(a,n=>has(n,'ds-tag')||has(n,'ds-badge'))))||kind;
 const badge=find(source,n=>has(n,'gs-company-badge')),time=find(source,n=>n.name==='time');
 const company=badge?.attribs?.['data-company']??'';
 const maker=clean(txt(find(badge??{},n=>has(n,'gs-company-badge__name'))))||clean(txt(badge));
 const meta=clean(txt(find(badge??{},n=>has(n,'gs-company-badge__meta'))));
 const platforms=named&&(has(named,'home-release-copy')||has(named,'ds-home-release-copy'))?clean(txt(find(named,n=>n.name==='small'))):'';
 return {href,title,desc,tag,src:img?.attribs?.src??'',alt:img?.attribs?.alt??'',
  company,maker,companyMeta:meta,platforms,date:time?.attribs?.datetime??time?.attribs?.dateTime??''};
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
export function panelData(main){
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
function pcCard(c,style=''){
 if(!c||!c.href||!c.title)return '';
 const art=c.src&&/^\/(?!\/)/.test(c.src)?'<img src="'+esc(c.src)+'" alt="" loading="lazy">':'<span class="pc-art-fallback" aria-hidden="true">'+mark+'</span>';
 return '<article class="pc-card '+style+'"><a href="'+esc(c.href)+'"><div class="pc-art">'+art+'</div><div class="pc-copy">'+
  (c.tag?'<span class="pc-tag">'+esc(c.tag)+'</span>':'')+'<h3>'+esc(c.title)+'</h3>'+
  (c.desc?'<p>'+esc(c.desc)+'</p>':'')+'</div></a></article>';
}
function pcCards(items,style=''){return items.map(c=>pcCard(c,style)).join('')}
function pcPanel(p,style=''){
 if(!p)return '';
 return '<section class="pc-panel '+style+'"><div class="pc-heading"><h2>'+esc(p.title)+'</h2>'+
  (p.href?link(p.href,'Ver seção','','pc-more'):'')+'</div><div class="pc-panel-cards">'+pcCards(p.items)+'</div></section>';
}
function home(main,theme){
 const {hero,rail,panels}=panelData(main);
 const pick=(...terms)=>panels.find(p=>terms.some(t=>p.title.toLowerCase().includes(t)));
 const news=pick('notícias'),analysis=pick('análises','reviews'),guides=pick('guias'),calendar=pick('calendário','lançamentos'),platforms=pick('plataformas'),retro=pick('retro lab');
 const rest=panels.filter(p=>![news,analysis,guides,calendar,platforms,retro].includes(p));
 const lead=pcCard(hero,'pc-lead'), secondary=pcCards(rail,'pc-secondary');
 let content='';
 if(theme==='arcade-ink'){
  content='<section class="pc-pulse-lead">'+lead+'<aside class="pc-pulse-wire"><h2>Últimas Notícias</h2>'+pcCards(news?.items??rail,'pc-wire')+'</aside></section>'+
   '<div class="pc-pulse-ticker">'+secondary+'</div><div class="pc-pulse-columns">'+pcPanel(analysis)+pcPanel(guides)+'</div>'+
   pcPanel(calendar)+pcPanel(platforms)+pcPanel(retro);
 }else if(theme==='signal'){
  content='<section class="pc-atlas-intro"><div><span class="pc-tag">Biblioteca de videogames</span><h1>Explore o universo dos games.</h1></div></section>'+
   '<div class="pc-atlas-feature">'+lead+'<div class="pc-atlas-tiles">'+secondary+'</div></div>'+
   pcPanel(platforms,'pc-atlas-catalog')+'<div class="pc-atlas-columns">'+pcPanel(news)+pcPanel(analysis)+pcPanel(guides)+pcPanel(calendar)+'</div>'+pcPanel(retro);
 }else if(theme==='museum'){
  content='<section class="pc-vault-cover"><div class="pc-vault-title"><span>Gameshow · Acervo</span><h1>O acervo dos games</h1><p>Histórias, plataformas e jogos que merecem ser revisitados.</p></div>'+lead+'</section>'+
   '<div class="pc-vault-columns"><aside class="pc-vault-index"><h2>Navegar no acervo</h2>'+panels.map((p,i)=>link(p.href,String(i+1).padStart(2,'0')+' · '+p.title,'')).join('')+'</aside><div class="pc-vault-list">'+pcPanel(news)+pcPanel(analysis)+pcPanel(guides)+pcPanel(retro)+'</div></div>'+
   pcPanel(platforms,'pc-vault-platforms')+pcPanel(calendar);
 }else if(theme==='prism'){
  content='<div class="pc-cinema-stage">'+lead+'</div><div class="pc-cinema-content"><section class="pc-cinema-strip"><h2>Em destaque</h2><div>'+secondary+'</div></section>'+
   pcPanel(news,'pc-shelf')+pcPanel(analysis,'pc-shelf')+pcPanel(guides,'pc-shelf')+pcPanel(platforms,'pc-shelf')+pcPanel(calendar,'pc-shelf')+pcPanel(retro,'pc-shelf')+'</div>';
 }else{
  content='<section class="pc-arcade-bento">'+lead+'<div class="pc-arcade-tiles">'+secondary+'</div></section>'+
   '<div class="pc-arcade-modules">'+pcPanel(news)+pcPanel(analysis)+pcPanel(calendar)+pcPanel(guides)+'</div>'+
   pcPanel(platforms,'pc-arcade-platforms')+pcPanel(retro);
 }
 return '<main id="conteudo" class="pc-home pc-home--'+theme+'">'+content+rest.map(p=>pcPanel(p)).join('')+'</main>';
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
 const wrapped=content;
 document=document.replace(match[0],()=>wrapped)
  .replace(/<header\b[^>]*\bid="topo"[^>]*>[\s\S]*?<\/header>/,()=>header(theme,path))
  .replace(/<footer\b[^>]*class="gs-site-footer"[^>]*>[\s\S]*?<\/footer>/,()=>footer(path))
  .replace(/<body\b([^>]*)>/,(_,attrs)=>'<body'+attrs.replace(/\bclass="([^"]*)"/,(_,v)=>'class="'+v+' gs-investor pc-theme pc-theme--'+theme+'"')+(!attrs.includes('class=')?' class="gs-investor pc-theme pc-theme--'+theme+'"':'')+'>');
 return document;
}

export function investorGallery(){
 const descriptions=[
  ['arcade-ink','Pulse','Mesa de transmissão com notícias ao vivo, manchete e fluxo de atualizações.'],
  ['signal','Atlas','Biblioteca com navegação lateral permanente e fichas compactas.'],
  ['museum','Vault','Arquivo impresso com masthead tipográfico, índice e fichas em sequência.'],
  ['prism','Cinema','Capa panorâmica de tela inteira e prateleiras horizontais de imagens.'],
  ['broadcast','Arcade','Mosaico assimétrico de destaques, módulos coloridos e navegação em abas.']
 ];
 const samples=descriptions.map(([id,name,desc],i)=>'<article class="iv-show-card"><div class="iv-show-art iv-show-art--'+id+'" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="iv-show-copy"><span>Proposta 0'+(i+1)+'</span><h2>'+name+'</h2><p>'+desc+'</p><a href="/?tema-preview='+id+'">Abrir experiência →</a></div></article>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Gameshow · Propostas visuais</title><link rel="stylesheet" href="/assets/next-level/premium-concepts.css"></head><body class="iv-showroom"><header><a href="/">Gameshow</a><span>Apresentação de propostas</span></header><main><p class="iv-show-label">Gameshow · Design do portal</p><h1>Cinco experiências para o universo dos games.</h1><p class="iv-show-intro">Explore cada proposta com o mesmo conteúdo editorial. A navegação mantém a identidade escolhida durante a visita.</p><div class="iv-show-grid">'+samples+'</div></main></body></html>';
}
