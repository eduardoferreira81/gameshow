import {validDay} from './editorial-policy.mjs';

// Audited against the public articles and their "Fontes e créditos" on
// 2026-12-25. These are read-only recovery records, not new publications.
// The source and the exact published claim must still be present. Explicit
// structured events supersede recovery. Conflicting or incomplete dates
// (Sonic DLC, Japanese ARIA console date, HARUKA, AfterZero) are not inferred.
const recovered={
 'console-archives-raiden-dx-lancamento':[
  {key:'console-archives-raiden-dx',title:'Console Archives: RAIDEN DX',date:'2026-12-24',platforms:['PlayStation 5','Nintendo Switch 2'],sourceUrl:'https://www.hamster.co.jp/en/release/10288/',claim:'Console Archives RAIDEN DX chega digitalmente em 24 de dezembro de 2026'}],
 'aria-blue-natsuoto-adiado-fevereiro-2027':[
  {key:'aria-blue-natsuoto-steam',title:'ARIA BLUE I. Natsuoto (Steam)',date:'2027-02-24',platforms:['PC'],sourceUrl:'https://store.steampowered.com/app/5206840/ARIA_BLUE_I_%E5%A4%8F%E9%9F%B3/',claim:'A loja da Steam registra 24 de fevereiro de 2027'}],
 'stellar-warfare-versao-1-0-maio-2027':[
  {key:'stellar-warfare-1-0',title:'Stellar Warfare 1.0',date:'2027-05-07',platforms:['PC'],sourceUrl:'https://store.steampowered.com/app/1113030/Stellar_Warfare/',claim:'7 de maio de 2027 a saída de Stellar Warfare do acesso antecipado'}],
 'sunny-grove-adiado-junho-2027':[
  {key:'sunny-grove',title:'Sunny Grove',date:'2027-06-22',platforms:['PC'],sourceUrl:'https://www.gamespress.com/Steam-Cancels-Next-Fest-Cute-Platformer-Sunny-Grove-Delayed',claim:'ShortGameMania adiou Sunny Grove para 22 de junho de 2027'}]
};
export const recoveryArticleSlugs=Object.keys(recovered);
const slug=v=>typeof v==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const normalized=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
const platformKey=v=>normalized(v).replace(/^ps([1-5])$/,'playstation $1');
function sourceKey(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.hostname.replace(/^www\./,'')+decodeURIComponent(u.pathname).replace(/\/$/,'')+u.search:null;}catch{return null;}
}
export function articleReleaseEvents(article){
 const m=article.metadata??{};
 const explicit=Array.isArray(m.releaseEvents)?m.releaseEvents:[];
 if(explicit.length)return explicit.filter(e=>e&&slug(e.key)&&validDay(e.date)&&typeof e.title==='string'&&e.title.trim())
  .map(e=>({...e,gameSlug:e.gameSlug||(slug(m.game)?m.game:''),platforms:Array.isArray(e.platforms)?e.platforms:[]}));
 if(m.releaseRecoveryDismissed||!['official','confirmed','updated'].includes(article.fact_state??article.factState))return [];
 const body=String(article.body??'').replace(/\s+/g,' ');
 return (recovered[article.slug]??[]).flatMap(({claim,...event})=>{
  if(!body.includes(claim))return [];
  const source=(m.sources??[]).find(s=>s.kind==='primary'&&s.evidence?.trim()&&sourceKey(s.url)===sourceKey(event.sourceUrl));
  return source?[{...event,sourceUrl:source.url,status:'confirmed',gameSlug:slug(m.game)?m.game:'',region:''}]:[];
 });
}
// Newest article wins for the same release identity / platform / region.
// Explicit manual records are passed first, preserving editorial overrides.
// Different platform or regional dates are independent entries.
export function mergeReleaseRecords(records){
 const identities=new Set(),exact=new Set(),result=[];
 for(const record of records){
  const p=record.payload;
  if(!p||!validDay(p.date)||typeof p.title!=='string'||!p.title.trim())continue;
  const platforms=Array.isArray(p.platforms)?[...new Set(p.platforms.filter(v=>typeof v==='string'&&v.trim()))]:[];
  const scope=normalized(p.region)+'|'+platforms.map(platformKey).sort().join(',');
  const identity=(p.key||record.slug)+'|'+scope;
  const duplicate=normalized(p.title)+'|'+p.date+'|'+scope;
  if(identities.has(identity)||exact.has(duplicate))continue;
  identities.add(identity);exact.add(duplicate);
  result.push({...record,payload:{...p,platforms}});
 }
 // A slug can appear in distinct regional/platform entries. React keys must
 // be unique but the underlying release key remains unchanged.
 const counts=new Map();
 return result.map(r=>{
  const count=counts.get(r.slug)??0;counts.set(r.slug,count+1);
  return count?{...r,slug:r.slug+'--'+count}:r;
 }).sort((a,b)=>a.payload.date.localeCompare(b.payload.date)||a.slug.localeCompare(b.slug));
}
