// Licensed fallback art is used only when no verified CMS cover is linked.
const fallbackArt={
 'mega man dual override':{
   path:'/assets/next-level/media/mega-man-dual-override.webp',
   author:'Capcom France',
   source:'https://commons.wikimedia.org/wiki/File:Mega_Man_Dual_Override_alt_cover.jpg',
   license:'https://creativecommons.org/licenses/by/4.0/',
 }
};
export function releaseFallbackArt(title){
 const key=String(title??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 return Object.hasOwn(fallbackArt,key)?fallbackArt[key]:null;
}
