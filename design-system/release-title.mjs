// Public game names are separate from the original editorial release title.
// Exact historical aliases are intentional: never cut an arbitrary subtitle,
// parenthesis, sequel number or edition from an unknown proper name.
const aliases=new Map([
 ['gaiapolis — arcade archives / arcade archives 2','Gaiapolis'],
 ['arcade archives gaiapolis','Gaiapolis'],
 ['arcade archives 2 gaiapolis','Gaiapolis'],
 ['raiden dx (console archives)','Raiden DX'],
 ['console archives: raiden dx','Raiden DX'],
 ['console archives raiden dx','Raiden DX'],
 ['evangelion pack — sonic racing: crossworlds','Sonic Racing: CrossWorlds'],
 ['aria blue i. natsuoto (japão)','ARIA BLUE I. Natsuoto'],
 ['aria blue i. natsuoto (steam)','ARIA BLUE I. Natsuoto'],
 ['stellar warfare 1.0','Stellar Warfare']
]);
const clean=value=>typeof value==='string'?value.trim():'';
const alias=value=>aliases.get(value.normalize('NFKC').toLowerCase())??value;
export function releaseGameTitle(payload){
 const name=clean(payload.gameTitle)||clean(payload.title);
 return alias(name);
}
export function releaseDisplayTitle(payload){
 const name=releaseGameTitle(payload);
 return payload.status==='rumor'?name+' · Rumor':name;
}
// Preserve explicit event names only; never guess a DLC or region from a title.
export function releaseNotes(payload,locale='pt-BR'){
 const key=clean(payload.title).normalize('NFKC').toLowerCase();
 const event=key==='evangelion pack — sonic racing: crossworlds'?'EVANGELION Pack':'';
 const unavailable=payload.translationMissing?({en:'Article in Portuguese',es:'Artículo en portugués'}[locale]??''):'';
 return [event,unavailable].filter(Boolean);
}
// Keep event-specific context available outside the compact visible title.
export function releaseDetails(payload){
 const original=clean(payload.title),region=clean(payload.region);
 return [original,region,payload.status==='rumor'?'Rumor':''].filter(Boolean).join(' · ');
}
