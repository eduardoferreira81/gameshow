import platformTags from '../wp-content/themes/gameshow/design-system/platform-tags.js';
import {calendarDate} from '../design-system/calendar.mjs';

// Calendar dates are editorial civil dates, not timestamps. Use the Brazilian
// portal's day boundary and never infer a missing or approximate date.
export function releaseGroups(records,now=new Date()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const valid=records.filter(r=>calendarDate(r.payload?.date));
 const future=valid.filter(r=>r.payload.date>=today).sort((a,b)=>a.payload.date.localeCompare(b.payload.date));
 const past=valid.filter(r=>r.payload.date<today).sort((a,b)=>b.payload.date.localeCompare(a.payload.date));
 return {future,past};
}

const publishedAt=a=>{
  const value=Date.parse(a.published_at??'');
  return Number.isFinite(value)?value:-Infinity;
};
const hasApprovedImage=a=>Boolean(a.media?.assetPath);
const canonicalHomeTitles=new Map([
 ['analysis',new Set(['análises em destaque'])],
 ['guides',new Set(['guias em destaque'])],
]);
export function homeSectionTitle(key,value,fallback){
 const title=typeof value==='string'?value.trim():'';
 if(canonicalHomeTitles.get(key)?.has(title.toLocaleLowerCase('pt-BR')))return key==='analysis'?'Análises':'Guias';
 return title||fallback;
}

// Automated homepage selection: newest approved image leads; fresh news gets a
// rail slot when it is among the six newest illustrated stories, then sections vary.
export function selectHomeStories(articles,limit=3){
 const distinct=[...new Map(articles.filter(a=>typeof a.slug==='string').map(a=>[a.slug,a])).values()];
 const ordered=distinct.map((article,index)=>({article,index})).sort((a,b)=>
  publishedAt(b.article)-publishedAt(a.article)||a.index-b.index
 ).map(({article})=>article);
 const hero=ordered.find(hasApprovedImage)??ordered[0]??null;
 const candidates=ordered.filter(a=>a.slug!==hero?.slug);
 const rail=[],usedSlugs=new Set(hero?[hero.slug]:[]),usedTypes=new Set(hero?.content_type?[hero.content_type]:[]);
 const news=candidates.find(a=>a.content_type==='news'&&hasApprovedImage(a));
 const newsRank=news?ordered.findIndex(a=>a.slug===news.slug):-1;
 if(news&&newsRank>=0&&newsRank<6&&rail.length<limit){rail.push(news);usedSlugs.add(news.slug);usedTypes.add(news.content_type);}
 for(const article of candidates){
  if(rail.length>=limit)break;
  if(usedSlugs.has(article.slug)||!hasApprovedImage(article)||usedTypes.has(article.content_type))continue;
  rail.push(article);usedSlugs.add(article.slug);usedTypes.add(article.content_type);
 }
 for(const article of candidates){
  if(rail.length>=limit)break;
  if(usedSlugs.has(article.slug))continue;
  rail.push(article);usedSlugs.add(article.slug);
 }
 return {hero,rail};
}

const values=(a,key)=>Array.isArray(a?.metadata?.[key])?a.metadata[key]:[];
const normal=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
export const isSpecialFeature=a=>a.metadata?.specialFeature??[...values(a,'tags'),...values(a,'tagSlugs')].some(t=>['especial','especiais','special'].includes(normal(t)));
export const displayHeadline=a=>a.metadata?.headline?.trim()||a.title;
export const coverFocus=a=>['top','bottom','left','right'].includes(a.metadata?.coverFocus)?a.metadata.coverFocus:'center';
const overlap=(a,b)=>a.some(x=>b.includes(x));
const platformKey=v=>{const name=normal(v);return platformTags.aliases[name]??name.replace(/\s+/g,'-');};
const platforms=a=>[...values(a,'platformSlugs'),...values(a,'platforms'),a.metadata?.console].map(platformKey).filter(Boolean);
export function relatedStories(article,candidates,gameRecords=[],limit=4){
 const gameCompany=new Map(gameRecords.map(r=>[r.slug,r.payload.companySlug??r.payload.company??r.payload.publisherSlug??'']));
 const m=article.metadata??{},preferred=values(article,'related');
 const company=a=>normal(a.metadata?.company??gameCompany.get(a.metadata?.game));
 const score=a=>{
  if(preferred.includes(a.slug))return 1000-preferred.indexOf(a.slug);
  let n=0;
  if(m.game&&m.game===a.metadata?.game)n+=100;
  if(overlap(platforms(article),platforms(a)))n+=25;
  if(company(article)&&company(article)===company(a))n+=15;
  if(overlap(values(article,'tagSlugs'),values(a,'tagSlugs')))n+=5;
  if(article.content_type&&article.content_type===a.content_type)n+=10;
  return n;
 };
 return candidates.filter(a=>a.slug!==article.slug).sort((a,b)=>score(b)-score(a)||String(b.published_at??'').localeCompare(String(a.published_at??''))).slice(0,limit);
}

// Pick the newest available story from each section, excluding the section
// the reader is already browsing. Input order is preserved for ranked lists.
export function onePerOtherSection(currentType,candidates){
 const selected=[],seen=new Set();
 for(const article of candidates){
  const type=article.railSection??article.content_type;
  if(!type||(currentType==='special'?isSpecialFeature(article):type===currentType)||seen.has(type))continue;
  seen.add(type);selected.push(article);
 }
 return selected;
}
