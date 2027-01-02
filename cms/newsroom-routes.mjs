import {relatedStories,isSpecialFeature,onePerOtherSection} from '../server/premium-editorial.mjs';
import {mergeReleaseRecords} from './release-calendar.mjs';
import {blockReferences} from '../editor/blocks.mjs';
import {offerKey,videoKey} from './editorial-commerce.mjs';
import {consoleIdentity} from './console-media.mjs';
import {profileId,sortProfiles,profileForGenre} from './preview-profiles.mjs';
import {localizeRecord} from './record-locales.mjs';
import {localizeArticle,localizedArticleMap} from './localized-content.mjs';
import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import React from 'react';
import { renderNewsroom } from '../server/presentation.mjs';
import { newsroomHome, newsroomSection, newsroomArticle, newsroomRecord, newsroomRecords, newsroomInstitutionalPage } from '../server/newsroom-public.mjs';
const h=React.createElement;
const withIllustration=(_a,media)=>media??null;
const sections={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro','/especiais/':'special'};
export async function sectionPage(newsroom,type,searchParams=new URLSearchParams()) {
  const rawPage=Number(searchParams.get('pagina')??1),rawSize=Number(searchParams.get('por-pagina')??20);
  const page=Number.isSafeInteger(rawPage)&&rawPage>0?Math.min(rawPage,100000):1;
  const size=[10,20,50].includes(rawSize)?rawSize:20;
  if(newsroom.publicPage)return newsroom.publicPage(type,{page,size});
  const rows=await newsroom.publicList(type),total=rows.length,currentPage=Math.min(page,Math.max(1,Math.ceil(total/size)));
  const start=(currentPage-1)*size;
  return {items:rows.slice(start,start+size),total,page:currentPage,size};
}
export async function calendarRecords(newsroom,locale='pt-BR') {
  const [manual,games,media,articles,allArticles,translations,consoles,settings]=await Promise.all([newsroom.publicRecords('release'),
    newsroom.publicRecords('game'),newsroom.publicRecords('media'),newsroom.publicCalendar?.()??[],
    ['en','es'].includes(locale)?newsroom.publicList():[],localizedArticleMap(newsroom,locale),newsroom.publicRecords('console'),newsroom.publicRecords('settings')]);
  const articleMap=new Map(allArticles.map(a=>[a.slug,a]));
  const gameMap=new Map(games.map(r=>[r.slug,localizeRecord('game',r,locale).payload])),assets=new Map(media.filter(r=>r.payload.verified&&r.payload.proof&&r.payload.license).map(r=>[r.slug,r.payload]));
  return mergeReleaseRecords([...manual,...articles]).map(r=>{
    const game=gameMap.get(r.payload.gameSlug),image=assets.get(r.payload.imageMedia)??assets.get(game?.imageMedia);
    const localized=localizeRecord('release',r,locale),article=articleMap.get(r.payload.articleSlug);
    const translationMissing=Boolean(['en','es'].includes(locale)&&!game&&article&&!localizeArticle(article,locale,translations));
    const platformInput={...r.payload,platforms:(r.payload.platforms??[]).map(value=>String(value).split(';',1)[0].trim()).filter(Boolean)};
    return {...localized,payload:{...localized.payload,gameSlug:game?r.payload.gameSlug:null,gameTitle:game?.title??null,coverPath:image?.assetPath??null,translationMissing,
      platformTags:platformTags.resolve(platformInput,consoles,settings).platformTags}};
  }).sort((a,b)=>a.payload.date.localeCompare(b.payload.date));
}
// Resolve only published, verified media and published editorial profiles.
export async function directoryArticles(newsroom,articles) {
  const [media,profiles,games,consoles,settings]=await Promise.all(['media','profile','game','console','settings'].map(k=>newsroom.publicRecords(k)));
  const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
  const people=new Map(profiles.map(r=>[r.slug,r.payload]));
  const gameMap=new Map(games.map(r=>[r.slug,r.payload])),consoleMap=new Map(consoles.map(r=>[r.slug,r.payload]));
  return articles.map(a=>{
    const m=a.metadata??{},game=gameMap.get(m.game),genreProfile=profileForGenre([m.genre,m.genres,m.tags,m.tagSlugs,game?.genre,game?.genres]),profileSlug=m.profile==='pixel'&&genreProfile?genreProfile:(m.profile||genreProfile),profile=people.get(profileSlug);
    const ids=[m.media,...(m.mediaItems??[]).map(v=>v.media),gameMap.get(m.game)?.imageMedia];
    const image=ids.map(id=>assets.get(id)).find(Boolean)??null;
    const console=consoleMap.get(m.console);
    const identity=!m.game&&console?consoleIdentity(m.console,console,assets.get(console.logoMedia)):null;
    const gallery=[...new Set(ids)].map(id=>assets.get(id)).filter(Boolean);
    return {...a,metadata:profileSlug&&profileSlug!==m.profile?{...m,profile:profileSlug}:m,...platformTags.resolve(m,consoles,settings),media:image,galleryImages:gallery,consoleIdentity:identity,profileTitle:profile?.title,profilePortrait:profile?.portrait,
      thumbnail:null};
  });
}
export async function railCandidateArticles(newsroom,locale='pt-BR'){
  const types=['news','review','analysis','guide','release','hardware','retro'];
  const [byType,special]=await Promise.all([
    Promise.all(types.map(async type=>(await newsroom.publicList(type)).filter(a=>!isSpecialFeature(a)).map(a=>({...a,railSection:type})))),
    newsroom.publicList('special')
  ]);
  const translations=await localizedArticleMap(newsroom,locale);
  return [...byType.flat(),...special.map(a=>({...a,railSection:'special'}))]
    .map(a=>localizeArticle(a,locale,translations)).filter(Boolean)
    .sort((a,b)=>String(b.published_at??'').localeCompare(String(a.published_at??'')));
}
export async function renderNewsroomRoute(newsroom,path,{locale='pt-BR',searchParams=new URLSearchParams()}={}) {
  if(!newsroom)return null;
  const railStories=async(currentType=null,excludedSlugs=[])=>{
    const candidates=await railCandidateArticles(newsroom,locale);
    return directoryArticles(newsroom,onePerOtherSection(currentType,candidates.filter(a=>!excludedSlugs.includes(a.slug))));
  };
  if(path==='/') {
    const [articles,curation,events,releases,translations]=await Promise.all([newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('event'),calendarRecords(newsroom,locale),localizedArticleMap(newsroom,locale)]);
    const rows=await directoryArticles(newsroom,articles.map(a=>localizeArticle(a,locale,translations)).filter(Boolean));
    return renderNewsroom(path,newsroomHome(rows,curation,events.map(r=>localizeRecord('event',r,locale)),{locale,releases}),'Gameshow');
  }
  const institutionalRoute=/^\/(creditos|sobre|principios-editoriais|como-avaliamos|fontes-e-apuracao|correcoes|publicidade|privacidade|termos-de-uso|acessibilidade|contato)\/$/.exec(path);
  if(institutionalRoute) {
    const [record,pages]=await Promise.all([
      newsroom.publicRecord('institutional',institutionalRoute[1]),
      newsroom.publicRecords('institutional')
    ]);
    if(record) {
      const page=newsroomInstitutionalPage(record.payload,locale,institutionalRoute[1],pages);
      if(page)return renderNewsroom(path,page,locale==='pt-BR'?record.payload.title:record.payload.localizations[locale].title);
    }
    return null;
  }
  if(sections[path]) {
    const result=await sectionPage(newsroom,sections[path],searchParams);
    const sectionArticles=result.items;
    const translations=await localizedArticleMap(newsroom,locale);
    const localized=sectionArticles.map(a=>localizeArticle(a,locale,translations)).filter(Boolean);
    return renderNewsroom(path,newsroomSection(path,await directoryArticles(newsroom,localized),locale,[],await railStories(sections[path],localized.map(a=>a.slug)),result),path.split('/')[1]);
  }
  const article=/^\/materias\/([a-z0-9-]+)\/$/.exec(path);
  if(article) {
    let a=await newsroom.publicGet(article[1]);if(!a)return null;
    if(['en','es'].includes(locale)){
      const localized=localizeArticle(a,locale,await localizedArticleMap(newsroom,locale));
      if(!localized)return renderNewsroom(path,h('main',{id:'conteudo',className:'editorial-home','data-no-share':'true'},h('div',{className:'home-shell'},h('section',{className:'ds-panel gs-translation-missing'},
        h('h1',null,locale==='en'?'Translation currently unavailable.':'Traducción no disponible por el momento.'),
        h('p',null,locale==='en'?'This story is available in Portuguese.':'Esta noticia está disponible en portugués.'),
        h('a',{className:'gs-translation-original',href:path+'?lang=pt-BR'},locale==='en'?'Read the Portuguese original':'Leer el original en portugués')))),'Gameshow');
      a=localized;
    }

    const [tagConsoles,tagSettings]=await Promise.all(['console','settings'].map(k=>newsroom.publicRecords(k)));
    Object.assign(a,platformTags.resolve(a.metadata,tagConsoles,tagSettings));
    const relatedGame=a.metadata.game?await newsroom.publicRecord('game',a.metadata.game):null;
    const genreProfile=profileForGenre([a.metadata.genre,a.metadata.genres,a.metadata.tags,a.metadata.tagSlugs,relatedGame?.payload?.genre,relatedGame?.payload?.genres]);
    const profileSlug=a.metadata.profile==='pixel'&&genreProfile?genreProfile:(a.metadata.profile||genreProfile);
    if(profileSlug&&/^[a-z0-9-]+$/.test(profileSlug)){
      const profile=await newsroom.publicRecord('profile',profileSlug);if(profile){a.metadata={...a.metadata,profile:profileSlug};a.profileTitle=profile.payload.title;a.profilePortrait=profile.payload.portrait;}
    }
    const valid=r=>(r?.privatePreview===true||(r?.payload?.verified===true&&r.payload.proof&&r.payload.license))?r.payload:null;
    const refs=blockReferences(a.metadata.document);
    const ids=[...new Set([...(a.metadata.mediaItems??[]).map(v=>v.media),a.metadata.media,...refs.media].filter(Boolean))];
    const [offers,videos,articles]=await Promise.all([
      Promise.all([...new Set(refs.offers)].map(async id=>[id,offerKey(id)?(await newsroom.publicRecord('settings',offerKey(id)))?.payload:null])),
      Promise.all([...new Set(refs.videos)].map(async id=>[id,videoKey(id)?(await newsroom.publicRecord('settings',videoKey(id)))?.payload:null])),
      Promise.all([...new Set(refs.articles)].map(async id=>[id,await newsroom.publicGet(id)]))
    ]);
    const commerce={article:a.slug,offers:new Map(offers),videos:new Map(videos),articles:new Map(articles)};
    const resolved=await Promise.all(ids.map(async id=>[id,valid(await newsroom.publicRecord('media',id))]));
    const byId=new Map(resolved);
    const items=(a.metadata.mediaItems??[]).map(v=>({media:v.media,image:byId.get(v.media)?{...byId.get(v.media),caption:v.caption??'',alt:v.alt||byId.get(v.media).alt}:null,after:v.after})).filter(v=>v.image);
    if(a.metadata.media&&!items.some(v=>v.media===a.metadata.media)&&byId.get(a.metadata.media))
      items.unshift({media:a.metadata.media,image:byId.get(a.metadata.media),after:0});
    if(!a.metadata.game&&/^[a-z0-9-]+$/.test(a.metadata.console??'')){
      const console=await newsroom.publicRecord('console',a.metadata.console);
      if(console){
        const logo=console.payload.logoMedia?await newsroom.publicRecord('media',console.payload.logoMedia):null;
        a.consoleIdentity=consoleIdentity(console.slug,console.payload,valid(logo));
      }
    }
    const localized=await railCandidateArticles(newsroom,locale);
    const ranked=relatedStories(a,localized,await newsroom.publicRecords('game'),localized.length);
    const related=await directoryArticles(newsroom,onePerOtherSection(a.content_type,ranked));
    return renderNewsroom(path,newsroomArticle(a,withIllustration(a,null),items,related,commerce),a.metadata.seoTitle||a.title,
      {description:a.metadata.seoDescription||a.summary,structuredData:{'@context':'https://schema.org','@type':'Article',
        headline:a.title,description:a.summary,datePublished:a.published_at,dateModified:a.updated_at,
        publisher:{'@type':'Organization',name:'Gameshow'}}});
  }
  const profile=/^\/equipe\/([a-z0-9-]+)\/$/.exec(path);
  if(profile) {
    const raw=await newsroom.publicRecord('profile',profileId(profile[1]));if(!raw)return null;
    const r=localizeRecord('profile',raw,locale);
    let articles=newsroom.publicProfileArticles?await newsroom.publicProfileArticles(profileId(profile[1])):[];
    const translations=await localizedArticleMap(newsroom,locale);
    articles=(await Promise.all(articles.map(async a=>{const full=await newsroom.publicGet(a.slug);return full?localizeArticle(full,locale,translations):null;}))).filter(Boolean);
    articles=await directoryArticles(newsroom,articles);
    return renderNewsroom(path,newsroomRecord('profile',{...r,articles},locale),r.payload.title);
  }
  const rail=railStories;
  if(path==='/equipe/' || path==='/redacao/') {
    const profiles=sortProfiles(await newsroom.publicRecords('profile')).map(r=>localizeRecord('profile',r,locale));
    return renderNewsroom(path,newsroomRecords('profile',profiles,'Equipe editorial',await rail()),'Equipe editorial');
  }
  const gamePath=/^\/jogos\/([a-z0-9-]+)\/$/.exec(path);
  if(gamePath){
    const game=await newsroom.publicRecord('game',gamePath[1]);
    if(game)return renderNewsroom(path,newsroomRecord('game',localizeRecord('game',game,locale)),game.payload.title);
  }
  const record=/^\/(eventos|consoles|equipe)\/([a-z0-9-]+)\/(?:ficha\/)?$/.exec(path);
  if(record && record[1]!=='consoles') {
    const kind=record[1]==='eventos'?'event':record[1]==='equipe'?'profile':'console',r=await newsroom.publicRecord(kind,record[2]);
    if(r)return renderNewsroom(path,newsroomRecord(kind,localizeRecord(kind,r,locale)),r.payload.title);
  }
  if(path==='/especiais/'){
    const [articles,events,translations]=await Promise.all([newsroom.publicList(),newsroom.publicRecords('event'),localizedArticleMap(newsroom,locale)]);
    const rows=await directoryArticles(newsroom,articles.filter(isSpecialFeature).map(a=>localizeArticle(a,locale,translations)).filter(Boolean));
    return renderNewsroom(path,newsroomSection(path,rows,locale,events.map(r=>localizeRecord('event',r,locale)),await railStories('special')),'Especiais');
  }
  if(['/eventos/','/lancamentos/'].includes(path)) {
    const kind=path==='/eventos/'?'event':path==='/lancamentos/'?'release':'console';
    const records=kind==='release'?await calendarRecords(newsroom,locale):await newsroom.publicRecords(kind);
    if(records.length||kind==='event')return renderNewsroom(path,newsroomRecords(kind,records.map(r=>localizeRecord(kind,r,locale)),null,await rail(kind==='release'?'release':null)),kind);
  }
  return null;
}
