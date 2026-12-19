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
export function localizeRecord(kind,row,locale){
 if(!row||!['en','es'].includes(locale))return row;
 const p=row.payload,override=p.localizations?.[locale];
 if(override&&Object.keys(override).length){
  const translated={...p,description:'',history:'',announcements:[],genre:'',specialty:'',specialties:[],...override};
  if(override.specialty)translated.specialties=[override.specialty];
  return {...row,payload:translated};
 }
 if(kind==='profile'&&profiles[row.slug]){
  const a=profiles[row.slug],i=locale==='en'?0:2;
  return {...row,payload:{...p,specialty:a[i],description:a[i+1],specialties:[a[i]]}};
 }
 if(kind==='game'){
  const t=titles.get(locale+'-'+gameArticles[row.slug]);
  if(t)return {...row,payload:{...p,description:t.summary,genre:profiles[p.profile]?.[locale==='en'?0:2]??''}};
 }
 // Proper names remain visible. Untranslated prose is never presented as a translation.
 return {...row,payload:{...p,description:'',history:'',specifications:{},announcements:[],genre:'',specialty:'',specialties:[],translationPartial:true}};
}
