import {blockReferences} from '../editor/blocks.mjs';
import {offerKey,videoKey} from './editorial-commerce.mjs';
import {consoleIdentity} from './console-media.mjs';
import {profileId,profilePath,sortProfiles} from './preview-profiles.mjs';
import {localizeRecord} from './record-locales.mjs';
import {localizeArticle,localizedArticleMap} from './localized-content.mjs';
import {institutionalPages,institutionalKey,institutionalPath,validInstitutional} from './institutional.mjs';
import {safeMediaPath} from '../design-system/article-media.mjs';
import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import React from 'react';
import { renderNewsroom } from '../server/presentation.mjs';
import { newsroomHome, newsroomSection, newsroomArticle, newsroomRecord, newsroomRecords } from '../server/newsroom-public.mjs';
const h=React.createElement;
const withIllustration=(_a,media)=>media??null;
const sections={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro'};
export async function calendarRecords(newsroom,locale='pt-BR') {
  const [manual,games,media]=await Promise.all([newsroom.publicRecords('release'),
    newsroom.publicRecords('game'),newsroom.publicRecords('media')]);
  const byKey=new Map(manual.map(r=>[r.slug,r]));
  const gameMap=new Map(games.map(r=>[r.slug,r.payload])),assets=new Map(media.filter(r=>r.payload.verified&&r.payload.proof&&r.payload.license).map(r=>[r.slug,r.payload]));
  return [...byKey.values()].map(r=>{
    const game=gameMap.get(r.payload.gameSlug),image=assets.get(r.payload.imageMedia)??assets.get(game?.imageMedia);
    const localized=localizeRecord('release',r,locale);
    return {...localized,payload:{...localized.payload,gameSlug:game?r.payload.gameSlug:null,coverPath:image?.assetPath??null}};
  }).sort((a,b)=>a.payload.date.localeCompare(b.payload.date));
}
// Resolve only published, verified media and published editorial profiles.
export async function directoryArticles(newsroom,articles) {
  const [media,profiles,games,consoles,settings]=await Promise.all(['media','profile','game','console','settings'].map(k=>newsroom.publicRecords(k)));
  const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
  const people=new Map(profiles.map(r=>[r.slug,r.payload]));
  const gameMap=new Map(games.map(r=>[r.slug,r.payload])),consoleMap=new Map(consoles.map(r=>[r.slug,r.payload]));
  return articles.map(a=>{
    const m=a.metadata??{},profile=people.get(m.profile);
    const ids=[m.media,...(m.mediaItems??[]).map(v=>v.media),gameMap.get(m.game)?.imageMedia];
    const image=ids.map(id=>assets.get(id)).find(Boolean)??null;
    const console=consoleMap.get(m.console);
    const identity=!m.game&&console?consoleIdentity(m.console,console,assets.get(console.logoMedia)):null;
    const gallery=[...new Set(ids)].map(id=>assets.get(id)).filter(Boolean);
    return {...a,...platformTags.resolve(m,consoles,settings),media:image,galleryImages:gallery,consoleIdentity:identity,profileTitle:profile?.title,profilePortrait:profile?.portrait,
      thumbnail:null};
  });
}
export async function renderNewsroomRoute(newsroom,path,{locale='pt-BR'}={}) {
  if(!newsroom)return null;
  const institution=institutionalPages.find(p=>institutionalPath(p.id)===path);
  if(institution){
    const record=await newsroom.publicRecord('settings',institutionalKey(institution.id));
    if(!record||!validInstitutional(institution.id,record.payload))return null;
    const p=record.payload;
    return renderNewsroom(path,h('main',{id:'conteudo',className:'gs-page-frame'},
      h('div',{className:'home-shell'},h('header',{className:'ds-page-header'},h('h1',null,p.title)),
        h('section',{className:'gs-panel institutional-copy'},...p.body.split('\n').filter(Boolean).map((line,i)=>h('p',{key:i},line))))),p.title,{description:p.body.slice(0,160)});
  }
  if(path==='/') {
    const [articles,curation,events,media,releases]=await Promise.all([newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('event'),newsroom.publicRecords('media'),calendarRecords(newsroom)]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    const [consoles,settings]=await Promise.all(['console','settings'].map(k=>newsroom.publicRecords(k)));
    return renderNewsroom(path,newsroomHome(articles.map(a=>({...a,...platformTags.resolve(a.metadata,consoles,settings),media:withIllustration(a,assets.get(a.metadata.media))})),curation,events,{locale,releases:releases.sort((a,b)=>a.payload.date.localeCompare(b.payload.date))}),'Gameshow');
  }
  if(sections[path]) {
    const articles=await newsroom.publicList(sections[path]);
    const translations=await localizedArticleMap(newsroom,locale);
    const localized=articles.map(a=>localizeArticle(a,locale,translations)).filter(Boolean);
    return renderNewsroom(path,newsroomSection(path,await directoryArticles(newsroom,localized),locale),path.split('/')[1]);
  }
  const article=/^\/materias\/([a-z0-9-]+)\/$/.exec(path);
  if(article) {
    let a=await newsroom.publicGet(article[1]);if(!a)return null;
    if(['en','es'].includes(locale)){
      const localized=localizeArticle(a,locale,await localizedArticleMap(newsroom,locale));
      if(!localized)return renderNewsroom(path,h('main',{id:'conteudo'},h('h1',null,locale==='en'?'Translation currently unavailable.':'Traducción no disponible por el momento.'),
        h('a',{href:path+'?lang=pt-BR'},locale==='en'?'Read the Portuguese original':'Leer el original en portugués')),'Gameshow');
      a=localized;
    }

    const [tagConsoles,tagSettings]=await Promise.all(['console','settings'].map(k=>newsroom.publicRecords(k)));
    Object.assign(a,platformTags.resolve(a.metadata,tagConsoles,tagSettings));
    if(a.metadata.profile&&/^[a-z0-9-]+$/.test(a.metadata.profile)){
      const profile=await newsroom.publicRecord('profile',a.metadata.profile);if(profile){a.profileTitle=profile.payload.title;a.profilePortrait=profile.payload.portrait;}
    }
    const valid=r=>r?.payload?.verified===true&&r.payload.proof&&r.payload.license?r.payload:null;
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
    const candidates=(await newsroom.publicList()).filter(r=>r.slug!==a.slug);
    const preferred=a.metadata.related??[];
    candidates.sort((x,y)=>{
      const rank=r=>preferred.includes(r.slug)?preferred.indexOf(r.slug):100+(r.content_type===a.content_type?0:1);
      return rank(x)-rank(y);
    });
    const translations=await localizedArticleMap(newsroom,locale);
    const localized=candidates.map(r=>localizeArticle(r,locale,translations)).filter(Boolean).slice(0,6);
    const related=await Promise.all(localized.map(async r=>{
      let id=r.metadata?.media??r.metadata?.mediaItems?.[0]?.media;
      if(!id&&/^[a-z0-9-]+$/.test(r.metadata?.game??'')){
        const game=await newsroom.publicRecord('game',r.metadata.game);id=game?.payload?.imageMedia;
      }
      const media=id?valid(await newsroom.publicRecord('media',id)):null;
      let identity=null;
      if(!r.metadata?.game&&/^[a-z0-9-]+$/.test(r.metadata?.console??'')){
        const c=await newsroom.publicRecord('console',r.metadata.console);
        const logo=c?.payload.logoMedia?await newsroom.publicRecord('media',c.payload.logoMedia):null;
        if(c)identity=consoleIdentity(c.slug,c.payload,valid(logo));
      }
      return {...r,media,consoleIdentity:identity,thumbnail:null};
    }));
    return renderNewsroom(path,newsroomArticle(a,withIllustration(a,null),items,related,commerce),a.metadata.seoTitle||a.title,
      {description:a.metadata.seoDescription||a.summary,structuredData:{'@context':'https://schema.org','@type':'Article',
        headline:a.title,description:a.summary,datePublished:a.published_at,dateModified:a.updated_at,
        ...(a.profileTitle&&/^[a-z0-9-]+$/.test(a.metadata.profile??'')?{author:{'@type':'Person',name:a.profileTitle,url:profilePath(a.metadata.profile)}}:{}),
        ...(safeMediaPath(items.find(v=>v.media===a.metadata.media)?.image?.assetPath)?{image:items.find(v=>v.media===a.metadata.media).image.assetPath}:{}),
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
  const rail=async()=>directoryArticles(newsroom,(await newsroom.publicList?.()??[]).slice(0,4));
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
  if(path==='/especiais/')return renderNewsroom(path,newsroomRecords('event',(await newsroom.publicRecords('event')).map(r=>localizeRecord('event',r,locale)),'Especiais',await rail()),'Especiais');
  if(['/eventos/','/lancamentos/'].includes(path)) {
    const kind=path==='/eventos/'?'event':path==='/lancamentos/'?'release':'console';
    const records=kind==='release'?await calendarRecords(newsroom,locale):await newsroom.publicRecords(kind);
    if(records.length||kind==='event')return renderNewsroom(path,newsroomRecords(kind,records.map(r=>localizeRecord(kind,r,locale)),null,await rail()),kind);
  }
  return null;
}
