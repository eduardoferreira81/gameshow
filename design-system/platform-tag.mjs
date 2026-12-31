import React from 'react';
const h=React.createElement;
export const tagFamily=(slug,tagStyle)=>{
 const base=tagStyle?.['--gs-tag-base']?.toLowerCase();
 const configured={'#2454a2':'playstation','#237c32':'xbox','#b82030':'nintendo','#0077b6':'sega','#8a4b2d':'atari','#4c477b':'pc'};
 if(configured[base])return configured[base];
 return /playstation|sony|\bps[1-9]/.test(slug)?'playstation':/xbox|microsoft/.test(slug)?'xbox':/nintendo|switch/.test(slug)?'nintendo':/sega/.test(slug)?'sega':/atari/.test(slug)?'atari':/\bpc\b|windows/.test(slug)?'pc':'default';
};
export function Tag({label,color='default',fill='gradient',tagStyle,href}){
 if(label==null||label==='')return null;
 const customColor=typeof color==='string'&&/^#[\da-f]{3,8}$/i.test(color);
 const token=customColor?'custom':String(color).toLowerCase().replace(/[^a-z0-9_-]/g,'');
 const style={...(customColor?{'--gs-tag-base':color,'--gs-tag-accent':`color-mix(in srgb,${color} 48%,white)`,'--gs-tag-fill':`linear-gradient(115deg,${color},color-mix(in srgb,${color} 68%,#111827))`,'--gs-tag-line':color}:{}),...(tagStyle??{})};
 const props={className:`ds-tag gs-platform-tag gs-tag--${token} gs-platform-tag--${token}`, 'data-fill':fill,...(Object.keys(style).length?{style}:{}),...(href?{href}:{})};
 return h(href?'a':'span',props,String(label).toLocaleUpperCase('pt-BR'));
}
export function ArticleTaxonomy({article}){
 const tags=[...(article.platformTags??[]),...(article.editorialTags??[])];
 if(!tags.length)return null;
 return h('div',{className:'gs-platform-tags','aria-label':'Plataformas e marcadores'},...tags.map((tag,i)=>h(Tag,{key:tag.slug+'-'+i,label:tag.title,color:tagFamily(tag.slug,tag.style),fill:'gradient',tagStyle:tag.style})));
}
