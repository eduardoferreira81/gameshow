import seed from './company-news-channels.json' with {type:'json'};

// This directory is for the editorial assistant's discovery only. It must never
// enable the newsroom worker or act as evidence of image rights or recent news.
export function validNewsChannels(value){
 if(!Array.isArray(value)||value.length>30)return false;
 const seen=new Set();
 return value.every(v=>{
  if(typeof v!=='string'||v.length>500||v.trim()!==v)return false;
  try{
   const u=new URL(v);
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||
      /^(localhost|[\d.]+|\[.*\]|.*\.local|.*\.internal)$/i.test(u.hostname)||seen.has(u.href))return false;
   seen.add(u.href);return true;
  }catch{return false;}
 });
}
export function companyNewsChannels(record){
 if(record?.payload?.category!=='company')return record;
 const entry=Object.hasOwn(seed.companies,record.slug)?seed.companies[record.slug]:null;
 // Match the stable slug and company name; never transfer a channel to a different company.
 const matches=entry&&entry.name.trim().toLowerCase()===String(record.payload.name??'').trim().toLowerCase();
 const suggested=matches?entry.channels:[];
 const overridden=Array.isArray(record.payload.newsChannels);
 const urls=overridden?record.payload.newsChannels:suggested.map(c=>c.url);
 const checks=new Map(suggested.map(c=>[c.url,c]));
 return {...record,payload:{...record.payload,newsChannels:urls},newsChannelAudit:urls.map(url=>{
  const row=checks.get(url);
  return row?{...row}:{url,kind:'unknown',access:'unchecked'};
 }),newsChannelOrigin:overridden?'custom':matches?'directory':'missing'};
}
