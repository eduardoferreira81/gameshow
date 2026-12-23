import {validId,videoEmbed} from '../editor/blocks.mjs';
const str=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
export function httpsUrl(v){
 try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
  !/^(localhost|[\d.]+|\[.*\]|.*\.local|.*\.internal)$/i.test(u.hostname)?u.href:null;}catch{return null;}
}
export function validOffer(p){
 return !!p&&str(p.title,160)&&str(p.store,120)&&httpsUrl(p.url)&&
  typeof p.price==='number'&&Number.isFinite(p.price)&&p.price>=0&&p.price<=1000000&&
  ['BRL','USD','EUR'].includes(p.currency)&&str(p.evidence,1000)&&
  typeof p.checkedAt==='string'&&Number.isFinite(Date.parse(p.checkedAt))&&
  typeof p.enabled==='boolean'&&typeof p.affiliate==='boolean'&&
  (!p.expiresAt||Number.isFinite(Date.parse(p.expiresAt)));
}
export function activeOffer(p,now=Date.now()){
 return validOffer(p)&&p.enabled&&Date.parse(p.checkedAt)<=now&&(!p.expiresAt||Date.parse(p.expiresAt)>now);
}
export function validVideoRights(p){
 return !!p&&videoEmbed(p.url)&&str(p.channel,180)&&str(p.holder,180)&&str(p.evidence,1000)&&
  str(p.conditions,2000)&&p.humanVerified===true&&p.embedAllowed===true;
}
export function validMediaAttribution(p){
 return !!p&&str(p.holder,200)&&httpsUrl(p.sourceUrl)&&str(p.license,240)&&str(p.proof,1000)&&str(p.credit,240);
}
export function offerKey(id){return validId(id)&&('offer-'+id).length<=120?'offer-'+id:null;}
export function videoKey(id){return validId(id)&&('video-rights-'+id).length<=120?'video-rights-'+id:null;}
