import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PublicationDay,PublicationMonth,publicationGroups} from '../design-system/publication-day.mjs';
import consoleNavigation from '../catalog/console-navigation.cjs';
import { htmlToDOM } from 'html-react-parser';
import render from 'dom-serializer';
import { Icon, Panel, Score, SectionHeading, Skeleton } from '../design-system/editorial-ui.mjs';
import { ReleaseFeatureCard } from '../design-system/calendar.mjs';
import { releaseDisplayTitle, releaseDetails, releaseNotes } from '../design-system/release-title.mjs';
import { safeMediaPath } from '../design-system/article-media.mjs';
import { Tag, tagFamily } from '../design-system/platform-tag.mjs';
import viewSwitch from '../wp-content/themes/gameshow/design-system/view-switch.js';
import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import { selectHomeStories, homeSectionTitle, releaseGroups,displayHeadline,coverFocus,isSpecialFeature } from './premium-editorial.mjs';
const consoleImage=value=>safeMediaPath(value);

const parse=s=>htmlToDOM(s,{lowerCaseAttributeNames:false});
const cls=(n,c)=>(n.attribs?.class??'').split(/\s+/).includes(c);
function all(n,test){const out=[];function visit(x){if(test(x))out.push(x);for(const c of x.children??[])visit(c)}visit(n);return out}
const by=(n,c)=>all(n,x=>cls(x,c))[0];
const tag=(n,t)=>all(n,x=>x.name===t)[0];
const copy=n=>parse(render(n))[0];
const set=(n,s)=>{if(n)n.children=[{type:'text',data:String(s??'')}]};
const setSectionIcon=(n,name)=>{if(n)replaceChildren(by(n,'ds-section-icon'),parse(renderToStaticMarkup(React.createElement(Icon,{name}))));};
const replaceChildren=(n,children)=>{if(n)n.children=children};
function companyMeta(n,maker,extra,tagSettings=[]){
 if(!n)return;
 const meta=Array.isArray(extra)?extra.filter(Boolean).join(' · '):extra;
 const style=maker?platformTags.style('',{maker},tagSettings):undefined;
 const badge=maker?parse(renderToStaticMarkup(React.createElement(Tag,{label:String(maker),color:tagFamily(String(maker).toLowerCase(),style),fill:'gradient',tagStyle:style})))[0]:null;
 const year=meta?parse(renderToStaticMarkup(React.createElement(Tag,{label:String(meta),color:'default',fill:'gradient'})))[0]:null;
 n.children=[badge,year].filter(Boolean);
}

const attr=(n,k,v)=>{if(n){n.attribs??={};if(v==null)delete n.attribs[k];else n.attribs[k]=String(v)}};
const articleHref=a=>'/materias/'+a.slug+'/';
const labels={news:'Notícias',review:'Reviews',analysis:'Análises',guide:'Guias',release:'Lançamentos',hardware:'Hardware',retro:'Retro Lab'};
const validSlug=s=>typeof s==='string'&&/^[a-z0-9-]+$/.test(s);
function media(a){return safeMediaPath(a?.media?.assetPath)}
function image(n,a,originalHref){
  const img=tag(n,'img'),src=media(a);
  if(!img&&!by(n,'ds-card__media')&&!by(n,'home-hero__art'))return;
  if(src){
    if(img){attr(img,'src',src);attr(img,'alt',a.media.alt??'')}
    else {const target=by(n,'ds-card__media')??by(n,'home-hero__art')??n;
      replaceChildren(target,parse('<img alt="" loading="lazy">'));attr(tag(target,'img'),'src',src);attr(tag(target,'img'),'alt',a.media.alt??'')}
  } else if(img||by(n,'home-hero__art')||by(n,'ds-card__media')){
    if(cls(n,'ds-rail-card')){attr(img,'src',null);attr(img,'hidden','')}
    else if(by(n,'home-hero__art')){replaceChildren(by(n,'home-hero__art'),[])}
    else if(by(n,'ds-card__media')){replaceChildren(by(n,'ds-card__media'),parse('<span class="ds-card__placeholder" aria-hidden="true"><svg class="ds-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"></path></svg></span>'))}
    else {attr(img,'src',null);attr(img,'hidden','')}
  }
}
function bindArticle(n,a,kind){
  const link=n.name==='a'?n:tag(n,'a'),original=link?.attribs?.href;
  attr(link,'href',articleHref(a));
  // The visible card text supplies its accessible name; never override it with a different headline.
  attr(link,'aria-label',null);
  const title=tag(n,'h1')??tag(n,'h3')??tag(n,'b');set(title,displayHeadline(a));attr(link,'title',a.title);
  const p=tag(n,'p');if(p)set(p,a.summary);
  const label=by(n,'ds-tag');if(label){set(label,labels[a.content_type]??'Matéria');attr(label,'data-content-type',a.content_type)}
  if(kind==='hero'){
    const removeActions=x=>{if(x.children){x.children=x.children.filter(c=>!cls(c,'ds-actions')&&!cls(c,'ds-action'));x.children.forEach(removeActions)}};
    removeActions(n);
  }
  if(kind==='review'){
    const small=tag(n,'small');set(small,(a.metadata?.platforms??[]).join(' · '));
    const body=tag(link,'div');
    if(body&&typeof a.summary==='string'&&a.summary.trim()){
      let summary=tag(body,'p');
      if(!summary){summary=parse('<p class="ds-card__summary"></p>')[0];const smallIndex=small?body.children.indexOf(small):-1;body.children.splice(smallIndex<0?body.children.length:smallIndex,0,summary)}
      set(summary,a.summary);
    }
    if(Number.isFinite(a.metadata?.score))link.children.push(...parse(renderToStaticMarkup(React.createElement(Score,{value:a.metadata.score}))));

  }
  if(kind==='feature'){
    const action=by(n,'ds-action'),heading=tag(n,'h3');
    if(heading){
      const remove=x=>{if(x.children){x.children=x.children.filter(c=>c!==action);x.children.forEach(remove)}};
      if(action)remove(n);
      heading.children=parse(renderToStaticMarkup(React.createElement('a',{className:'ds-feature-card__link',href:articleHref(a)},a.title)));
      attr(n,'data-card-destination',null);
    }
  }
  if(kind==='feature'&&!tag(n,'img')&&media(a))n.children.unshift(...parse('<img alt="" loading="lazy">'));
  image(n,a,original);
  const cover=tag(n,'img');
  if(media(a)&&cover){
    attr(cover,'data-cover-focus',coverFocus(a));if(a.media?.assetType==='console-photo')attr(cover,'data-console-photo','true');else attr(cover,'data-console-photo',null);attr(cover,'loading',kind==='hero'||kind==='rail'?'eager':'lazy');attr(cover,'decoding','async');
    if(kind==='hero')attr(cover,'fetchpriority','high');
    if(Number.isInteger(a.media.width)&&Number.isInteger(a.media.height)){
      attr(cover,'width',a.media.width);attr(cover,'height',a.media.height);
    }
  }
  return n;
}
function compactHeroCard(n){
  if(!n)return;
  attr(n,'class',(n.attribs.class+' home-hero home-hero--compact home-hero__link').trim());
  const img=tag(n,'img'),copy=tag(n,'div');
  n.children=(n.children??[]).filter(child=>!cls(child,'card-arrow')&&child!==img);
  if(img){const art=parse('<div class="home-hero__art"></div>')[0];art.children=[img];n.children.unshift(art);}
  if(copy){attr(copy,'class','home-hero__copy');const badge=by(copy,'ds-tag'),title=tag(copy,'b');
    if(badge)attr(badge,'class','ds-badge');if(title)title.name='h2';}
}
function panel(root,title){
 const names=[title,...(title==='Análises'?['Análises em Destaque']:[]),...(title==='Guias'?['Guias em Destaque']:[])];
 return all(root,n=>n.name==='section'&&cls(n,'ds-panel')).find(n=>{
  const head=by(n,'ds-section-heading'),h=head&&tag(head,'h2'),text=h&&all(h,x=>x.type==='text').map(x=>x.data).join('');
  return text&&names.some(name=>text.includes(name));
 });
}
// Two rows total, with publication dates kept together and latest stories first.
export function homePublicationGroups(articles){
 let remainingRows=2;
 const result=[];
 for(const group of publicationGroups(articles)){
  if(!remainingRows)break;
  const count=group.articles.length, sizes=remainingRows===2&&count>=4
   ?(count===4?[2,2]:count===5?[2,3]:[3,3]):[Math.min(count,3)];
  let offset=0;const rows=[];
  for(const size of sizes.slice(0,remainingRows)){rows.push(group.articles.slice(offset,offset+size));offset+=size;}
  remainingRows-=rows.length;result.push({day:group.day,rows});
 }
 return result;
}
function cards(container,selector,items,bind,{chronological=false,homeRows=false,locale='pt-BR'}={}){
  if(!container)return;
  const samples=all(container,n=>cls(n,selector));
  if(!samples.length)return;
  const links=new Map(samples.map(n=>[(n.name==='a'?n:tag(n,'a'))?.attribs?.href,n]));
  const card=a=>bind(copy(links.get(articleHref(a))??samples[0]),a);
  const valid=items.filter(a=>validSlug(a.slug));
  if(homeRows){
    attr(container,'class',container.attribs.class+' ds-publication-feed gs-home-story-feed');
    replaceChildren(container,homePublicationGroups(valid).map(({day,rows})=>{
      const group=parse('<div class="ds-publication-group"></div>')[0];
      if(day)group.children.push(...parse(renderToStaticMarkup(React.createElement(PublicationDay,{day,locale}))));
      for(const row of rows){const n=parse('<div class="ds-publication-items gs-home-story-row"></div>')[0];attr(n,'data-count',row.length);replaceChildren(n,row.map(card));group.children.push(n);}
      return group;
    }));
  }else if(chronological){
    attr(container,'class',container.attribs.class+' ds-publication-feed');
    replaceChildren(container,publicationGroups(valid).map(({day,articles})=>{
      const group=parse('<div class="ds-publication-group"><div class="ds-publication-items"></div></div>')[0];
      replaceChildren(by(group,'ds-publication-items'),articles.map(card));
      if(day)group.children.unshift(...parse(renderToStaticMarkup(React.createElement(PublicationDay,{day,locale}))));
      return group;
    }));
  }else replaceChildren(container,valid.map(card));
}
export function approvedHome(body,{articles=[],curation=null,releases=[],consoles=[],events=[],locale='pt-BR',now=new Date()}={}){
 const root=parse(body).find(n=>n.name==='main');
 if(!root)throw Error('Prévia sem conteúdo principal.');
 const cmsTitles=curation?.payload?.sectionTitles??{};
 const title=(key,fallback)=>homeSectionTitle(key,cmsTitles[key],fallback);
 const ranked=articles.filter(a=>validSlug(a.slug)).sort((a,b)=>{
   const at=Date.parse(a.published_at??''),bt=Date.parse(b.published_at??'');
   return (Number.isFinite(bt)?bt:-Infinity)-(Number.isFinite(at)?at:-Infinity);
 });
 const {hero:heroArticle,rail:railArticles}=selectHomeStories(ranked);
 const used=new Set([heroArticle,...railArticles].filter(Boolean).map(a=>a.slug));
 const remaining=ranked.filter(a=>!used.has(a.slug));
 const sectionPool=ranked.length>1?ranked:remaining;
 const lead=by(root,'home-lead'),hero=by(root,'home-hero__link'),rail=by(root,'home-rail');
 if(ranked.length){
   bindArticle(hero,heroArticle,'hero');
   cards(rail,'ds-rail-card',railArticles,(n,a)=>bindArticle(n,a,'rail'));
   for(const card of all(rail,n=>n.name==='a'&&cls(n,'ds-rail-card')))compactHeroCard(card);
 } else if(lead){
   const emptyStoryMessage=locale==='en'?'No published stories.':locale==='es'?'No hay artículos publicados.':'Nenhuma matéria publicada.';
   const emptyHero=React.createElement(Panel,{className:'home-empty-hero home-content-card'},
     React.createElement(SectionHeading,{icon:'gamepad',title:locale==='en'?'Featured story':locale==='es'?'Destacado':'Destaque'}),
     React.createElement('div',{className:'home-empty-hero__body'},
       React.createElement(Skeleton,{variant:'media',animate:false,className:'home-empty-hero__art'}),
       React.createElement('div',{className:'home-empty-hero__copy'},
         React.createElement(Skeleton,{variant:'line',animate:false,className:'home-empty-hero__title'}),
         React.createElement(Skeleton,{variant:'line',animate:false,className:'home-empty-hero__summary'}),
         React.createElement('p',{role:'status'},emptyStoryMessage))));
   const emptyRail=React.createElement('div',{className:'home-rail home-empty-rail','aria-hidden':'true'},
     Array.from({length:3},(_,index)=>React.createElement('div',{className:'ds-rail-card home-empty-rail__card',key:index},
       React.createElement('div',{className:'home-empty-rail__media'},React.createElement(Skeleton,{variant:'media',animate:false})),
       React.createElement('div',{className:'home-empty-rail__copy'},
         React.createElement(Skeleton,{variant:'line',animate:false,className:'home-empty-rail__line'}),
         React.createElement(Skeleton,{variant:'line',animate:false,className:'home-empty-rail__line home-empty-rail__line--short'})))));
   replaceChildren(lead,parse(renderToStaticMarkup(React.createElement(React.Fragment,null,emptyHero,emptyRail))));
 }
 const news=panel(root,title('news','Últimas Notícias')),reviews=panel(root,title('analysis','Análises')),guides=all(root,n=>n.name==='section'&&cls(n,'home-guides'))[0];
 const cardFeedSample=by(news??{},'home-news-cards')?copy(by(news,'home-news-cards')):null;
 cards(by(news??{},'home-news-cards'),'ds-card',remaining.filter(a=>a.content_type==='news'),(n,a)=>bindArticle(n,a,'card'),{homeRows:true,locale});
 const scored=sectionPool.filter(a=>a.content_type==='review');
 const reviewItems=scored.length?scored:sectionPool.filter(a=>a.content_type==='analysis');
 const analysisItems=sectionPool.filter(a=>a.content_type==='analysis');
 const analysisPanel=scored.length&&analysisItems.length&&reviews?copy(reviews):null;
 cards(by(reviews??{},'home-reviews'),'ds-review-card',reviewItems,(n,a)=>bindArticle(n,a,'review'),{homeRows:true,locale});
 if(!reviewItems.length&&reviews)replaceChildren(by(reviews,'home-reviews'),parse('<p class="gs-home-empty-state">'+(locale==='en'?'No analysis or review stories are available in this language.':locale==='es'?'No hay análisis ni reseñas disponibles en este idioma.':'Nenhuma análise ou review disponível neste idioma.')+'</p>'));
 if(analysisPanel){setSectionIcon(analysisPanel,'book');cards(by(analysisPanel,'home-reviews'),'ds-review-card',analysisItems,(n,a)=>bindArticle(n,a,'review'),{homeRows:true,locale});if(!analysisItems.length)replaceChildren(by(analysisPanel,'home-reviews'),parse('<p class="gs-home-empty-state">'+(locale==='en'?'No analysis stories are available in this language.':locale==='es'?'No hay análisis disponibles en este idioma.':'Nenhuma análise disponível neste idioma.')+'</p>'));}
 if(scored.length){set(tag(reviews,'h2'),'Reviews');setSectionIcon(reviews,'star');attr(by(reviews,'ds-text-link'),'href','/reviews/')}
 else if(reviews){set(tag(reviews,'h2'),title('analysis','Análises'));setSectionIcon(reviews,'book');}
  if(guides)set(tag(guides,'h2'),title('guides','Guias'));
  cards(by(guides??{},'home-news-cards'),'ds-card',sectionPool.filter(a=>a.content_type==='guide'),(n,a)=>bindArticle(n,a,'card'),{homeRows:true,locale});
 const filledGuides=by(guides??{},'home-news-cards')?.children?.length;
  if(!filledGuides&&guides)replaceChildren(by(guides,'home-news-cards'),parse('<p class="gs-home-empty-state">'+(locale==='en'?'No guide stories are available in this language.':locale==='es'?'No hay guías disponibles en este idioma.':'Nenhuma matéria de guia disponível neste idioma.')+'</p>'));
 const retro=panel(root,title('retro','Retro')),feature=by(retro??{},'ds-feature-card'),retroItems=sectionPool.filter(a=>a.content_type==='retro'),r=retroItems[0];
 if(retro){set(tag(retro,'h2'),title('retro','Retro'));setSectionIcon(retro,'history');}
 const hardwareItems=sectionPool.filter(a=>a.content_type==='hardware'),hardware=hardwareItems[0],hardwarePanel=retro?copy(retro):null;
 if(hardwarePanel){
   set(tag(hardwarePanel,'h2'),title('hardware','Hardware'));setSectionIcon(hardwarePanel,'chip');attr(by(hardwarePanel,'ds-text-link'),'href','/hardware/');
   const hw=by(hardwarePanel,'ds-feature-card');
   if(hw&&cardFeedSample&&hardwareItems.length){const sample=copy(cardFeedSample);attr(hw,'class','home-news-cards gs-home-hardware-feed');replaceChildren(hw,sample.children);cards(hw,'ds-card',hardwareItems,(n,a)=>bindArticle(n,a,'card'),{homeRows:true,locale});}
   else if(hw)replaceChildren(hw,parse('<p class="gs-home-empty-state">'+(locale==='en'?'No hardware stories are available in this language.':locale==='es'?'No hay historias de hardware disponibles en este idioma.':'Nenhuma matéria de hardware disponível neste idioma.')+'</p>'));
 }

 if(feature&&cardFeedSample&&retroItems.length){attr(feature,'class','home-news-cards gs-home-retro-feed');replaceChildren(feature,cardFeedSample.children);cards(feature,'ds-card',retroItems,(n,a)=>bindArticle(n,a,'card'),{homeRows:true,locale});}
 else if(feature)replaceChildren(feature,parse('<p class="gs-home-empty-state">'+(locale==='en'?'No Retro Lab stories are available in this language.':locale==='es'?'No hay historias de Retro Lab disponibles en este idioma.':'Nenhuma matéria do Retro Lab disponível neste idioma.')+'</p>'));

 const {future,past}=releaseGroups(releases,now);
 const calendar=by(root,'ds-calendar-list');
 if(calendar){
   const sample=tag(calendar,'li');
   const makeReleaseRow=(r,released=false)=>{
     const n=copy(sample),p=r.payload,d=new Date(p.date+'T12:00:00Z'),a=tag(n,'a'),t=tag(n,'time');
     attr(t,'class','ds-date-badge');attr(t,'dateTime',null);attr(t,'datetime',p.date);set(tag(t,'b'),p.date.slice(8));set(tag(t,'small'),new Intl.DateTimeFormat(locale,{month:'short',timeZone:'UTC'}).format(d).replace('.','').toUpperCase()+' '+p.date.slice(0,4));
     const c=by(n,'home-release-copy');set(tag(c,'b'),releaseDisplayTitle(p));
     c.children=c.children.filter(x=>x.name!=='small');
     if(released)c.children.push(...parse(renderToStaticMarkup(React.createElement('small',{className:'gs-home-release-status'},locale==='en'?'Released':locale==='es'?'Lanzado':'Lançado'))));
     for(const note of releaseNotes(p,locale))c.children.push(...parse(renderToStaticMarkup(React.createElement('small',{className:'gs-release-note'},note))));
     if(a){
       attr(a,'class',(a.attribs.class??'ds-home-release-compact')+(released?' ds-home-release-compact--released':''));
       a.children=a.children.filter(x=>!cls(x,'card-arrow')&&!cls(x,'home-release-art'));
       const src=consoleImage(p.coverPath);
       const art=parse(renderToStaticMarkup(React.createElement('span',{className:'home-release-art'+(src?'':' home-release-art--placeholder'),'aria-hidden':'true'},
         src?React.createElement('img',{src,alt:'',loading:'lazy',decoding:'async'}):React.createElement(Icon,{name:'gamepad'}))))[0];
       const index=a.children.indexOf(c);a.children.splice(index<0?a.children.length:index,0,art);
     }
     attr(a,'href',validSlug(p.gameSlug)?'/jogos/'+p.gameSlug+'/':validSlug(p.articleSlug)?'/materias/'+p.articleSlug+'/':'/lancamentos/');
     attr(a,'title',releaseDetails(p));
     return n;
   };
   const upcomingRows=future.slice(0,4);
   const visibleReleases=upcomingRows.length?upcomingRows:past.slice(0,2);
   attr(calendar,'data-home-release-count',visibleReleases.length||null);
   if(sample)replaceChildren(calendar,visibleReleases.map(r=>makeReleaseRow(r,!upcomingRows.length)));
   const noRelease=locale==='en'?'No launches scheduled.':locale==='es'?'No hay lanzamientos programados.':'Nenhum lançamento programado.';
   if(sample&&!calendar.children.length){const empty=parse('<li class="gs-home-release-empty"></li>')[0];set(empty,noRelease);replaceChildren(calendar,[empty]);}

 }
 const showcase=by(root,'ds-console-showcase');
 if(showcase){
   const samples=all(showcase,n=>cls(n,'ds-console-showcase-card'));
   const original=new Map(samples.map(n=>[n.attribs.href?.match(/\/plataformas\/([^/]+)/)?.[1]??n.attribs.href?.match(/\/consoles\/([^/]+)/)?.[1],n]));
   const rows=consoles.filter(r=>validSlug(r.slug)).sort((a,b)=>String(b.payload.firstRelease??b.payload.year??'').localeCompare(String(a.payload.firstRelease??a.payload.year??''))).slice(0,2);
   if(rows.length&&samples.length)replaceChildren(showcase,rows.map(r=>{
     const n=copy(original.get(r.slug)??samples[0]),p=r.payload;
     attr(n,'href','/plataformas/'+r.slug+'/ficha/');
     set(by(n,'gs-console-name')??tag(n,'b'),p.title);
     set(by(n,'gs-console-maker')??tag(n,'small'),[p.manufacturer??p.maker,p.year,p.generation?p.generation+'ª geração':null].filter(Boolean).join(' · '));
     const img=tag(n,'img');if(img){attr(img,'hidden','');attr(img,'src',null)}
     if(consoleImage(p.coverPath)&&img){attr(img,'src',p.coverPath);attr(img,'hidden',null)}
     return n;
   }));else replaceChildren(showcase,[]);
 }
 // Recompose only the production home. Existing menu, card and section primitives
 // remain unchanged; no empty containers or duplicated stories.
 const shell=by(root,'home-shell'),calendarPanel=by(root,'ds-calendar-panel'),platformPanel=panel(root,'Plataformas em destaque');
 const ad=by(root,'home-ad');
 if(platformPanel){const heading=tag(platformPanel,'h2');if(heading)set(heading,title('platforms','Plataformas'));setSectionIcon(platformPanel,'gamepad');attr(platformPanel,'class',(platformPanel.attribs.class??'')+' home-platforms');}
 if(calendarPanel){set(tag(calendarPanel,'h2'),title('launches','Lançamentos'));}
 const filledNews=by(news??{},'home-news-cards')?.children?.length;
 const emptyNews=filledNews?null:parse(renderToStaticMarkup(React.createElement(Panel,{className:'home-content-card gs-home-empty gs-home-empty--news'},
   React.createElement(SectionHeading,{icon:'bolt',title:title('news','Últimas Notícias'),href:'/noticias/',linkText:locale==='en'?'View all':locale==='es'?'Ver todas':'Ver todas'}),
   React.createElement('div',{className:'home-empty-news-skeleton','aria-hidden':'true'},
     Array.from({length:6},(_,index)=>React.createElement('article',{className:'ds-card home-empty-news-skeleton__card',key:index},
       React.createElement('div',{className:'ds-card__media'},React.createElement(Skeleton,{variant:'media'})),
       React.createElement('div',{className:'ds-card__body'},
         React.createElement(Skeleton,{variant:'line'}),
         React.createElement(Skeleton,{variant:'line',className:'home-empty-news-skeleton__line--short'}))))),
   React.createElement('p',{className:'gs-home-empty-state'},locale==='en'?'No news is available in this language.':locale==='es'?'No hay noticias disponibles en este idioma.':'Nenhuma notícia disponível neste idioma.'))))[0];
 const newsRows=filledNews?all(by(news,'home-news-cards'),n=>cls(n,'gs-home-story-row')).length:2;
 attr(filledNews?news:emptyNews,'data-home-child-rows',Math.min(2,Math.max(1,newsRows)));
 const grid=(className,children)=>{const n=parse('<div></div>')[0];attr(n,'class',className);n.children=children;return n;};
 if(shell){
   const upcoming=events.filter(e=>validSlug(e.slug)&&e.payload?.title&&Number.isFinite(Date.parse(e.payload.startsAt))&&Date.parse(e.payload.startsAt)>=now.getTime()).sort((a,b)=>Date.parse(a.payload.startsAt)-Date.parse(b.payload.startsAt)).slice(0,4);
   const adLabel=locale==='en'?'Advertising: demonstration placeholder':locale==='es'?'Publicidad: espacio reservado para demostración':'Publicidade: espaço reservado para demonstração';
   const adTitle=locale==='en'?'Advertising':locale==='es'?'Publicidad':'Publicidade';
   const adCopy=locale==='en'?'Reserved space':locale==='es'?'Espacio reservado':'Espaço reservado';
   const eventPanel=upcoming.length?parse('<section class="ds-panel gs-home-events"><div class="ds-section-heading"><h2></h2><a class="ds-text-link" href="/eventos/">'+(locale==='en'?'View all':locale==='es'?'Ver todos':'Ver todos')+'</a></div><ul></ul></section>')[0]:null;
   if(eventPanel)set(tag(eventPanel,'h2'),title('events','Próximos eventos'));
   if(eventPanel)replaceChildren(tag(eventPanel,'ul'),upcoming.map(e=>{
     const node=parse('<li><a><time></time><b></b></a></li>')[0],link=tag(node,'a'),time=tag(node,'time');
     attr(link,'href','/eventos/'+e.slug+'/');attr(time,'datetime',e.payload.startsAt);
     set(time,new Intl.DateTimeFormat(locale,{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Sao_Paulo'}).format(new Date(e.payload.startsAt)));set(tag(node,'b'),e.payload.title);return node;
   }));
   const emptyMessage=(key)=>{
     const names={analysis:'analysis',reviews:'review',retro:'Retro Lab',hardware:'hardware',guides:'guide',platforms:'platform'};
     const name=names[key]??'content';
     if(locale==='en')return key==='platforms'?'No platforms are available in this language.':'No '+name+' stories are available in this language.';
     if(locale==='es')return key==='platforms'?'No hay plataformas disponibles en este idioma.':'No hay contenido de '+({analysis:'análisis',reviews:'reseñas',retro:'Retro Lab',hardware:'hardware',guides:'guías'}[key]??'esta sección')+' disponible en este idioma.';
     return 'Nenhuma matéria disponível nesta seção.';
   };
   const emptyPanel=(icon,key,fallback,href)=>parse(renderToStaticMarkup(React.createElement(Panel,null,
     React.createElement(SectionHeading,{icon,title:title(key,fallback),href,linkText:locale==='en'?'View all':locale==='es'?'Ver todas':'Ver todas'}),
     React.createElement('p',{className:'gs-home-empty-state'},emptyMessage(key)))))[0];
   const analysis=scored.length?analysisPanel:(reviewItems.length?reviews:null),review=scored.length?reviews:null;
   const platformSlot=showcase?.children?.length&&platformPanel?platformPanel:emptyPanel('gamepad','platforms','Plataformas','/plataformas/');
   const analysisSlot=analysis??emptyPanel('book','analysis','Análises','/analises/');
   const reviewSlot=review??emptyPanel('star','reviews','Reviews','/reviews/');
   if(!review)set(tag(reviewSlot,'h2'),'Reviews');
   const retroSlot=r&&retro?retro:emptyPanel('history','retro','Retro','/retro-lab/');
   const hardwareSlot=hardwareItems.length&&hardwarePanel?hardwarePanel:emptyPanel('chip','hardware','Hardware & Tecnologia','/hardware/');
   const guidesSlot=filledGuides&&guides?guides:emptyPanel('book','guides','Guias','/guias/');
 const specialItems=sectionPool.filter(isSpecialFeature);
 const specialTitle=title('specials','Especiais');
 let specialPanel=panel(root,specialTitle);
 if(!specialPanel){
  const heading=React.createElement(SectionHeading,{icon:'star',title:specialTitle,href:'/especiais/',linkText:locale==='en'?'View all':locale==='es'?'Ver todas':'Ver todas'});
  specialPanel=parse(renderToStaticMarkup(React.createElement(Panel,{className:'home-content-card home-specials'},heading)))[0];
 }
 setSectionIcon(specialPanel,'layers');
 const specialFeed=cardFeedSample?copy(cardFeedSample):parse('<div class="home-news-cards"></div>')[0];
 attr(specialFeed,'class','home-news-cards gs-home-story-feed gs-home-specials-feed');
 const existingSpecialFeed=by(specialPanel,'home-news-cards');
 if(existingSpecialFeed)replaceChildren(existingSpecialFeed,specialFeed.children);else specialPanel.children.push(specialFeed);
 cards(by(specialPanel,'home-news-cards'),'ds-card',specialItems,(n,a)=>bindArticle(n,a,'card'),{homeRows:true,locale});
 if(!specialItems.length)replaceChildren(by(specialPanel,'home-news-cards'),parse('<p class="gs-home-empty-state">'+(locale==='en'?'No special features are available in this language.':locale==='es'?'No hay especiales disponibles en este idioma.':'Nenhum especial disponível neste idioma.')+'</p>'));
   const iconAssignments=[[news,'bolt'],[emptyNews,'bolt'],[calendarPanel,'calendar'],[analysisSlot,'book'],[reviewSlot,'star'],[platformSlot,'gamepad'],[hardwareSlot,'chip'],[retroSlot,'history'],[guidesSlot,'list'],[specialPanel,'layers']];
   for(const [section,icon] of iconAssignments)setSectionIcon(section,icon);
   const rows=[
     grid('home-premium-row',[analysisSlot,platformSlot]),
     grid('home-premium-row',[reviewSlot,hardwareSlot]),
     grid('home-premium-row',[retroSlot,guidesSlot]),
     grid('home-premium-row',[specialPanel,parse('<aside class="gs-home-side-ad gs-home-specials-ad" data-ad-slot="home-specials" data-ad-placeholder="true" aria-label="'+adLabel+'"><small>'+adTitle+'</small><b>'+adCopy+'</b></aside>')[0]])
   ];
   if(eventPanel)rows.push(grid('home-premium-row',[eventPanel,parse('<aside class="gs-home-side-ad" data-ad-slot="home-sidebar" data-ad-placeholder="true" aria-label="'+adLabel+'"><small>'+adTitle+'</small><b>'+adCopy+'</b></aside>')[0]]));
   const releaseAd=parse('<aside class="gs-home-side-ad gs-home-release-ad" data-ad-slot="home-releases" data-ad-placeholder="true" aria-label="'+adLabel+'"><small>'+adTitle+'</small><b>'+adCopy+'</b></aside>')[0];
   const sideItems=[calendarPanel,releaseAd].filter(Boolean);
   const primary=[filledNews?news:emptyNews,grid('home-premium-side',sideItems)];
   if(rail&&!railArticles.length){lead.children=lead.children.filter(c=>c!==rail);attr(lead,'class','home-lead');}
   if(ad){attr(ad,'hidden',null);attr(ad,'data-ad-slot','home-banner');attr(ad,'data-ad-placeholder','true');attr(ad,'aria-label',adLabel);replaceChildren(ad,parse('<div><small>'+adTitle+'</small><b>'+adCopy+'</b></div>'));}
   shell.children=[lead,...(primary.length?[grid('home-news-grid home-premium-primary',primary)]:[]),
     ...(ad?[ad]:[]),...(rows.length?[grid('home-feature-grid home-premium-extra',rows)]:[])].filter(Boolean);
 }
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedDirectory(body,articles) {
 const root=parse(body).find(n=>n.name==='main'),list=by(root,'home-news-cards');
 if(!list)return null;
 cards(list,'ds-card',articles.filter(a=>validSlug(a.slug)),(n,a)=>bindArticle(n,a,'card'));
 const count=by(root,'ds-directory-head')&&tag(by(root,'ds-directory-head'),'p');
 set(count,articles.length+' matérias publicadas');
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedCalendar(body,releases,locale='pt-BR',now=new Date()) {
 const root=parse(body).find(n=>n.name==='main'),list=by(root,'ds-release-grid');
 if(!list)return null;
 const sample=by(list,'release-item');if(!sample)return null;
 const row=(r,released=false)=>{
   const n=copy(sample),card=ReleaseFeatureCard({record:r,released});
   if(!card)return n;
   replaceChildren(n,parse(renderToStaticMarkup(card)));
   return n;
 };
 const {future,past}=releaseGroups(releases,now);
 const sections=[];
 for(const [label,records,released] of [['Próximos lançamentos',future,false],['Lançamentos recentes',past,true]]){
   if(!records.length)continue;
   const section=parse('<section class="gs-release-period"></section>')[0];
   section.children.push(parse(renderToStaticMarkup(React.createElement(SectionHeading,{icon:'calendar',title:label})))[0]);
   const months=new Map();
   for(const record of records){const month=record.payload.date.slice(0,7);if(!months.has(month))months.set(month,[]);months.get(month).push(record);}
   for(const [month,items] of months){
     const group=parse('<section class="gs-release-month"><div class="gs-release-month-items"></div></section>')[0];
     group.children.unshift(...parse(renderToStaticMarkup(React.createElement(PublicationMonth,{month,locale}))));
     replaceChildren(by(group,'gs-release-month-items'),items.map(record=>row(record,released)));section.children.push(group);
   }
   sections.push(section);
 }
 replaceChildren(list,sections.length?sections:parse('<p>Nenhum lançamento cadastrado.</p>'));
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

export function approvedConsoleDirectory(body,records,settings,tagSettings=[]) {
 const nav=consoleNavigation.navigation(settings);
 const root=parse(body).find(n=>n.name==='main'),browse=by(root,'console-browse');
 if(!browse)return null;
 const toolbar=by(browse,'console-toolbar'),ordering=by(toolbar??{},'console-view-switch');
 if(toolbar&&ordering&&!all(toolbar,n=>Boolean(n.attribs?.['data-display-choice'])).length){
   const selected=root.attribs?.['data-directory-display']==='grid'?'grid':'list';
   const icons=viewSwitch.paths;
   const controls=parse('<div class="directory-display gs-view-switch" role="group" aria-label="Visualização">'+
     [['list','Lista'],['grid','Grade']].map(([key,label])=>'<button type="button" class="ds-action" data-size="sm" data-variant="neutral" data-ds-toggle="true" data-display-choice="'+key+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+(selected===key)+'"><span class="ds-action__content"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"></path></svg></span></button>').join('')+'</div>');
   const orderIndex=toolbar.children.indexOf(ordering);
   toolbar.children.splice(orderIndex+1,0,...controls);
 }
 const groups=all(browse,n=>n.attribs?.['data-console-group']);
 const originalCards=all(browse,n=>cls(n,'ds-console-showcase-card'));
 if(!groups.length||!originalCards.length)return null;
 for(const button of all(browse,n=>Boolean(n.attribs?.['data-type-choice'])))set(button,nav.families[button.attribs['data-type-choice']]);
 attr(browse,'data-initial-view',nav.defaultView);attr(browse,'data-initial-type','mesa');
 const originals=new Map(originalCards.map(n=>[n.attribs.href?.match(/\/(?:plataformas|consoles)\/([^/]+)/)?.[1],n]));
 const sorted=records.filter(r=>validSlug(r.slug)).sort((a,b)=>String(b.payload.firstRelease??b.payload.year??'').localeCompare(String(a.payload.firstRelease??a.payload.year??'')));
 for(const group of groups){
   const view=group.attribs['data-console-group'];
   for(const section of all(group,n=>Boolean(n.attribs?.['data-console-type']))){
     const type=section.attribs['data-console-type'];
     const rows=sorted.filter(r=>{
       const kind=r.payload.kind??r.payload.type;
       return consoleNavigation.family(kind,nav)===type;
     });
     const template=by(section,'console-group');
     if(!template)continue;
     const buckets=new Map();
     for(const r of rows){
       const p=r.payload,key=view==='brand'?(p.manufacturer??p.maker??'Outros'):(p.generation? p.generation+'ª geração':'Outros');
       if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(r);
     }
     const entries=[...buckets];
     if(view==='generation')entries.sort((a,b)=>((parseInt(b[0])||0)-(parseInt(a[0])||0))*(nav.generationOrder==='ascending'?-1:1));
     replaceChildren(section,entries.map(([label,items])=>{
       const g=copy(template),head=by(g,'console-group-head'),count=tag(head,'span');set(tag(g,'h2'),label);
       if(count&&view==='generation')head.children=head.children.filter(child=>child!==count);
       else if(count)set(count,items.length);
       attr(head,'class',`${head?.attribs?.class??''} ds-editorial-divider`.trim());
       const grid=by(g,'ds-console-showcase');
       replaceChildren(grid,items.map(r=>{
         const n=copy(originals.get(r.slug)??originalCards[0]),p=r.payload;
         attr(n,'href','/plataformas/'+r.slug+'/ficha/?view='+(view==='brand'?'brand':'generation')+'&type='+type);
         const titleTag=tag(n,'b');
         let platformTag=null;
         if(titleTag?.parent){
           set(titleTag,p.title);
           const tagStyle=platformTags.style(r.slug,p,tagSettings);
           platformTag=parse(renderToStaticMarkup(React.createElement(Tag,{label:p.title,color:tagFamily(r.slug,tagStyle),fill:'gradient',tagStyle})))[0];
           attr(platformTag,'data-console-platform','true');
         } else if(titleTag)set(titleTag,p.title);
         const makerMeta=tag(n,'small');attr(makerMeta,'class','gs-console-meta');companyMeta(makerMeta,p.manufacturer??p.maker,p.year,tagSettings);
         if(platformTag&&makerMeta){platformTag.parent=makerMeta;makerMeta.children.splice(Math.min(1,makerMeta.children.length),0,platformTag)}
         const img=tag(n,'img'),src=consoleImage(p.coverPath);
         if(src&&img){attr(img,'src',src);attr(img,'hidden',null)}
         else if(img){attr(img,'src',null);attr(img,'hidden','')}
         return n;
       }));
       return g;
     }));
   }
 }
 const head=by(root,'console-library-head');if(head)set(tag(head,'p'),records.length+' aparelhos e expansões');
 return body.replace(/<main\b[\s\S]*?<\/main>/,()=>render(root));
}

