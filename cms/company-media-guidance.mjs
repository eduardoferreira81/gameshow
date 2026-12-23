import seed from './company-media-guidance.json' with {type:'json'};

const decisions=['review','conditional','restricted'];
const short=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const https=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
export function validCompanyGuidance(g){
 if(!g||typeof g!=='object'||!decisions.includes(g.decision))return false;
 if(!short(g.instructions,5000)||!short(g.scope,1000))return false;
 if(!['press-material','own-gameplay','any-verified'].includes(g.origin)||
   !['public','press','registered','invited','unknown'].includes(g.access)||typeof g.accessConfirmed!=='boolean')return false;
 if(g.evidenceUrl&&!https(g.evidenceUrl))return false;
 if(g.checkedAt&&!Number.isFinite(Date.parse(g.checkedAt)))return false;
 return g.decision!=='conditional'||(https(g.evidenceUrl)&&short(g.checkedAt,40)&&Number.isFinite(Date.parse(g.checkedAt)));
}
export const companyGuidanceSeed=seed;
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function guidanceSeedFor(name){
 const key=normalize(name);
 return seed.find(s=>[s.name,...(s.aliases??[])].some(n=>normalize(n)===key))??null;
}
export function relevantCompanyGuidance(companies,sources,media=[]){
 const slugs=new Set([...sources.map(s=>s.sourceSlug),...media.map(m=>m.payload?.companySlug)].filter(Boolean));
 const hosts=new Set(sources.flatMap(s=>{try{return [new URL(s.url).hostname.replace(/^www\./,'')];}catch{return [];}}));
 return companies.filter(r=>r.payload?.category==='company'&&validCompanyGuidance(r.payload.mediaGuidance)&&
  (slugs.has(r.slug)||(()=>{try{return hosts.has(new URL(r.payload.url).hostname.replace(/^www\./,''));}catch{return false;}})()))
  .map(r=>({id:r.slug,name:r.payload.name,...r.payload.mediaGuidance}));
}
// Guidance never grants image rights. Existing, individually verified media remains mandatory.
export function dotMediaCandidates(media,companies){
 const bySlug=new Map(companies.filter(r=>r.payload?.category==='company').map(r=>[r.slug,r.payload.mediaGuidance]));
 return media.filter(m=>{
  const g=bySlug.get(m.payload?.companySlug);
  if(g===undefined||g===null)return true;
  if(!validCompanyGuidance(g)||g.decision!=='conditional'||g.access==='unknown')return false;
  if(g.access!=='public'&&!g.accessConfirmed)return false;
  return g.origin==='any-verified'||m.payload?.originKind===g.origin;
 });
}
