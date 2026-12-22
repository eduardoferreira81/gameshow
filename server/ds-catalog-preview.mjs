import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import catalog from '../wp-content/themes/gameshow/design-system/component-catalog.js';
import {Action} from '../design-system/action.mjs';
import {ContentCard} from '../design-system/content-card.mjs';
import {Surface,Tag,Icon,SectionHeading,Score,NavLink} from '../design-system/editorial-ui.mjs';
import {PageHeader} from '../design-system/page-header.mjs';
import {Breadcrumb,SharePanel} from '../design-system/navigation-tools.mjs';
import {CompanyBadge} from '../design-system/company-badge.mjs';
import {ViewSwitch} from '../design-system/view-switch.mjs';
import {PublicationDay} from '../design-system/publication-day.mjs';
const h=React.createElement;
const box=(cls,...children)=>h('div',{className:cls},...children);
const icon=name=>h(Icon,{name});
const action=(label,variant='primary')=>h(Action,{variant},label);
const title=t=>h('h3',null,t);
const text=t=>h('p',null,t);
const badge=maker=>h(CompanyBadge,{maker,year:2025,generation:'9ª geração'});
const heading=()=>h(SectionHeading,{icon:'calendar',title:'Calendário',href:'#preview',linkText:'Ver todos'});
const card=(cls,label)=>h(Surface,{className:cls},box('ds-card__body',title(label),text('Descrição do componente.')));
const art=()=>box('ds-card__media',icon('gamepad'));
function example(id){
 const variants={actionPrimary:'primary',actionSecondary:'secondary',actionAccent:'accent',actionOutline:'outline',actionNeutral:'neutral',actionDanger:'danger'};
 if(variants[id])return action(variants[id],variants[id]);
 switch(id){
  case 'cardSurface':return h(Surface,null,title('Card'),text('Superfície compartilhada.'));
  case 'icon':return box('ds-catalog-badges',icon('gamepad'),icon('calendar'),icon('book'));
  case 'contentIcon':return h('span',{className:'ds-section-icon'},icon('calendar'));
  case 'editorialTag':return h(Tag,{'data-content-type':'news'},'Notícias');
  case 'reviewTag':return h(Tag,{'data-content-type':'review'},'Reviews');
  case 'score':return h(Score,{value:8.5});
  case 'share':return h(SharePanel,{labels:['Compartilhar','WhatsApp','Telegram','Facebook','X','Copiar link','Compartilhar','Copiado']});
  case 'consolePhoto':return box('gs-console-photo',icon('gamepad'));
  case 'articleImage':return box('ds-article-image ds-catalog-gallery',icon('book'));
  case 'mobileNavigation':return box('gs-mobile-menu',h('nav',{className:'nl-nav'},h(NavLink,{href:'#preview',active:true},'Notícias'),h(NavLink,{href:'#preview'},'Guias')));
  case 'consoleCard':return h('a',{href:'#preview',className:'ds-console-showcase-card ds-interactive-card ds-unified-card ds-card-surface ds-card-surface--item'},
   h('span',{className:'console-catalog-image'},icon('gamepad')),h('b',{className:'gs-console-name'},'Console'),h('small',{className:'gs-console-maker'},badge('Nintendo')));
  case 'companyBadge':return box('ds-catalog-badges',badge('Nintendo'),badge('Sony'),badge('Microsoft'));
  case 'editorialCard':case 'articleCard':return h(Surface,{className:'ds-card'},h('div',{className:'ds-card__link'},art(),box('ds-card__body',h(Tag,{'data-content-type':'news'},'Notícias'),title('Título da matéria'),text('Resumo editorial.'))));
  case 'profileCard':return card('ds-team-card','Perfil editorial');
  case 'adCard':return box('gs-rail-ad',text('Publicidade'),h('b',null,'Espaço publicitário'));
  case 'contentCard':return box('ds-catalog-content-examples',
   h(ContentCard,{title:'Leia também',icon:h('span',{className:'ds-section-icon'},icon('book'))},text('Título de matéria relacionada')),
   h(ContentCard,{title:'Explore por assunto',icon:h('span',{className:'ds-section-icon'},icon('layers'))},h('nav',null,h('a',{href:'#preview'},'Notícias'),h('a',{href:'#preview'},'Reviews'))));
  case 'relatedCard':case 'topicsCard':
   return h(ContentCard,{title:id==='relatedCard'?'Leia também':id==='topicsCard'?'Explore por assunto':'Card de conteúdo',icon:h('span',{className:'ds-section-icon'},icon('book'))},
    id==='topicsCard'?box('ds-content-card__body',h('nav',null,h('a',{href:'#preview'},'Notícias'),h('a',{href:'#preview'},'Reviews'))):text('Conteúdo do card.'));
  case 'topicLink':return h('a',{href:'#preview',className:'ds-tag'},'Notícias');
  case 'navigation':return h('nav',{className:'nl-nav'},h(NavLink,{href:'#preview',active:true},'Notícias'),h(NavLink,{href:'#preview'},'Guias'));
  case 'action':return box('ds-catalog-badges',...['primary','secondary','accent','outline','neutral','danger'].map(v=>h(Action,{key:v,variant:v},v)));
  case 'viewSwitch':return h(ViewSwitch,{prefix:'catalog'});
  case 'filter':return box('console-toolbar',action('Mesa'),action('Portáteis','outline'));
  case 'pageHeader':return h(PageHeader,{title:'Plataformas'});
  case 'publicationDay':return h(PublicationDay,{day:'2026-12-22'});
  case 'input':return h('label',{className:'gs-console-filter'},'Buscar ',h('input',{placeholder:'Pesquisar'}));
  case 'footer':return h('footer',{className:'gs-site-footer'},'Gameshow · Notícias · Guias');
  case 'breadcrumb':return h(Breadcrumb,{items:[{label:'Início',href:'#preview'},{label:'Notícias',href:'#preview'},{label:'Matéria'}]});
  case 'featureCard':return card('ds-feature-card','Destaque editorial');
  case 'hero':return h('article',{className:'home-hero'},box('home-hero__copy',h('span',{className:'home-hero__eyebrow'},'Em destaque'),title('Título em destaque')));
  case 'reviewCard':return card('ds-review-card','Review');
  case 'releaseCard':case 'calendarItem':return h('div',{className:'ds-calendar-release'},h('time',null,h('b',null,'23'),h('small',null,'ABR 2027')),box('ds-calendar-release__copy',h('b',null,'Lançamento'),text('Plataformas')));
  case 'dateBadge':return h('time',{className:'ds-catalog-date'},h('b',null,'23'),h('small',null,'ABR 2027'));
  case 'consolePanel':return box('console-facts-card',title('Ficha técnica'),text('Especificações'));
  case 'gallery':return box('article-gallery',box('ds-catalog-gallery',icon('gamepad'),icon('gamepad')));
  case 'galleryButton':return box('article-gallery',h('button',{type:'button','aria-label':'Anterior'},'‹'),h('button',{type:'button','aria-label':'Próxima'},'›'));
  case 'search':return h('div',{className:'gs-header-search__panel'},h('input',{placeholder:'Buscar'}),action('Buscar'));
  case 'menu':return h('details',{className:'gs-mobile-menu',open:true},h('summary',null,'Menu'),h('nav',null,'Notícias · Guias'));
  case 'select':return h('select',{className:'gs-select-native'},h('option',null,'Selecionar'));
  case 'tag':return box('ds-catalog-badges',h(Tag,{'data-content-type':'news'},'Notícias'),h(Tag,{'data-content-type':'review'},'Reviews'));
  case 'pagination':return h('nav',{className:'gs-pagination'},action('Anterior','outline'),action('Próxima'));
  case 'panel':return box('ds-panel',heading(),text('Conteúdo do painel.'));
  case 'table':case 'tableRow':return h('div',{className:'entry-content'},h('table',null,h('tbody',null,h('tr',null,h('th',null,'Campo'),h('td',null,'Valor')))));
  case 'link':return h('a',{className:'gs-editorial-link',href:'#preview'},'Link editorial');
  case 'calendar':return box('ds-calendar',heading(),text('Lançamentos'));
  case 'articleHeader':return box('ds-article-kickers',h(Tag,null,'Notícias'),h(Tag,null,'Análise'));
  case 'profile':return box('ds-profile-intro',title('Perfil editorial'),text('Biografia'));
  case 'toolbar':return box('console-toolbar',action('Mesa'),action('Portáteis','outline'));
  case 'sectionHeading':return heading();
  case 'contentHeading':return h('header',{className:'ds-content-card__header'},icon('book'),h('h2',null,'Leia também'));
  case 'railCard':case 'railItem':return card('ds-rail-card gs-rail-card','Destaque lateral');
  case 'consoleName':return h('b',{className:'gs-console-name'},'Nome do console');
  case 'textLink':return h('a',{className:'ds-text-link',href:'#preview'},'Ver todas',icon('arrow'));
  case 'formLabel':return h('label',{className:'nr-field'},'Título',h('input',{placeholder:'Informe o título'}));
  case 'galleryImage':return box('article-gallery',box('ds-catalog-gallery',icon('gamepad')));
  case 'breadcrumbCurrent':return h(Breadcrumb,{items:[{label:'Início',href:'#preview'},{label:'Página atual'}]});
  case 'header':return h('header',{className:'gs-mast nl-brand-zone'},h('nav',{className:'nl-nav'},h(NavLink,{href:'#preview',active:true},'Notícias'),h(NavLink,{href:'#preview'},'Guias')));
  default:return null;
 }
}
export function catalogPreview({component,mode='light',gallery=false}={}){
 if(!gallery&&!Object.hasOwn(catalog.components,component??''))return null;
 const entries=gallery?Object.entries(catalog.components):[[component,catalog.components[component]]];
 const items=entries.map(([id,[name]])=>h('section',{key:id,className:'ds-catalog-tile'},
   gallery&&h('button',{type:'button','data-component':id,className:'ds-catalog-select'},name),
   h('div',{className:'ds-catalog-example','data-example':id},example(id))));
 const html=renderToStaticMarkup(h('main',{id:'preview',className:gallery?'ds-catalog-grid':'ds-catalog-single'},...items));
 return '<!doctype html><html lang="pt-BR" data-direction="next-level" data-gs-theme="next-level" data-theme="'+(mode==='dark'?'dark':'light')+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/full-preview.css?route=%2F"><link rel="stylesheet" href="/assets/full-preview.css?route=%2Fconsoles%2F"><link rel="stylesheet" href="/assets/next-level/view-switch.css"><link rel="stylesheet" href="/assets/next-level/article-gallery.css"><link rel="stylesheet" href="/assets/next-level/premium-themes.css"><link rel="stylesheet" href="/assets/next-level/portal-polish.css"><link rel="stylesheet" href="/assets/next-level/action-controls.css"><link rel="stylesheet" href="/assets/next-level/page-header.css"><link rel="stylesheet" href="/assets/next-level/light-presence.css"><link rel="stylesheet" href="/assets/next-level/component-unification.css"><link rel="stylesheet" href="/assets/next-level/content-card.css"><link rel="stylesheet" href="/assets/next-level/ds-catalog-preview.css"><link rel="stylesheet" href="/assets/site-components-config.css"><style id="draft-style"></style></head><body class="gs-v2 gs-v3 ve-foundations">'+html+'</body></html>';
}
