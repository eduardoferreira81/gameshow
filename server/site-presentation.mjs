import {frameHomeCards} from '../design-system/home-cards.mjs';
import {applySiteMenu} from './site-menu.mjs';
import {normalizePageHeader} from '../design-system/page-header.mjs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Action} from '../design-system/action.mjs';
import {normalizePublicControls} from '../design-system/public-controls.mjs';
import {localizeInterface} from './ui-locales.mjs';
import {investorEdition} from './investor-editions.mjs';
import {gameConcepts,conceptIds,previousConceptIds} from './game-concept-definitions.mjs';
import {gameConceptEdition,gameConceptGallery} from './game-concepts.mjs';
import {gameConceptEdition as legacyConceptEdition} from './game-concepts-legacy.mjs';

export const themes=gameConcepts;
// Retain previously activated themes for existing installations.
const legacyThemes=['arcade-ink','signal','museum','prism','broadcast'];
export const themeIds=['next-level',...conceptIds,...previousConceptIds,...legacyThemes];
export const locales=['pt-BR','en','es'];
const controllerMark='<svg class="gs-controller-mark" width="32" height="27" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 7c-5 0-8 4-10 11L3 29c-.8 4 2.5 6.6 5.7 4.1l8-6.5h15l8 6.5c3.2 2.5 6.5-.1 5.7-4.1L43 18c-2-7-5-11-10-11l-5 2h-8z"/><path d="M12 13v9m-4.5-4.5h9M20 20h2m4 0h2"/><circle cx="34" cy="14" r="1.5"/><circle cx="39" cy="18.5" r="1.5"/></svg>';
const flagArt={
 'pt-BR':'<path fill="#229e45" d="M0 0h30v20H0z"/><path fill="#ffdf00" d="m15 2 13 8-13 8L2 10z"/><circle fill="#25468c" cx="15" cy="10" r="4.5"/><path stroke="#fff" stroke-width="1" fill="none" d="M11 9c3-1 6 0 8 2"/>',
 en:'<path fill="#fff" d="M0 0h30v20H0z"/><path stroke="#b22234" stroke-width="1.55" d="M0 1h30M0 4h30M0 7h30M0 10h30M0 13h30M0 16h30M0 19h30"/><path fill="#3c3b6e" d="M0 0h13v11H0z"/><path stroke="#fff" stroke-width="1" stroke-dasharray="1 2" d="M1 2h11M1 5h11M1 8h11"/>',
 es:'<path fill="#aa151b" d="M0 0h30v20H0z"/><path fill="#f1bf00" d="M0 5h30v10H0z"/><path fill="#aa151b" d="M9 8h3v5H9z"/><path fill="#eee" d="M9 8h3v2H9z"/>'
};
const flagNames={'pt-BR':'Português (Brasil)',en:'English',es:'Español'};
function flag(l){return '<svg class="gs-language-flag" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice" style="width:24px;height:24px;clip-path:circle(50%)" aria-hidden="true" focusable="false">'+flagArt[l]+'</svg><span class="gs-language-code">'+({'pt-BR':'PT',en:'EN',es:'ES'}[l])+'</span>';}
export function presentSite(html,{path,query,theme='next-level',siteMenu=null}){
 if(path==='/'&&query.get('comparar-layouts')==='1')return gameConceptGallery();
 if(!html.includes('</head>')||/^\/(?:redacao\/admin|api|homologacao)(\/|$)/.test(path))return html;
 const requested=query.get('tema-preview'),chosen=themeIds.includes(requested)?requested:themeIds.includes(theme)?theme:'next-level';
 const lang=locales.includes(query.get('lang'))?query.get('lang'):'pt-BR';
 html=conceptIds.includes(chosen)?gameConceptEdition(html,chosen,path):previousConceptIds.includes(chosen)?legacyConceptEdition(html,chosen,path):investorEdition(html,chosen,path);
 html=html.replace(/<html\b([^>]*)>/i,(_,attrs)=>'<html lang="'+lang+'"'+attrs.replace(/\s(?:lang|data-gs-theme)="[^"]*"/g,'')+' data-gs-theme="'+chosen+'"'+(conceptIds.includes(chosen)?' data-gs-concept="true"':'')+'>');
 html=html.replace(/(<a[^>]*class="ve-signature"[^>]*>)<svg[\s\S]*?<\/svg>/g,'$1'+controllerMark);
 html=html.replace(/(<a\b[^>]*class="footer-word"[^>]*>)(?:<svg[\s\S]*?<\/svg>)?/g,'$1'+controllerMark);
 html=html.replace('</head>','<script src="/assets/next-level/preferences.js"></script><link rel="stylesheet" href="/assets/next-level/'+(previousConceptIds.includes(chosen)?'game-concepts-legacy.css':conceptIds.includes(chosen)?'game-concepts.css':chosen==='next-level'?'premium-themes.css':'premium-concepts.css')+'">'+(conceptIds.includes(chosen)&&path==='/'?'':'<link rel="stylesheet" href="/assets/next-level/mobile-width.css">')+'</head>');
 if(conceptIds.includes(chosen)&&path==='/'){
   // The new home compositions own their complete visual system.
   html=html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi,tag=>tag.includes('game-concepts.css')?tag:'')
     .replace(/<div class="gs-viewport-art"[^>]*>[\s\S]*?<\/div>/g,'');
 }
 if(previousConceptIds.includes(chosen))html=html.replace('</head>','<script src="/assets/next-level/game-concepts-legacy.js" defer></script></head>');
 if(conceptIds.includes(chosen))html=html.replace('</head>','<script src="/assets/next-level/game-concepts.js" defer></script></head>');
 html=applySiteMenu(localizeInterface(html,lang),siteMenu,path,lang);
 const year=new Date().getFullYear(),copyright=year<=2026?'© 2026':'© 2026–'+year;
 html=html.replace(/©(?:\s+\d{4}(?:\s*[–-]\s*\d{4})?)?\s+Gameshow · (?:Portal editorial de games|Video game editorial portal|Portal editorial de videojuegos)/g,label=>label.replace(/^©(?:\s+\d{4}(?:\s*[–-]\s*\d{4})?)?\s+Gameshow/,copyright+' Gameshow'));
 const localeLinks=locales.map(l=>{
   const q=new URLSearchParams(query);q.set('lang',l);
   return '<a hreflang="'+l+'" lang="'+l+'" aria-label="'+flagNames[l]+'" title="'+flagNames[l]+'" href="'+path+'?'+q.toString().replaceAll('&','&amp;')+'"'+(l===lang?' aria-current="true"':'')+'>'+flag(l)+'</a>';
 }).join('');

 if(lang!=='pt-BR'||themeIds.includes(requested)){
   html=html.replace(/href="(\/(?!\/)[^"#]*)"/g,(m,href)=>{
     const decoded=href.replaceAll('&amp;','&'),u=new URL(decoded,'https://gameshow.invalid');
     if(/^\/(?:redacao\/admin|api|assets|cms-media|wp-content)(\/|$)/.test(u.pathname)||/\.[a-z0-9]+$/i.test(u.pathname))return m;
     if(lang!=='pt-BR'&&!u.searchParams.has('lang'))u.searchParams.set('lang',lang);
     if(themeIds.includes(requested))u.searchParams.set('tema-preview',requested);
     return 'href="'+(u.pathname+u.search).replaceAll('&','&amp;')+'"';
   });
 }
 const languageLabel=lang==='en'?'Language':'Idioma';
 const selectedLocale=localeLinks.match(/<a\b(?=[^>]*aria-current="true")[^>]*>[\s\S]*?<\/a>/)?.[0]??localeLinks.slice(0,localeLinks.indexOf('</a>')+4);
 const selectedFlag=selectedLocale.replace(/^<a\b[^>]*>([\s\S]*)<\/a>$/,'$1');
 const languages=chosen==='next-level'
   ?'<details class="gs-language-picker"><summary aria-label="'+languageLabel+'">'+selectedFlag+'</summary><nav class="gs-language" aria-label="'+languageLabel+'">'+localeLinks.replace(selectedLocale,'')+'</nav></details>'
   :'<nav class="gs-language" aria-label="'+languageLabel+'">'+localeLinks+'</nav>';
 if(chosen==='next-level'){
   const controls='<div class="nl-head-controls">';
   html=html.includes(controls)?html.replace(controls,controls+languages)
     :html.includes('<!--gs-language-->')?html.replace('<!--gs-language-->',languages)
     :html.replace('</nav>','</nav>'+languages);
 } else {
   html=html.includes('<!--gs-language-->')?html.replace('<!--gs-language-->',languages):html.replace('</nav>','</nav>'+languages);
 }
 if(conceptIds.includes(chosen))html=html.replace('<!--gx-mobile-language-->',languages);
 // On narrow screens the language selector lives with the other menu actions.
 if(chosen==='next-level'){
   const menuLabel=lang==='en'?'Language':'Idioma';
   const mobileLanguages='<div class="gs-menu-language"><span>'+menuLabel+'</span><div class="gs-language" role="group" aria-label="'+menuLabel+'">'+localeLinks+'</div></div>';
   html=html.replace(/(<details\b[^>]*class="[^"]*\bgs-mobile-menu\b[^"]*"[^>]*>[\s\S]*?<\/nav>)(\s*<\/details>)/,
     (_,before,after)=>before.replace(/<\/nav>$/,mobileLanguages+'</nav>')+after);
 }

 // Keep search available in the header, with a normal form as a no-script fallback.
 const searchLabel=lang==='en'?'Search':lang==='es'?'Buscar':'Buscar';
 const searchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></svg>';
 html=html.replace(/<a\b([^>]*class="[^"]*\b(?:nl-search-link|iv-search|gx-search|gc-search)\b[^"]*"[^>]*)>[\s\S]*?<\/a>/g,()=>
   '<details class="gs-header-search"><summary aria-label="'+searchLabel+'">'+searchIcon+'</summary>'+
   '<div class="gs-header-search__panel"><form action="/busca/" method="get" role="search">'+
   '<label>'+searchLabel+'<input name="q" type="search" maxlength="120" autocomplete="off" placeholder="'+searchLabel+'"></label>'+
   '<input type="hidden" name="lang" value="'+lang+'">'+((chosen==='next-level'||conceptIds.includes(chosen))?renderToStaticMarkup(React.createElement(Action,{type:'submit',size:'sm'},searchLabel)):'<button type="submit">'+searchLabel+'</button>')+'</form>'+
   '<div class="gs-header-search__results" aria-live="polite"></div></div></details>');
 if(chosen==='next-level'){
   const themeButton='<button type="button" class="gs-theme-toggle gs-icon-button" data-theme-toggle aria-label="Alternar tema" aria-pressed="false"><svg class="gs-theme-icon-light" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg><svg class="gs-theme-icon-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 15.3A8.8 8.8 0 0 1 8.7 3.5a9 9 0 1 0 11.8 11.8Z"/></svg></button>';
   const controlStart=html.indexOf('<div class="gs-theme-desk"'),controlEnd=controlStart>=0?html.indexOf('</details>',controlStart):-1;
   if(controlStart>=0&&controlEnd>=0)html=html.slice(0,controlStart)+themeButton+html.slice(controlEnd+10);
   html=html.replace(/<details class="gs-header-search"><summary[^>]*>[\s\S]*?<\/summary>/,'<div class="gs-header-search">')
     .replace(/(<div class="gs-header-search__results"[\s\S]*?<\/div>)<\/div><\/details>/,'$1</div>');
   const searchMatch=html.match(/<div class="gs-header-search">[\s\S]*?<div class="gs-header-search__results"[\s\S]*?<\/div><\/div>/);
   if(searchMatch){
     html=html.replace(searchMatch[0],'');
     html=html.replace(/(<nav\b[^>]*class="[^"]*\bnl-desktop-nav\b[^"]*"[^>]*>[\s\S]*?)(<\/nav>)/,(_,nav,close)=>nav+searchMatch[0]+close);
   }
 }
 html=html.replace('</head>',(html.includes('href="/assets/next-level/portal-polish.css"')?'':'<link rel="stylesheet" href="/assets/next-level/portal-polish.css">')+'<script defer src="/assets/next-level/header-search.js"></script></head>');
 if(themeIds.includes(requested)){
   html=html.replace('</head>','<meta name="robots" content="noindex,nofollow"></head>');
   const name=themes.find(t=>t.id===requested)?.name??requested;
   const labels=lang==='en'?['Preview','Exit preview','Compare proposals']:lang==='es'?['Vista previa','Salir de la vista previa','Comparar propuestas']:['Prévia','Sair da prévia','Comparar propostas'];
   html=html.replace(/(<body\b[^>]*>)/,'$1<div class="gs-preview-banner">'+labels[0]+' · '+name+' <a href="/">'+labels[1]+'</a> <a href="/?comparar-layouts=1">'+labels[2]+'</a></div>');
 }
 if(chosen==='next-level'||conceptIds.includes(chosen)){
   html=normalizePageHeader(normalizePublicControls(html),path);
   html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/action-controls.css"><link rel="stylesheet" href="/assets/next-level/page-header.css">'+(chosen==='next-level'?'<link rel="stylesheet" href="/assets/next-level/light-presence.css">':'<link rel="stylesheet" href="/assets/next-level/concept-parity.css">')+'</head>');
 }
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/site-menu.css"><link rel="stylesheet" href="/assets/next-level/platform-tags.css"></head>');
 html=html.replace(/<a\b(?=[^>]*href="#topo")[^>]*>[\s\S]*?<\/a>/g,'');
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/back-to-top.css"><script defer src="/assets/next-level/back-to-top.js"></script></head>');
 if(chosen==='next-level')html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/component-unification.css"></head>');
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/content-card.css"></head>');
 if(chosen==='next-level'||conceptIds.includes(chosen))html=html.replace('</head>','<link rel="stylesheet" href="/assets/site-components-config.css"></head>');
 if(chosen==='next-level')html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/premium-refinement.css">'+
  (html.includes('href="/assets/next-level/hero-rail.css"')?'':'<link rel="stylesheet" href="/assets/next-level/hero-rail.css">')+'</head>');
 if(path==='/'&&chosen==='next-level')html=frameHomeCards(html);
 return html;
}


