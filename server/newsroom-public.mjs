import {selectHomeStories,homeSectionTitle,releaseGroups,coverFocus} from './premium-editorial.mjs';
import {ArticleTaxonomy} from '../design-system/platform-tag.mjs';
import {ContentCard} from '../design-system/content-card.mjs';
import {PublicationGroups, PublicationTime, publicationGroups} from '../design-system/publication-day.mjs';
import {PageHeader} from '../design-system/page-header.mjs';
import {ViewSwitch} from '../design-system/view-switch.mjs';
import {Breadcrumb} from '../design-system/navigation-tools.mjs';
import {renderEditorialDocument} from '../editor/render.mjs';
import {profilePath,profilePortraits,sortProfiles} from '../cms/preview-profiles.mjs';
import { CalendarPanel, ReleaseRow } from '../design-system/calendar.mjs';
import { ArticleImage, ArticleGallery, mediaLayoutFor, safeMediaPath } from '../design-system/article-media.mjs';
import React from 'react';
import { Action } from '../design-system/action.mjs';
import { Pagination, PaginationItem } from '../design-system/pagination.mjs';
import { Icon, Panel, SectionHeading, Score, Surface, Tag } from '../design-system/editorial-ui.mjs';
const h=React.createElement;
const validPortrait=p=>profilePortraits.has(p)||typeof p==='string'&&(/^\/assets\/next-level\/media\/critic-[a-z0-9-]+\.webp$/.test(p)||/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp|avif)$/.test(p));
export function profileCards(profiles,{detailed=false}={}){
 const active=profiles.filter(p=>p.payload?.active!==false);
 return h('div',{className:'ds-team-grid'+(detailed?' ds-team-directory':'')},...sortProfiles(active).map(p=>
  h(Surface,{key:p.slug,className:'ds-team-card'},h('a',{href:profilePath(p.slug)},
   validPortrait(p.payload.portrait)&&h('img',{src:p.payload.portrait,alt:'',loading:'lazy'}),
   h('div',null,h('b',null,p.payload.title),h('small',null,p.payload.specialty??''),detailed&&h('p',null,p.payload.description??''))))));
}
export const labels={news:'Notícias',review:'Reviews',analysis:'Análises',guide:'Guias',release:'Lançamentos',hardware:'Hardware',retro:'Retro Lab',special:'Especiais'};
export const factLabels={rumor:'Rumor',confirmed:'Confirmado',official:'Anúncio oficial',leak:'Vazamento',denied:'Desmentido',updated:'Atualizado',investigating:'Em apuração'};
const sectionTypes={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro','/especiais/':'special'};
const mediaPath=safeMediaPath;
// Original editorial artwork for news without a licensed photograph.
function NewsIllustration({article:a}) {
  const nintendo=/nintendo|switch/i.test(a.metadata?.game??a.title);
  const pass=/pass/i.test(a.metadata?.game??a.title);
  const accent=nintendo?'#ff5264':'#8bdc26';
  const shapes=pass
    ? [0,1,2].map(i=>h('rect',{key:i,x:112+i*29,y:45+i*15,width:105,height:73,rx:10,fill:i===2?accent:'#263c39',stroke:accent,strokeWidth:2}))
    : nintendo
      ? [0,1].map(i=>h('g',{key:i,transform:'translate('+(150+i*62)+' 37)'},h('rect',{width:49,height:105,rx:23,fill:accent}),h('circle',{cx:24,cy:29,r:10,fill:'#19243b'}),h('path',{d:'M16 65h16m-8-8v16',stroke:'#19243b',strokeWidth:5,strokeLinecap:'round'})))
      : h('g',{transform:'translate(119 43)'},h('path',{d:'M29 9h112c17 0 25 13 30 38l7 34c3 15-10 22-22 13l-30-22H44L15 94C2 103-10 95-6 81l7-34C6 22 13 9 29 9Z',fill:accent}),h('path',{d:'M28 32v24m-12-12h24',stroke:'#182838',strokeWidth:7,strokeLinecap:'round'}),h('circle',{cx:135,cy:37,r:6,fill:'#182838'}),h('circle',{cx:150,cy:50,r:6,fill:'#182838'}));
  return h('svg',{className:'news-illustration',viewBox:'0 0 360 180',role:'img','aria-label':'Ilustração editorial de '+(a.metadata?.game??'videogames'),preserveAspectRatio:'xMidYMid slice'},
    h('rect',{width:360,height:180,fill:nintendo?'#3b203c':'#172d35'}),
    ...Array.from({length:12},(_,i)=>h('path',{key:i,d:'M'+(i*36-110)+' 180l125-180',stroke:accent,strokeOpacity:.13,strokeWidth:12})),
    h('circle',{cx:180,cy:90,r:77,fill:'none',stroke:accent,strokeOpacity:.32,strokeWidth:2}),shapes);
}
function Card({article:a}) {
  return h(Surface,{className:'ds-card'},h('a',{className:'ds-card__link',href:'/materias/'+a.slug+'/'},
    h('div',{className:'ds-card__media'},mediaPath(a.media?.assetPath)?h('img',{src:a.media.assetPath,alt:a.media.alt??''}):a.content_type==='news'?h(NewsIllustration,{article:a}):h(Icon,{name:'book'})),
      h('div',{className:'ds-card__body'},h('h3',null,a.title),h('p',null,a.summary),h(ArticleTaxonomy,{article:a}),h(Tag,null,factLabels[a.fact_state]??''))));
}
function shell(...children){return h('main',{id:'conteudo',className:'editorial-home'},h('div',{className:'home-shell'},...children));}
export function newsroomHome(articles,curation,events,{releases=[],locale='pt-BR'}={}) {
  const cmsTitles=curation?.payload?.sectionTitles??{};
  const title=(key,fallback)=>homeSectionTitle(key,cmsTitles[key],fallback);
  const ranked=[...articles].sort((a,b)=>{
    const at=Date.parse(a.published_at??''),bt=Date.parse(b.published_at??'');
    return (Number.isFinite(bt)?bt:-Infinity)-(Number.isFinite(at)?at:-Infinity);
  });
  const {hero,rail:rest}=selectHomeStories(ranked);
  const used=new Set([hero,...rest].filter(Boolean).map(a=>a.slug)),remaining=ranked.filter(a=>!used.has(a.slug));
  const sectionPool=ranked.length>1?ranked:remaining;
  const art=a=>mediaPath(a?.media?.assetPath),href=a=>'/materias/'+a.slug+'/';
  const panel=(icon,title,link,...children)=>h(Panel,null,h(SectionHeading,{icon,title,href:link,linkText:'Ver todas'}),...children);
  const news=publicationGroups(remaining.filter(a=>a.content_type==='news')).flatMap(g=>g.articles).slice(0,8);
  const {future,past}=releaseGroups(releases);
  const releaseRows=future.length?future:past;
  const reviewPanel=(type,title,url)=>{
    const list=sectionPool.filter(a=>a.content_type===type).slice(0,1);
    return list.length?panel('star',title,url,h('div',{className:'home-reviews'},...list.map(a=>
      h(Surface,{className:'ds-review-card',key:a.slug},h('a',{className:'ds-review-card__link',href:href(a)},
        art(a)&&h('img',{src:art(a),alt:'',loading:'lazy'}),h('div',null,h('h3',null,a.title),h('small',null,(a.metadata?.platforms??[]).join(' · '))),
        Number.isFinite(a.metadata?.score)&&h(Score,{value:a.metadata.score})))))):null;
  };
  const feature=(type,icon,title,link)=>{
    const a=sectionPool.find(a=>a.content_type===type);
    return a?panel(icon,title,link,h(Surface,{className:'ds-feature-card'},art(a)&&h('img',{src:art(a),alt:a.media.alt??'',loading:'lazy'}),
      h('div',null,h('h3',null,h('a',{className:'ds-feature-card__link',href:href(a)},a.title)),h('p',null,a.summary)))):null;
  };
  const guides=sectionPool.filter(a=>a.content_type==='guide').slice(0,1);
  const emptyNews=panel('bolt',title('news','Últimas Notícias'),'/noticias/',h('p',{className:'gs-home-empty-state'},locale==='en'?'No news is available in this language.':locale==='es'?'No hay noticias disponibles en este idioma.':'Nenhuma notícia disponível neste idioma.'));
  const primary=[
    news.length?panel('bolt',title('news','Últimas Notícias'),'/noticias/',h('div',{className:'home-news-cards ds-publication-feed'},h(PublicationGroups,{articles:news,locale,renderArticle:a=>h(Card,{key:a.slug,article:a})}))):emptyNews,
    releaseRows.length?h(CalendarPanel,{releases:future.length?future:past,recentReleases:future.length?past:[],title:title('launches','Lançamentos'),limit:4,locale}):null].filter(Boolean);
  const extra=[reviewPanel('review',title('reviews','Reviews em Destaque'),'/reviews/'),reviewPanel('analysis',title('analysis','Análises'),'/analises/'),
    feature('retro','history',title('retro','Retro'),'/retro-lab/'),feature('hardware','chip',title('hardware','Hardware & Tecnologia'),'/hardware/'),
    guides.length?panel('book',title('guides','Guias'),'/guias/',h('div',{className:'home-news-cards home-guides-card'},...guides.map(a=>h(Card,{key:a.slug,article:a})))):null].filter(Boolean);
  return shell(
    hero&&h('section',{className:'home-lead','aria-label':'Destaques editoriais'},
      h('article',{className:'home-hero'},h('a',{className:'home-hero__link',href:href(hero)},art(hero)&&h('div',{className:'home-hero__art'},h('img',{src:art(hero),alt:'',fetchPriority:'high',decoding:'async'})),
        h('div',{className:'home-hero__copy'},h(Tag,null,labels[hero.content_type]),h('h1',null,hero.title),h('p',{className:'home-hero__subtitle'},hero.summary)))),
      rest.length>0&&h('aside',{className:'home-rail'},...rest.map(a=>h(Surface,{as:'a',className:'ds-rail-card',key:a.slug,href:href(a)},
        art(a)&&h('img',{src:art(a),alt:'',loading:'lazy'}),h('div',null,h(Tag,null,labels[a.content_type]),h('b',null,a.title)),h(Icon,{name:'arrow'}))))),
    !hero&&h(Panel,null,h('h1',null,'Gameshow'),h('p',null,locale==='en'?'No published stories.':locale==='es'?'No hay artículos publicados.':'Nenhuma matéria publicada.')),
    primary.length>0&&h('div',{className:'home-news-grid home-premium-primary'},
      primary[0],releaseRows.length>0&&h('div',{className:'home-premium-side'},primary.at(-1))),
    h('aside',{className:'home-ad','data-ad-slot':'home-banner','data-ad-placeholder':'true','aria-label':'Publicidade: espaço reservado para demonstração'},h('div',null,h('small',null,'Publicidade'),h('b',null,'Espaço reservado'))),
    extra.length>0&&h('div',{className:'home-feature-grid home-premium-extra'},...extra),
    events.length>0&&panel('calendar',title('events','Eventos'),'/eventos/',h('ul',null,...events.map(e=>h('li',{key:e.slug},h('a',{href:'/eventos/'+e.slug+'/'},e.payload.title))))));
}

export function ConsoleBadge({identity}) {
  if(!identity?.src)return null;
  return h('span',{className:'gs-console-identity',title:identity.credit||identity.name},
    h('img',{src:identity.src,alt:identity.name+' · logo',loading:'lazy'}));
}
function DirectoryAuthor({article:a}) {
  const profile=a.metadata?.profile;
  if(!profile||!/^[a-z0-9-]+$/.test(profile))return null;
  return h('a',{className:'gs-list-author',href:profilePath(profile)},
    validPortrait(a.profilePortrait)?h('img',{src:a.profilePortrait,alt:'',loading:'lazy'}):
      h('span',{className:'gs-list-initial','aria-hidden':true},(a.profileTitle??profile).slice(0,1).toUpperCase()),
    h('span',null,a.profileTitle??profile));
}
function DirectoryMedia({article:a}) {
  const href='/materias/'+a.slug+'/';
  const src=mediaPath(a.media?.assetPath),thumb=!src?a.thumbnail:null;
  return h('a',{className:'gs-directory-art'+(thumb?' gs-reference-art':''),href,'aria-label':'Ler '+a.title},
    src?h('img',{src,alt:a.media.alt??'',loading:'lazy',decoding:'async','data-cover-focus':coverFocus(a),'data-console-photo':a.media.assetType==='console-photo'?'true':undefined}):
    a.consoleIdentity?h(ConsoleBadge,{identity:a.consoleIdentity}):
    thumb?h('img',{src:thumb.path,alt:'',loading:'lazy',title:thumb.credit+' · '+thumb.license}):
    h('span',{className:'gs-directory-no-art'},h(Icon,{name:'book'}),h('small',null,'Sem capa')));
}
export function DirectoryRow({article:a,locale}) {
  const thumb=!a.media?a.thumbnail:null;
  return h('article',{className:'gs-directory-row'},
    h(DirectoryMedia,{article:a}),
    h('div',{className:'gs-directory-copy'},
      h('h2',null,h('a',{href:'/materias/'+a.slug+'/'},a.title)),
      h('div',{className:'gs-directory-brief'},
        h('div',{className:'gs-directory-byline-summary'},h(DirectoryAuthor,{article:a}),
          a.summary&&h('span',{className:'gs-directory-summary'},a.summary)),
        a.summary&&h('a',{className:'gs-directory-read',href:'/materias/'+a.slug+'/','aria-label':'Leia mais: '+a.title},'Leia mais',h(Icon,{name:'arrow'}))),
      thumb?.source?.startsWith('https://')&&h('small',{className:'gs-directory-credit'},'Imagem de referência · ',h('a',{href:thumb.source,target:'_blank',rel:'noopener noreferrer'},thumb.credit),' · ',thumb.license)));
}
function pageHref(path,page,size,locale){
 const query=new URLSearchParams({pagina:String(page),'por-pagina':String(size)});
 if(locale!=='pt-BR')query.set('lang',locale);
 return path+'?'+query.toString();
}
export function DirectoryPagination({path,pagination,locale='pt-BR',part='all'}) {
 if(!pagination)return null;
 const {total,page,size}=pagination,pages=Math.max(1,Math.ceil(total/size));
 const sizeForm=total>10&&h('div',{className:'gs-directory-page-size'},
   h('label',null,'Por página',h('select',{className:'gs-select-native',name:'por-pagina',defaultValue:String(size),'aria-label':'Quantidade de matérias por página','data-gs-select':'true'},[10,20,50].map(n=>h('option',{key:n,value:String(n)},String(n))))));
 const visiblePages=pages<=7?Array.from({length:pages},(_,i)=>i+1):[...new Set([1,page-1,page,page+1,pages].filter(n=>n>=1&&n<=pages))].sort((a,b)=>a-b);
 const pageNav=pages>1&&h(Pagination,{className:'gs-directory-pagination',label:'Paginação de matérias'},
   page>1&&h(PaginationItem,{href:pageHref(path,page-1,size,locale),label:'Página anterior'},'Anterior'),
   ...visiblePages.flatMap((n,i)=>[...(i&&n-visiblePages[i-1]>1?[h('span',{key:'ellipsis-'+n,'aria-hidden':true},'…')]:[]),h(PaginationItem,{key:n,href:n===page?undefined:pageHref(path,n,size,locale),current:n===page,label:'Página '+n},n)]),
   page<pages&&h(PaginationItem,{href:pageHref(path,page+1,size,locale),variant:'primary',label:'Próxima página'},'Próxima'));
 return part==='size'?sizeForm:part==='nav'?pageNav:h(React.Fragment,null,sizeForm,pageNav);
}
function institutionalText(value,prefix) {
 const parts=[];let cursor=0,index=0;
 for(const match of String(value).matchAll(/https:\/\/[^\s·]+/g)){
  const raw=match[0],url=raw.replace(/[.,;!?]+$/,'');
  if(match.index>cursor)parts.push(String(value).slice(cursor,match.index));
  if(url)parts.push(h('a',{key:prefix+'-'+index++,href:url,target:'_blank',rel:'noopener noreferrer'},url));
  if(raw.length>url.length)parts.push(raw.slice(url.length));
  cursor=match.index+raw.length;
 }
 if(cursor<String(value).length)parts.push(String(value).slice(cursor));
 return parts.length?parts:value;
}
export function newsroomInstitutionalPage(page,locale='pt-BR',slug='',records=[]) {
 const content=locale==='pt-BR'?page:page.localizations?.[locale];
 if(!content)return null;
 const localePage=record=>locale==='pt-BR'?record.payload:record.payload?.localizations?.[locale];
 const groupNames=locale==='en'
  ?[{title:'The portal',ids:['sobre','creditos','contato','publicidade']},{title:'Editorial practices',ids:['principios-editoriais','como-avaliamos','fontes-e-apuracao','correcoes']},{title:'Access and transparency',ids:['privacidade','termos-de-uso','acessibilidade']}]
  :locale==='es'
  ?[{title:'El portal',ids:['sobre','creditos','contato','publicidade']},{title:'Prácticas editoriales',ids:['principios-editoriais','como-avaliamos','fontes-e-apuracao','correcoes']},{title:'Acceso y transparencia',ids:['privacidade','termos-de-uso','acessibilidade']}]
  :[{title:'O portal',ids:['sobre','creditos','contato','publicidade']},{title:'Práticas editoriais',ids:['principios-editoriais','como-avaliamos','fontes-e-apuracao','correcoes']},{title:'Acesso e transparência',ids:['privacidade','termos-de-uso','acessibilidade']}];
 const available=new Map((Array.isArray(records)?records:[]).filter(r=>/^[a-z0-9-]+$/.test(r.slug??'')).map(r=>[r.slug,r]));
 const directory=slug==='sobre'&&available.size?h('nav',{className:'gs-institutional-directory','aria-label':locale==='en'?'Institutional pages':locale==='es'?'Páginas institucionales':'Páginas institucionais'},
  h('h2',null,locale==='en'?'Explore Gameshow':locale==='es'?'Explora Gameshow':'Explore o Gameshow'),
  ...groupNames.map((group,index)=>{
   const entries=group.ids.map(id=>available.get(id)).filter(record=>record&&localePage(record));
   return entries.length?h('section',{key:'group-'+index,className:'gs-institutional-directory-group'},
    h('h3',null,group.title),
    h('div',{className:'gs-institutional-directory-grid'},...entries.map(record=>{
     const copy=localePage(record),title=copy.title??record.payload.title,summary=copy.summary??'';
     return h('a',{key:record.slug,className:'gs-institutional-directory-card',href:'/'+record.slug+'/'},
      h('strong',null,title),summary?h('span',null,summary):null);
    }))):null;
  })):null;
 const returnLink=slug&&slug!=='sobre'?h('a',{className:'gs-institutional-home-link',href:'/sobre/'},
  locale==='en'?'All institutional pages':locale==='es'?'Páginas institucionales':'Todas as páginas institucionais'):null;
 return shell(h('section',{className:'gs-institutional-page','aria-label':content.title},
  h(PageHeader,{title:content.title,description:content.summary}),
  h('div',{className:'gs-institutional-sections'},...(content.sections??[]).map((section,index)=>
   h('section',{key:index,className:'gs-institutional-section','aria-labelledby':'institutional-section-'+index},
    h('h2',{id:'institutional-section-'+index},section.heading),
    ...(section.paragraphs??[]).map((paragraph,i)=>h('p',{key:'p'+i},institutionalText(paragraph,'p'+index+'-'+i))),
    (section.items??[]).length>0&&h('ul',null,...section.items.map((item,i)=>h('li',{key:'i'+i},institutionalText(item,'i'+index+'-'+i))))))),
  directory,returnLink));
}
export function newsroomSection(path,articles,locale='pt-BR',events=[],related=[],pagination=null) {
  const title=labels[sectionTypes[path]]??'Matérias';
  return h('main',{id:'conteudo',className:'editorial-home'},
    h('div',{className:'home-shell'},
      h('div',{className:'gs-directory-layout'},
        h('section',{className:'gs-directory-surface'},
          h(PageHeader,{className:'gs-directory-head',title,description:articles.length+' matérias publicadas'}),
        h('div',{className:'gs-directory-views'},
            h('div',{className:'gs-directory-toolbar'},h(ViewSwitch)),
            articles.length?h('div',{className:'gs-directory-rows ds-publication-feed'},h(PublicationGroups,{articles,locale,renderArticle:a=>h(DirectoryRow,{key:a.slug,article:a,locale})})):h('p',null,locale==='en'?'No published stories.':locale==='es'?'No hay artículos publicados.':'Nenhuma matéria publicada.'),
            h('div',{className:'gs-directory-page-controls'},h(DirectoryPagination,{path,pagination,locale,part:'size'}),h(DirectoryPagination,{path,pagination,locale,part:'nav'})),
            events.length>0&&h('section',{className:'gs-special-events'},h('h2',null,'Eventos'),h('ul',null,...events.map(e=>h('li',{key:e.slug},h('a',{href:'/eventos/'+e.slug+'/'},e.payload.title))))))),
        h(EditorialRail,{related,directory:true}))));
}
export function articleDates(a) {
  function date(value,label) {
    if(!value)return null;
    const raw=value instanceof Date?value.toISOString():String(value);
    const iso=/^\d{4}-\d\d-\d\d \d\d:/.test(raw)?raw.replace(' ','T')+'Z':raw;
    const d=new Date(iso);if(!Number.isFinite(d.getTime()))return null;
    return {label,iso:d.toISOString(),labelDate:new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(d)};
  }
  const published=date(a.published_at,'Publicado em'),updated=date(a.updated_at,'Atualizado em');
  const original=a.metadata?.editorialDate;
  return [original?{label:'Data original da fonte',iso:original+'T12:00:00Z',labelDate:original.split('-').reverse().join('/')}:null,
    published,updated&&published&&Date.parse(updated.iso)-Date.parse(published.iso)>1000?updated:null].filter(Boolean);
}
export function newsroomArticle(a,media=null,items=[],related=[],commerce={}) {
  const m=a.metadata??{};
  const cover=(m.media?items.find(v=>v.media===m.media)?.image:null)??media??null;
  const images=[...new Map([...(cover?[cover]:[]),...(items.map(v=>v.image))].filter(Boolean).map(i=>[i.assetPath,i])).values()];
  const layout=m.document?.content?.some(n=>n.type==='editorialBlock')?'inline':mediaLayoutFor(a.content_type,m.mediaLayout,images.length);
  const paragraphs=a.body.split('\n').filter(Boolean);
  const inline=new Map();
  if(layout==='inline'&&!m.document)items.filter(item=>!cover||item.image.assetPath!==cover.assetPath).forEach((item,i)=>{
    const after=Math.min(Math.max(0,item.after??Math.floor((i+1)*paragraphs.length/(items.length+1))-1),Math.max(0,paragraphs.length-1));
    inline.set(after,[...(inline.get(after)??[]),item.image]);
  });
  const section=Object.entries(sectionTypes).find(([,type])=>type===a.content_type)?.[0]??'/noticias/';
  const profile=typeof m.profile==='string'&&/^[a-z0-9-]+$/.test(m.profile)?m.profile:null;
  const header=h('header',{className:'ds-article-head'},
    h('div',{className:'ds-article-kickers'},h(Tag,{'data-content-type':a.content_type},labels[a.content_type]),h(Tag,null,factLabels[a.fact_state])),
    h('h1',null,a.title),a.languageFallback&&h('p',{role:'note'},'Original em português · Translation unavailable / Traducción no disponible'),h('p',{className:'gs-lede'},a.summary),
    h('div',{className:'gs-article-meta'},h('div',{className:'ds-article-dates'},...articleDates(a).map(d=>h('span',{key:d.label},d.label+' ',h('time',{dateTime:d.iso},d.labelDate)))),
    profile&&h('a',{className:'ds-article-author gs-author-card',href:profilePath(profile)},
      validPortrait(a.profilePortrait)?h('img',{src:a.profilePortrait,alt:'',width:40,height:40,loading:'lazy'}):
        h('span',{className:'gs-author-initial','aria-hidden':true},(a.profileTitle??profile).slice(0,1).toUpperCase()),
      h('span',null,a.profileTitle??profile))),
    h(ArticleTaxonomy,{article:a}));
  const sources=h('footer',null,h('h2',null,'Fontes e créditos'),h('ul',null,...(m.sources??[]).filter(s=>/^https:\/\//.test(s.url)).map(s=>
        h('li',{key:s.url},h('a',{href:s.url,target:'_blank',rel:'noopener noreferrer'},s.name)))));
  const document=m.document?renderEditorialDocument(m.document,new Map(items.filter(v=>v.media).map(v=>[v.media,v.image])),{omitImages:layout!=='inline',commerce}):null;
  const article=h('article',{className:'ve-article'},header,
    m.score!==null&&m.score!==undefined&&h(Score,{value:m.score}),
    a.consoleIdentity&&!images.length?h(ConsoleBadge,{identity:a.consoleIdentity}):
      layout==='gallery'?h(ArticleGallery,{images}):layout==='cover'&&images[0]?h(ArticleImage,{image:images[0],priority:true}):
      layout==='inline'&&cover?h(ArticleImage,{image:cover,priority:true}):null,
    document?h('div',{className:'entry-content'},document):h('div',{className:'entry-content'},...paragraphs.flatMap((s,i)=>[
      h('p',{key:'p'+i},s),...(inline.get(i)??[]).map((image,j)=>h(ArticleImage,{key:'i'+i+'-'+j,image}))
    ])),m.correction&&h('aside',null,h('h2',null,'Correção'),h('p',null,m.correction)),sources);
  const crumb=h('div',{className:'home-shell gs-crumb-shell'},h(Breadcrumb,{items:[{label:'Início',href:'/'},{label:labels[a.content_type]??'Matérias',href:section},{label:a.title}]}));
  const rail=h(EditorialRail,{related});
  return h('main',{id:'conteudo',className:'editorial-home'},crumb,
    h('div',{className:'home-shell'},h('div',{className:'reading-layout gs-article-layout'},
      h(Panel,{className:'gs-article-surface'},article),rail)));
}
export function EditorialRail({related=[],directory=false}){
  const categoryTone={news:'lime',review:'rose',analysis:'violet',guide:'teal',hardware:'gold',retro:'copper',release:'blue',special:'pink'};
  const categoryLabels={...labels,retro:'Retro'};
  return h('aside',{className:'gs-article-rail'+(directory?' gs-directory-rail':''),'aria-label':'Conteúdo complementar'},
    h(ContentCard,{title:'Leia também',className:'gs-rail-stories'},
      ...related.map(r=>h('a',{key:r.slug,href:'/materias/'+r.slug+'/',className:'gs-rail-story'},
        h('span',{className:'gs-rail-thumb'+(r.thumbnail?' gs-reference-art':''),'aria-hidden':true},
          mediaPath(r.media?.assetPath)?h('img',{src:r.media.assetPath,alt:'',loading:'lazy'}):
            r.consoleIdentity?h(ConsoleBadge,{identity:r.consoleIdentity}):
            r.thumbnail?h('img',{src:r.thumbnail.path,alt:'',loading:'lazy',title:r.thumbnail.title+' · '+r.thumbnail.credit+' · '+r.thumbnail.license}):
            h(Icon,{name:({news:'bolt',review:'star',analysis:'book',guide:'gamepad',hardware:'chip',retro:'lab',release:'calendar'})[r.content_type]??'book'})),
        h('span',{className:'gs-rail-copy'},h('span',{className:'ds-badge','data-tone':categoryTone[r.railSection??r.content_type]??'violet'},categoryLabels[r.railSection??r.content_type]??'Matéria'),h('b',null,r.title)))),
      related.some(r=>r.thumbnail?.source?.startsWith('https://'))&&h('details',{className:'gs-rail-credit'},
        h('summary',null,'Créditos das imagens de referência'),
        ...[...new Map(related.filter(r=>r.thumbnail?.source?.startsWith('https://')).map(r=>[r.thumbnail.path,r.thumbnail])).values()].map(t=>
      h('p',{key:t.path},h('a',{href:t.source,target:'_blank',rel:'noopener noreferrer'},t.title+' · '+t.credit),' · ',t.license))),
      related.length===0&&h('p',{className:'gs-rail-empty'},directory?'Confira as pautas recentes do portal.':'Mais matérias em breve.')),
    h(ContentCard,{title:'Explore por assunto',className:'gs-rail-topics'},
      h('nav',{'aria-label':'Assuntos'},...[
        ...Object.entries(sectionTypes).map(([href,type])=>[labels[type],href]),['Plataformas','/plataformas/']
      ].map(([name,href])=>h('a',{key:href,href},name)))),
    h('section',{className:'gs-rail-ad','data-ad-slot':'sidebar','data-ad-placeholder':'true','aria-label':'Publicidade: espaço reservado para demonstração'},
      h('span',null,'Publicidade'),h('strong',null,'Espaço reservado'),h('small',null,'Demonstração')));
}
export function newsroomRecord(kind,r,locale='pt-BR') {
  const p=r.payload;
  if(kind==='profile')return shell(h(Breadcrumb,{items:[{label:'Início',href:'/'},{label:'Redação',href:'/redacao/'},{label:p.title}]}),
    h('div',{className:'reading-layout gs-article-layout'},h(Panel,{className:'gs-article-surface gs-profile-surface'},
      h('div',{className:'ds-profile-intro'},validPortrait(p.portrait)&&h('img',{src:p.portrait,alt:''}),
        h('div',null,h('p',null,'Crítico editorial · '+(p.specialty??'Equipe editorial')),h('h1',null,p.title))),
      h('section',{className:'gs-profile-bio'},h('h2',null,'Perfil editorial'),h('p',null,p.description)),
      p.approach&&h('section',null,h('h2',null,'Como acompanha os jogos'),h('p',null,p.approach)),
      h('h2',null,'Matérias assinadas'),r.articles?.length?h('div',{className:'gs-profile-stories ds-publication-feed'},h(PublicationGroups,{articles:r.articles,locale,renderArticle:a=>h('article',{key:a.slug,className:'gs-profile-story'},
        h(DirectoryMedia,{article:a}),h('div',{className:'gs-profile-story-copy'},
         h('small',null,labels[a.content_type]??'Matéria',a.published_at&&' · ',h(PublicationTime,{value:a.published_at,locale})),h('h3',null,h('a',{href:'/materias/'+a.slug+'/'},a.title)),
         a.summary&&h('p',null,a.summary),h('a',{className:'gs-directory-read',href:'/materias/'+a.slug+'/'},'Leia mais ›')))})):h('p',null,'Nenhuma matéria vinculada.')),
      h(EditorialRail,{related:r.articles??[],directory:true})));
  return shell(h(Panel,null,h('p',null,kind==='event'?'Evento':kind==='release'?'Lançamento':kind),
    h('h1',null,p.title),p.startsAt&&h('p',null,new Date(p.startsAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})),
    p.date&&h('p',null,p.date),p.description&&h('p',null,p.description),
    p.history&&h('section',null,h('h2',null,'História'),h('p',null,String(p.history))),
    p.specifications&&h('section',null,h('h2',null,'Ficha técnica'),h('dl',null,...Object.entries(p.specifications).flatMap(([k,v])=>[h('dt',{key:k},k),h('dd',{key:k+'-value'},String(v))]))),
    Array.isArray(p.announcements)&&h('section',null,h('h2',null,'Anúncios'),h('ul',null,...p.announcements.filter(a=>typeof a==='string').map((a,i)=>h('li',{key:i},a)))),
    p.url&&/^https:\/\//.test(p.url)&&h('a',{href:p.url,rel:'noopener noreferrer'},'Link oficial')));
}
export function EditorialPage({children,related=[]}){
 return shell(h('div',{className:'reading-layout gs-article-layout'},h(Panel,{className:'gs-article-surface'},children),h(EditorialRail,{related})));
}
export function newsroomRecords(kind,records,heading=null,related=[]) {
  if(kind==='release')return h(EditorialPage,{related},h(PageHeader,{title:'Lançamentos'}),
    h('ul',{className:'ds-calendar-list ds-release-directory'},...records.map(r=>
      h('li',{key:r.slug},h(ReleaseRow,{record:r})))));
  if(kind==='profile')return h(EditorialPage,{related},h(PageHeader,{title:heading??'Equipe editorial'}),profileCards(records,{detailed:true}));
  const prefix=kind==='event'?'/eventos/':kind==='profile'?'/equipe/':'/plataformas/';
  return h(EditorialPage,{related},h(PageHeader,{title:heading??(kind==='event'?'Eventos':kind==='release'?'Lançamentos':kind==='profile'?'Equipe editorial':'Consoles')}),
    h('ul',null,...records.map(r=>h('li',{key:r.slug},kind==='release'?(r.payload.articleSlug?h('a',{href:'/materias/'+r.payload.articleSlug+'/'},r.payload.date+' · '+r.payload.title):r.payload.date+' · '+r.payload.title):
      h('a',{href:prefix+r.slug+'/'},r.payload.title)))));
}

