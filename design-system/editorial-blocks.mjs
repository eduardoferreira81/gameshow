import React from 'react';
import {ArticleGallery} from './article-media.mjs';
import {videoEmbed} from '../editor/blocks.mjs';
import {activeOffer,validVideoRights} from '../cms/editorial-commerce.mjs';
const h=React.createElement;
export function EditorialBlock({kind,data,assets=new Map(),commerce={}}){
 if(kind==='gallery'){
  const images=data.media.map(id=>assets.get(id)).filter(Boolean);
  return images.length===data.media.length?h('section',{className:'gs-editorial-block'},data.caption&&h('p',null,data.caption),h(ArticleGallery,{images})):null;
 }
 if(kind==='video'){
  const r=commerce.videos?.get(data.rights),src=videoEmbed(data.url);
  if(!src||!validVideoRights(r)||videoEmbed(r.url)!==src)return null;
  return h('figure',{className:'gs-editorial-block gs-editorial-video'},
   h('iframe',{src,title:'Vídeo de '+r.channel,loading:'lazy',allowFullScreen:true,
    allow:'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
    referrerPolicy:'strict-origin-when-cross-origin'}),
   h('figcaption',null,'Vídeo · ',h('a',{href:r.url,rel:'noopener noreferrer'},r.channel),' · '+r.holder));
 }
 if(kind==='callout')return h('aside',{className:'gs-editorial-block gs-editorial-callout'},h('h2',null,data.title),h('p',null,data.text));
 if(kind==='editions')return h('div',{className:'gs-editorial-block gs-editorial-table'},h('table',null,
  h('caption',null,'Comparação de edições'),h('thead',null,h('tr',null,h('th',{scope:'col'},'Edição'),h('th',{scope:'col'},'Recursos'))),
  h('tbody',null,...data.rows.map((r,i)=>h('tr',{key:i},h('th',{scope:'row'},r.name),h('td',null,r.features))))));
 if(kind==='related'){
  const rows=data.articles.map(id=>commerce.articles?.get(id)).filter(Boolean);
  return rows.length?h('aside',{className:'gs-editorial-block'},h('h2',null,'Matérias relacionadas'),h('ul',null,...rows.map(a=>h('li',{key:a.slug},h('a',{href:'/materias/'+a.slug+'/'},a.title))))):null;
 }
 if(kind==='prices'||kind==='purchase'){
  const ids=kind==='prices'?data.offers:[data.offer];
  const rows=ids.map(id=>[id,commerce.offers?.get(id)]).filter(([,p])=>activeOffer(p));
  if(!rows.length||!commerce.article)return null;
  const link=(id,p)=>h('a',{href:'/comprar/'+id+'/?materia='+commerce.article,rel:p.affiliate?'sponsored nofollow noopener':'noopener'},'Ver oferta');
  const price=p=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:p.currency}).format(p.price);
  const disclosure=rows.some(([,p])=>p.affiliate)&&h('p',null,'O portal pode receber comissão por compras feitas pelos links de afiliados.');
  if(kind==='purchase'){const [id,p]=rows[0];return h('aside',{className:'gs-editorial-block'},h('h2',null,p.title),h('p',null,p.store+' · '+price(p)),link(id,p),disclosure);}
  return h('section',{className:'gs-editorial-block gs-editorial-table'},h('table',null,h('caption',null,'Preços por loja'),
   h('thead',null,h('tr',null,...['Edição','Loja','Preço consultado','Oferta'].map(v=>h('th',{key:v,scope:'col'},v)))),
   h('tbody',null,...rows.map(([id,p])=>h('tr',{key:id},h('th',{scope:'row'},p.title),h('td',null,p.store),h('td',null,price(p)+' · '+p.checkedAt.slice(0,10)),h('td',null,link(id,p)))))),disclosure);
 }
 return null;
}
