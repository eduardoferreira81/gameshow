'use strict';
// Shared defaults and validation. The published CMS record overrides these defaults.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GSSiteMenu=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const locales=['pt-BR','en','es'],groups=['explore','archive','gameshow','institutional'];
 const groupLabels={explore:{'pt-BR':'Explore',en:'Explore',es:'Explora'},archive:{'pt-BR':'Acervo',en:'Archive',es:'Archivo'},gameshow:{'pt-BR':'Gameshow',en:'Gameshow',es:'Gameshow'},institutional:{'pt-BR':'Institucional',en:'About',es:'Institucional'}};
 const routes=[
  ['noticias','Notícias','News','Noticias'],['reviews','Reviews','Reviews','Reseñas'],['analises','Análises','Analysis','Análisis'],
  ['guias','Guias','Guides','Guías'],['lancamentos','Lançamentos','Releases','Lanzamientos'],
  ['retro-lab','Retro Lab','Retro Lab','Retro Lab'],['especiais','Especiais','Features','Especiales'],
  ['hardware','Hardware','Hardware','Hardware'],['consoles','Plataformas','Platforms','Plataformas'],['redacao','Redação','Newsroom','Redacción'],['creditos','Créditos','Credits','Créditos'],
  ['sobre','Sobre','About','Acerca de'],['principios-editoriais','Princípios editoriais','Editorial principles','Principios editoriales'],['como-avaliamos','Como avaliamos','How we review','Cómo evaluamos'],['fontes-e-apuracao','Fontes e apuração','Sources and reporting','Fuentes y verificación'],['correcoes','Correções','Corrections','Correcciones'],['publicidade','Publicidade','Advertising','Publicidad'],['privacidade','Privacidade','Privacy','Privacidad'],['termos-de-uso','Termos de uso','Terms of use','Términos de uso'],['acessibilidade','Acessibilidade','Accessibility','Accesibilidad'],['contato','Contato','Contact','Contacto']
 ];
 const entries=routes.map(([id,pt,en,es])=>({id,href:id==='consoles'?'/plataformas/':'/'+id+'/',labels:{'pt-BR':pt,en,es},enabled:true,parent:''}));
 const defaults=()=>({header:entries.slice(0,10).map(item=>({...item,labels:{...item.labels}})),
  footer:[['explore',['noticias','reviews','analises','guias']],['archive',['lancamentos','consoles','retro-lab','especiais']],['gameshow',['redacao','hardware']],['institutional',['creditos','sobre','principios-editoriais','como-avaliamos','fontes-e-apuracao','correcoes','publicidade','privacidade','termos-de-uso','acessibilidade','contato']]]
   .flatMap(([group,ids])=>ids.map(id=>{const item=entries.find(e=>e.id===id);return {...item,labels:{...item.labels},group};}))});
 const institutionalIds=new Set(['creditos','sobre','principios-editoriais','como-avaliamos','fontes-e-apuracao','correcoes','publicidade','privacidade','termos-de-uso','acessibilidade','contato']);
 function normalize(value){if(!valid(value))return defaults();return {header:value.header.map(i=>({...i,labels:{...i.labels}})),footer:value.footer.map(i=>({...i,labels:{...i.labels},group:institutionalIds.has(i.id)?'institutional':i.group}))};}
 function safeHref(value){
  if(typeof value!=='string'||value.length>250||value!==value.trim()||/[\s\\\u0000-\u001f\u007f<>"']/u.test(value))return false;
  if(/^\/(?!\/)/.test(value)){
   if(/%(?:2f|5c|2e|00|0a|0d)/i.test(value)||/(?:^|\/)\.\.?($|\/|[?#])/.test(value))return false;
   try{const u=new URL(value,'https://gameshow.invalid');return u.origin==='https://gameshow.invalid'&&!/^\/(?:api|assets|cms-media|wp-content|redacao\/admin)(?:\/|$)/i.test(u.pathname);}catch{return false;}
  }
  if(!/^https:\/\//i.test(value))return false;
  try{const u=new URL(value);return u.protocol==='https:'&&Boolean(u.hostname)&&!u.username&&!u.password;}catch{return false;}
 }
 const validLabel=s=>typeof s==='string'&&s===s.trim()&&s.length>0&&s.length<=48&&!/[\u0000-\u001f\u007f]/u.test(s);
 function validList(items,footer){
  if(!Array.isArray(items)||items.length>24)return false;
  if(!items.every(item=>item&&typeof item==='object'&&!Array.isArray(item)&&
   typeof item.id==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(item.id)&&safeHref(item.href)&&
   typeof item.enabled==='boolean'&&item.labels&&typeof item.labels==='object'&&locales.every(l=>validLabel(item.labels[l]))&&
   typeof item.parent==='string'&&(!footer||groups.includes(item.group))))return false;
  if(new Set(items.map(i=>i.id)).size!==items.length)return false;
  return items.every(i=>!i.parent||(!footer&&items.some(p=>p.id===i.parent&&p.id!==i.id&&!p.parent)));
 }
 function valid(value){return !!value&&typeof value==='object'&&validList(value.header,false)&&validList(value.footer,true)&&JSON.stringify(value).length<=16000;}
 function visible(items){return items.filter(i=>i.enabled&&!i.parent).map(i=>({...i,children:items.filter(c=>c.enabled&&c.parent===i.id)}));}
 return {defaults,valid,normalize,visible,safeHref,groups,groupLabels,locales};
});
