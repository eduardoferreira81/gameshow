import {mediaGames} from './game-media.mjs';
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function subjectMedia(records,{game='',consoleId='',title='',games=[]}={}){
 const heading=' '+normalize(title)+' ';
 const named=games.filter(g=>{const name=normalize(g.payload?.title);return name.length>=4&&heading.includes(' '+name+' ');}).map(g=>g.slug);
 const subjects=new Set([game,...named].filter(Boolean));
 return records.filter(r=>[...mediaGames(r),...(r.gameSlugs??[])].some(id=>subjects.has(id))||
  Boolean(consoleId)&&r.payload?.consoleSlug===consoleId);
}
