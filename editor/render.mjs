import {EditorialBlock} from '../design-system/editorial-blocks.mjs';
import React from 'react';
import {ArticleImage} from '../design-system/article-media.mjs';
import {validateDocument,safeEditorLink} from './document.mjs';
const h=React.createElement;
export function renderEditorialDocument(raw,assets=new Map(),{omitImages=false,commerce={}}={}){
 let doc;try{doc=validateDocument(raw).document;}catch{return null;}
 const tags={paragraph:'p',bulletList:'ul',orderedList:'ol',listItem:'li',blockquote:'blockquote',hardBreak:'br'};
 function render(n,key){
  if(n.type==='text'){
   let result=n.text;
   for(const [i,m] of (n.marks??[]).entries()){
    const tag={bold:'strong',italic:'em',underline:'u',link:'a'}[m.type];
    result=h(tag,m.type==='link'?{key:i,href:safeEditorLink(m.attrs.href),rel:'noopener noreferrer'}:{key:i},result);
   }
   return h(React.Fragment,{key},result);
  }
  if(n.type==='editorialBlock')return h(EditorialBlock,{key,kind:n.attrs.kind,data:n.attrs.data,assets,commerce});
  if(n.type==='editorialImage'){
   if(omitImages)return null;
   const asset=assets.get(n.attrs.media);
   return asset?h(ArticleImage,{key,image:{...asset,caption:n.attrs.caption,alt:n.attrs.alt||asset.alt}}):null;
  }
  const children=(n.content??[]).map((c,i)=>render(c,key+'.'+i));
  if(n.type==='doc')return h(React.Fragment,{key},children);
  const tag=n.type==='heading'?'h'+n.attrs.level:tags[n.type];
  return h(tag,{key,...(n.type==='orderedList'?{start:n.attrs.start}:{})},...children);
 }
 return render(doc,'doc');
}
