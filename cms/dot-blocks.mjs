import {validateBlock,blockReferences,videoEmbed} from '../editor/blocks.mjs';
import {validateDocument} from '../editor/document.mjs';
import {activeOffer,validVideoRights} from './editorial-commerce.mjs';
// The model may reference only the catalog supplied for this task.
export function dotDocument(body,proposals,catalog){
 if(!Array.isArray(proposals)||!proposals.length||proposals.length>12)return null;
 const paragraphs=body.split('\n').filter(Boolean).map(text=>({type:'paragraph',content:[{type:'text',text}]}));
 const inserts=new Map();
 for(const p of proposals){
  try{
   if(!Number.isInteger(p.after)||p.after<0||p.after>=paragraphs.length)continue;
   const data=validateBlock(p.kind,p.data);
   const refs=blockReferences({content:[{type:'editorialBlock',attrs:{kind:p.kind,data}}]});
   if(refs.media.some(id=>!catalog.media.has(id))||refs.offers.some(id=>!catalog.offers.has(id))||
    refs.articles.some(id=>!catalog.articles.has(id))||
    refs.videos.some(id=>!catalog.videos.has(id)||videoEmbed(catalog.videos.get(id).url)!==videoEmbed(data.url)))continue;
   const list=inserts.get(p.after)??[];list.push({type:'editorialBlock',attrs:{kind:p.kind,data}});inserts.set(p.after,list);
  }catch{}
 }
 if(!inserts.size)return null;
 return validateDocument({type:'doc',content:paragraphs.flatMap((p,i)=>[p,...(inserts.get(i)??[])])}).document;
}
export function dotCatalog(media,settings,articles){
 return {media:new Map(media.map(r=>[r.slug,r.payload])),
  offers:new Map(settings.filter(r=>r.slug.startsWith('offer-')&&activeOffer(r.payload)).map(r=>[r.slug.slice(6),r.payload])),
  videos:new Map(settings.filter(r=>r.slug.startsWith('video-rights-')&&validVideoRights(r.payload)).map(r=>[r.slug.slice(13),r.payload])),
  articles:new Map(articles.map(r=>[r.slug,r.title]))};
}
