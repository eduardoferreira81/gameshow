import render from 'dom-serializer';
import {investorEdition,investorGallery} from './investor-editions.mjs';

export const themes=Object.freeze([
 {id:'arcade-ink',name:'Nexus',description:'Interface gamer futurista com destaque imersivo e módulos de conteúdo.'},
 {id:'signal',name:'Atlas',description:'Central de exploração com navegação lateral e módulos de consulta.'},
 {id:'museum',name:'Vault',description:'Coleção retro digital com vitrines e navegação por acervo.'},
 {id:'prism',name:'Cinema',description:'Capa panorâmica, faixa de destaques e sessões visuais.'},
 {id:'broadcast',name:'Arcade',description:'Navegação lateral de destaques e fluxo editorial contínuo.'}
]);
export const themeIds=['next-level',...themes.map(t=>t.id)];
export const locales=['pt-BR','en','es'];
const words={
 en:{'Notícias':'News','Reviews':'Reviews','Análises':'Analysis','Guias':'Guides','Lançamentos':'Release calendar','Retro Lab':'Retro Lab','Especiais':'Features','Hardware':'Hardware','Plataformas':'Platforms','Redação':'Newsroom','Início':'Home','Em destaque':'Featured','Últimas Notícias':'Latest News','Análises em Destaque':'Featured Analysis','Reviews em Destaque':'Featured Reviews','Calendário de Lançamentos':'Release Calendar','Plataformas em destaque':'Featured Platforms','Mais Conteúdos':'More Stories','Guias em destaque':'Featured Guides','Ver todas':'View all','Ver completo':'View calendar','Ver biblioteca':'View library','Explorar':'Explore','Acervo editorial':'Editorial archive','Agenda editorial':'Editorial calendar','Visualização':'View','Lista':'List','Grade':'Grid','Buscar':'Search','Equipe Editorial':'Editorial Team'},
 es:{'Notícias':'Noticias','Reviews':'Reseñas','Análises':'Análisis','Guias':'Guías','Lançamentos':'Lanzamientos','Retro Lab':'Retro Lab','Especiais':'Especiales','Hardware':'Hardware','Plataformas':'Plataformas','Redação':'Redacción','Início':'Inicio','Em destaque':'Destacado','Últimas Notícias':'Últimas noticias','Análises em Destaque':'Análisis destacados','Reviews em Destaque':'Reseñas destacadas','Calendário de Lançamentos':'Calendario de lanzamientos','Plataformas em destaque':'Plataformas destacadas','Mais Conteúdos':'Más contenidos','Guias em destaque':'Guías destacadas','Ver todas':'Ver todas','Ver completo':'Ver calendario','Ver biblioteca':'Ver biblioteca','Explorar':'Explorar','Acervo editorial':'Archivo editorial','Agenda editorial':'Agenda editorial','Visualização':'Vista','Lista':'Lista','Grade':'Cuadrícula','Buscar':'Buscar','Equipe Editorial':'Equipo editorial'}
};
const controllerMark='<svg class="gs-controller-mark" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 7c-5 0-8 4-10 11L2.8 29c-.8 4 2.5 6.6 5.7 4.1l8-6.5h15l8 6.5c3.2 2.5 6.5-.1 5.7-4.1L43 18c-2-7-5-11-10-11l-5 2h-8z"/><path d="M12 13v9m-4.5-4.5h9M20 20h2m4 0h2"/><circle cx="34" cy="14" r="1.5"/><circle cx="39" cy="18.5" r="1.5"/><path d="m18 11 3 2h6l3-2"/></svg>';
const encoded=s=>render({type:'text',data:s});
const replacements=Object.fromEntries(Object.entries(words).map(([lang,dict])=>[lang,new Map(
 Object.entries(dict).flatMap(([a,b])=>[[a,b],[encoded(a),b]]))]));

export function presentSite(html,{path,query,theme='next-level'}){
 if(path==='/'&&query.get('comparar-layouts')==='1')return investorGallery();
 if(!html.includes('</head>')||/^\/(redacao|api|homologacao)(\/|$)/.test(path))return html;
 const requested=query.get('tema-preview'),chosen=themeIds.includes(requested)?requested:themeIds.includes(theme)?theme:'next-level';
 const lang=locales.includes(query.get('lang'))?query.get('lang'):'pt-BR';
 html=investorEdition(html,chosen,path);
 html=html.replace(/<html\b([^>]*)>/i,(_,attrs)=>'<html lang="'+lang+'"'+attrs.replace(/\s(?:lang|data-gs-theme)="[^"]*"/g,'')+' data-gs-theme="'+chosen+'">');
 html=html.replace(/(<a[^>]*class="ve-signature"[^>]*>)<svg[\s\S]*?<\/svg>/g,'$1'+controllerMark);
 html=html.replace(/(<a\b[^>]*class="footer-word"[^>]*>)/g,'$1'+controllerMark);
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/'+(chosen==='next-level'?'premium-themes.css':'investor-editions.css')+'"><link rel="stylesheet" href="/assets/next-level/site-responsive.css"></head>');
 if(lang!=='pt-BR'){
   const dict=replacements[lang];
   html=html.replace(/>([^<>]+)</g,(m,t)=>dict.has(t)?'>'+dict.get(t)+'<':m);
 }
 const localeLinks=locales.map(l=>{
   const q=new URLSearchParams(query);q.set('lang',l);
   return '<a hreflang="'+l+'" lang="'+l+'" href="'+path+'?'+q.toString().replaceAll('&','&amp;')+'"'+(l===lang?' aria-current="true"':'')+'>'+({'pt-BR':'PT',en:'EN',es:'ES'}[l])+'</a>';
 }).join('');

 if(lang!=='pt-BR'||themeIds.includes(requested)){
   html=html.replace(/href="(\/(?!\/)[^"#]*)"/g,(m,href)=>{
     const decoded=href.replaceAll('&amp;','&'),u=new URL(decoded,'https://gameshow.invalid');
     if(/^\/(redacao|api|assets|cms-media|wp-content)(\/|$)/.test(u.pathname)||/\.[a-z0-9]+$/i.test(u.pathname))return m;
     if(lang!=='pt-BR')u.searchParams.set('lang',lang);
     if(themeIds.includes(requested))u.searchParams.set('tema-preview',requested);
     return 'href="'+(u.pathname+u.search).replaceAll('&','&amp;')+'"';
   });
 }
 const languages='<nav class="gs-language" aria-label="Idioma">'+localeLinks+'</nav>';
 html=html.includes('<!--gs-language-->')?html.replace('<!--gs-language-->',languages):html.replace('</nav>','</nav>'+languages);
 if(themeIds.includes(requested)){
   html=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
   const name=themes.find(t=>t.id===requested)?.name??'Next Level';
   html=html.replace('<body','<body').replace(/(<body\b[^>]*>)/,'$1<div class="gs-preview-banner">Prévia · '+name+' <a href="/">Sair da prévia</a></div>');
 }
 return html;
}
