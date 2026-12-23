const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function canonical(s){
 try{const u=new URL(s);if(u.protocol!=='https:')return null;
  u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(?:fbclid|gclid)$/i.test(k))u.searchParams.delete(k);
  return u.href.replace(/\/$/,'');
 }catch{return null;}
}
export function duplicateCandidate(item,articles,exclude=''){
 const urls=new Set([item.url,...(item.urls??[])].map(canonical).filter(Boolean)),title=normalize(item.title);
 return articles.find(a=>{
  if(a.slug===exclude||a.state==='archived')return false;
  const sources=a.metadata?.sources??[];
  if(sources.some(s=>urls.has(canonical(s.url))))return true;
  const other=normalize(a.title);
  if(title.length>=16&&title===other)return true;
  const x=new Set(title.split(' ').filter(w=>w.length>=3)),y=new Set(other.split(' ').filter(w=>w.length>=3));
  const shared=[...x].filter(w=>y.has(w)).length;
  return shared>=4&&shared/Math.max(x.size,y.size)>=0.85;
 })??null;
}
