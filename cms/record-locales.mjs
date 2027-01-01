import {editorialLocalizations} from './editorial-localizations.mjs';
const profiles={
 'lia-vetor':['Racing','Racing, physics and track design.','Carreras','Carreras, física y diseño de circuitos.'],
 'ryuji-sato':['Fighting','Combat systems and fighting games.','Lucha','Sistemas de combate y juegos de lucha.'],
 'kika-alvor':['RPG and JRPG','Narratives, systems and RPG progression.','RPG y JRPG','Narrativas, sistemas y progresión en RPG.'],
 pixel:['Retro games','Console history and classic games.','Juegos retro','Historia de consolas y juegos clásicos.'],
 'nina-vale':['Adventure and platformers','Exploration, movement and level design.','Aventura y plataformas','Exploración, movimiento y diseño de niveles.'],
 'dante-moraes':['Strategy and simulation','Management systems, maps and planning.','Estrategia y simulación','Sistemas de gestión, mapas y planificación.']
};
const titles=new Map(editorialLocalizations.map(r=>[r.locale+'-'+r.slug,r]));
const gameArticles={
 supertuxkart:'supertuxkart-pistas',supertux:'supertux-fases',openttd:'openttd-transporte','0ad':'0ad-economia',
 freeciv:'freeciv-cidades','street-fighter-6':'street-fighter-6-modos','final-fantasy-vii-rebirth':'final-fantasy-vii-rebirth-rpg',
 hades:'hades-estrutura',factorio:'factorio-automacao','astro-bot':'astro-bot-plataforma',
 'sega-saturn':'sega-saturn-historia','playstation-5':'ps5-ssd-guia'
};
const hasText=value=>typeof value==='string'&&value.trim().length>0;
function mergeLocalized(source,localized){
 const out={...source,...localized};let partial=false;
 for(const key of ['description','history','announcements','genre','specialty','specialties','specifications']){
  const original=source[key],next=localized[key];
  const originalHas=Array.isArray(original)?original.length>0:original&&typeof original==='object'?Object.keys(original).length>0:hasText(original);
  const translatedHas=Array.isArray(next)?next.length>0:next&&typeof next==='object'?Object.keys(next).length>0:hasText(next);
  if(originalHas&&!translatedHas){
   out[key]=Array.isArray(original)?[]:original&&typeof original==='object'?'':'';
   partial=true;
  }
 }
 if(source.specialty&&localized.specialty)out.specialties=[localized.specialty];
 if(partial)out.translationPartial=true;
 return out;
}
export function localizeRecord(kind,row,locale){
 if(!row||!['en','es'].includes(locale))return row;
 const p=row.payload,override=p.localizations?.[locale];
 if(override&&Object.keys(override).length)return {...row,payload:mergeLocalized(p,override)};
 if(kind==='profile'&&profiles[row.slug]){
  const a=profiles[row.slug],i=locale==='en'?0:2;
  return {...row,payload:{...p,specialty:a[i],description:a[i+1],specialties:[a[i]]}};
 }
 if(kind==='game'){
  const t=titles.get(locale+'-'+gameArticles[row.slug]);
  if(t)return {...row,payload:{...p,description:t.summary,genre:profiles[p.profile]?.[locale==='en'?0:2]??''}};
 }
 // Keep proper names, but clear prose that has no translation.
 return {...row,payload:{...p,description:'',history:[],announcements:[],genre:'',specialty:'',specialties:[],specifications:{},translationPartial:true}};
}
