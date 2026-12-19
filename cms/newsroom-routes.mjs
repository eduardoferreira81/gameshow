import React from 'react';
import { renderNewsroom } from '../server/presentation.mjs';
import { newsroomHome, newsroomSection, newsroomArticle, newsroomRecord, newsroomRecords } from '../server/newsroom-public.mjs';
const h=React.createElement;
const withIllustration=(_a,media)=>media??null;
const sections={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro'};
export async function calendarRecords(newsroom) {
  const [manual,linked,games,media]=await Promise.all([newsroom.publicRecords('release'),newsroom.publicCalendar?newsroom.publicCalendar():[],
    newsroom.publicRecords('game'),newsroom.publicRecords('media')]);
  const byKey=new Map(manual.map(r=>[r.slug,r]));
  for(const r of linked)if(!byKey.has(r.slug))byKey.set(r.slug,r);
  const gameMap=new Map(games.map(r=>[r.slug,r.payload])),assets=new Map(media.filter(r=>r.payload.verified&&r.payload.proof&&r.payload.license).map(r=>[r.slug,r.payload]));
  return [...byKey.values()].map(r=>{
    const game=gameMap.get(r.payload.gameSlug),image=assets.get(game?.imageMedia??r.payload.imageMedia);
    return {...r,payload:{...r.payload,gameSlug:game?r.payload.gameSlug:null,coverPath:image?.assetPath??null}};
  }).sort((a,b)=>a.payload.date.localeCompare(b.payload.date));
}
export async function renderNewsroomRoute(newsroom,path,{locale='pt-BR'}={}) {
  if(!newsroom)return null;
  if(path==='/') {
    const [articles,curation,events,media,releases,profiles]=await Promise.all([newsroom.publicList(),newsroom.publicRecord('curation','home'),newsroom.publicRecords('event'),newsroom.publicRecords('media'),calendarRecords(newsroom),newsroom.publicRecords('profile')]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    return renderNewsroom(path,newsroomHome(articles.map(a=>({...a,media:withIllustration(a,assets.get(a.metadata.media))})),curation,events,{releases:releases.sort((a,b)=>a.payload.date.localeCompare(b.payload.date)),profiles}),'Gameshow');
  }
  if(sections[path]) {
    const [articles,media]=await Promise.all([newsroom.publicList(sections[path]),newsroom.publicRecords('media')]);
    const assets=new Map(media.filter(m=>m.payload.verified&&m.payload.proof&&m.payload.license).map(m=>[m.slug,m.payload]));
    return renderNewsroom(path,newsroomSection(path,articles.map(a=>({...a,media:withIllustration(a,assets.get(a.metadata.media))}))),path.split('/')[1]);
  }
  const article=/^\/materias\/([a-z0-9-]+)\/$/.exec(path);
  if(article) {
    const a=await newsroom.publicGet(article[1]);if(!a)return null;
    if(['en','es'].includes(locale)){
      const key=locale+'-'+article[1];
      const translation=key.length<=120?await newsroom.publicRecord('translation',key):null;
      if(translation?.payload?.articleSlug===a.slug&&translation.payload.locale===locale){
        Object.assign(a,{title:translation.payload.title,summary:translation.payload.summary,body:translation.payload.body});
        a.metadata={...a.metadata,seoTitle:translation.payload.title,seoDescription:translation.payload.summary};
      } else a.languageFallback=true;
    }

    if(a.metadata.profile&&/^[a-z0-9-]+$/.test(a.metadata.profile)){
      const profile=await newsroom.publicRecord('profile',a.metadata.profile);if(profile)a.profileTitle=profile.payload.title;
    }
    const valid=r=>r?.payload?.verified===true&&r.payload.proof&&r.payload.license?r.payload:null;
    const ids=[...new Set([...(a.metadata.mediaItems??[]).map(v=>v.media),a.metadata.media].filter(Boolean))];
    const resolved=await Promise.all(ids.map(async id=>[id,valid(await newsroom.publicRecord('media',id))]));
    const byId=new Map(resolved);
    const items=(a.metadata.mediaItems??[]).map(v=>({image:byId.get(v.media),after:v.after})).filter(v=>v.image);
    if(a.metadata.media&&!items.some(v=>v.image===byId.get(a.metadata.media))&&byId.get(a.metadata.media))
      items.unshift({image:byId.get(a.metadata.media),after:0});
    return renderNewsroom(path,newsroomArticle(a,withIllustration(a,null),items),a.metadata.seoTitle||a.title,
      {description:a.metadata.seoDescription||a.summary,structuredData:{'@context':'https://schema.org','@type':'Article',
        headline:a.title,description:a.summary,datePublished:a.published_at,dateModified:a.updated_at,
        publisher:{'@type':'Organization',name:'Gameshow'}}});
  }
  const profile=/^\/equipe\/([a-z0-9-]+)\/$/.exec(path);
  if(profile) {
    const r=await newsroom.publicRecord('profile',profile[1]);if(!r)return null;
    const articles=newsroom.publicProfileArticles?await newsroom.publicProfileArticles(profile[1]):[];
    return renderNewsroom(path,newsroomRecord('profile',{...r,articles}),r.payload.title);
  }
  if(path==='/equipe/') {
    const profiles=await newsroom.publicRecords('profile');
    return renderNewsroom(path,newsroomRecords('profile',profiles),'Equipe editorial');
  }
  const gamePath=/^\/jogos\/([a-z0-9-]+)\/$/.exec(path);
  if(gamePath){
    const game=await newsroom.publicRecord('game',gamePath[1]);
    if(game)return renderNewsroom(path,newsroomRecord('game',game),game.payload.title);
  }
  const record=/^\/(eventos|consoles|equipe)\/([a-z0-9-]+)\/(?:ficha\/)?$/.exec(path);
  if(record && record[1]!=='consoles') {
    const kind=record[1]==='eventos'?'event':record[1]==='equipe'?'profile':'console',r=await newsroom.publicRecord(kind,record[2]);
    if(r)return renderNewsroom(path,newsroomRecord(kind,r),r.payload.title);
  }
  if(path==='/especiais/')return renderNewsroom(path,newsroomRecords('event',await newsroom.publicRecords('event'),'Especiais'),'Especiais');
  if(['/eventos/','/lancamentos/'].includes(path)) {
    const kind=path==='/eventos/'?'event':path==='/lancamentos/'?'release':'console';
    const records=kind==='release'?await calendarRecords(newsroom):await newsroom.publicRecords(kind);
    if(records.length||kind==='event')return renderNewsroom(path,newsroomRecords(kind,records),kind);
  }
  return null;
}
