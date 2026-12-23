import React from 'react';
import {isCatalogImage} from '../cms/console-seed.mjs';
const h=React.createElement;
export const safeMediaPath=value=>typeof value==='string'&&(/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(value)||(/^\/assets\/next-level\/media\/[a-z0-9-]+\.webp$/.test(value)&&(/^\/assets\/next-level\/media\/game-(stk|stk2|0ad|supertux|freeciv|openttd|factorio-(14|19|21))\.webp$/.test(value)||isCatalogImage(value))))?value:null;
export function mediaLayoutFor(type,layout,count) {
  if(count<1)return 'cover';
  if(layout==='inline')return 'inline';
  if(count<2)return 'cover';
  if(['cover','gallery'].includes(layout))return layout;
  return 'gallery';
}
const httpsLink=value=>{
  try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}
};
export function ArticleImage({image,priority=false}) {
  if(!safeMediaPath(image?.assetPath))return null;
  const caption=String(image.caption||image.alt||'').trim();
  const credit=String(image.credit||'').trim();
  const source=httpsLink(image.sourceUrl),license=httpsLink(image.licenseUrl);
  return h('figure',{className:'ds-article-image'},
    h('a',{href:image.assetPath,'data-image-zoom':'','aria-label':'Ampliar imagem: '+(image.alt||'Imagem')},
      h('img',{src:image.assetPath,alt:image.alt??'',loading:priority?'eager':'lazy',decoding:'async'})),
    (caption||credit)&&h('figcaption',null,
      caption&&h('span',{className:'ds-article-image__caption'},caption),
      credit&&h('span',{className:'ds-article-image__credit'},'Crédito ',
        source?h('a',{href:source,rel:'noopener noreferrer'},credit):credit,
        license&&h('a',{href:license,rel:'noopener noreferrer'},' · Licença'))));
}
export function ArticleGallery({images}) {
  const valid=images.filter(i=>safeMediaPath(i?.assetPath));
  if(!valid.length)return null;
  if(valid.length===1)return h(ArticleImage,{image:valid[0],priority:true});
  return h('section',{className:'ds-gallery','data-ds-gallery':'','aria-label':'Galeria de imagens'},
    h('div',{className:'ds-gallery__stage'},
      h('div',{className:'ds-gallery__slides'},...valid.map((image,i)=>
        h('div',{key:i,'data-gallery-slide':''},h(ArticleImage,{image,priority:i===0})))),
      h('div',{className:'ds-gallery__controls',hidden:true},
        h('button',{type:'button','data-gallery-prev':'','aria-label':'Imagem anterior'},'←'),
        h('span',{className:'ds-sr-only','data-gallery-status':'','aria-live':'polite','aria-atomic':'true'}),
        h('button',{type:'button','data-gallery-next':'','aria-label':'Próxima imagem'},'→'))));
}
