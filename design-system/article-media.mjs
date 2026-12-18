import React from 'react';
const h=React.createElement;
export const safeMediaPath=value=>value==='/assets/next-level/media/platform-illustration-v1.webp'?value:typeof value==='string'&&/^\/cms-media\/[a-f0-9]{64}\.(png|jpg|webp)$/.test(value)?value:null;
export function mediaLayoutFor(type,layout,count) {
  if(count<2)return 'cover';
  if(['cover','gallery','inline'].includes(layout))return layout;
  return ['review','analysis','guide','retro'].includes(type)?'inline':'gallery';
}
export function ArticleImage({image,priority=false}) {
  if(!safeMediaPath(image?.assetPath))return null;
  return h('figure',{className:'ds-article-image'},
    h('img',{src:image.assetPath,alt:image.alt??'',loading:priority?'eager':'lazy',decoding:'async'}),
    image.credit&&h('figcaption',null,image.credit));
}
export function ArticleGallery({images}) {
  const valid=images.filter(i=>safeMediaPath(i?.assetPath));
  if(!valid.length)return null;
  if(valid.length===1)return h(ArticleImage,{image:valid[0],priority:true});
  return h('section',{className:'ds-gallery','data-ds-gallery':'', 'aria-label':'Galeria de imagens'},
    h('div',{className:'ds-gallery__slides'},...valid.map((image,i)=>
      h('div',{key:i,'data-gallery-slide':''},h(ArticleImage,{image,priority:i===0})))),
    h('div',{className:'ds-gallery__controls',hidden:true},
      h('button',{type:'button','data-gallery-prev':'','aria-label':'Imagem anterior'},'←'),
      h('span',{'data-gallery-status':'','aria-live':'polite','aria-atomic':'true'}),
      h('button',{type:'button','data-gallery-next':'','aria-label':'Próxima imagem'},'→'),
      h('button',{type:'button','data-gallery-zoom':''},'Ampliar')),
    h('dialog',{className:'ds-gallery__dialog','aria-label':'Imagem ampliada'},
      h('button',{type:'button','data-gallery-close':''},'Fechar'),h('div',{'data-gallery-zoom-content':''})));
}
