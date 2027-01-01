(() => {
 'use strict';
 const locale=document.documentElement.lang||'pt-BR';
 const labels={en:['Searching…','No results found.','Search unavailable.'],es:['Buscando…','Sin resultados.','Búsqueda no disponible.'],
  'pt-BR':['Buscando…','Nenhum resultado encontrado.','Busca indisponível.']};
 const words=labels[locale]||labels['pt-BR'];
 for(const details of document.querySelectorAll('.gs-header-search')){
  const input=details.querySelector('input[type=search]'),results=details.querySelector('.gs-header-search__results');
  const disclosure=details.tagName==='DETAILS';
  let timer,controller;
  if(disclosure){
   details.addEventListener('toggle',()=>{if(details.open)input.focus();else{clearTimeout(timer);controller?.abort();}});
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&details.open){details.open=false;details.querySelector('summary').focus();}});
   document.addEventListener('click',e=>{if(details.open&&!details.contains(e.target))details.open=false;});
  }else input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';results.replaceChildren();input.blur();}});
  input.addEventListener('input',()=>{
   clearTimeout(timer);controller?.abort();results.replaceChildren();
   const q=input.value.trim();if(q.length<2)return;
   timer=setTimeout(async()=>{
    controller=new AbortController();results.textContent=words[0];
    try{
     const res=await fetch('/api/public/search?'+new URLSearchParams({q,lang:locale}),{signal:controller.signal});
     if(!res.ok)throw Error();
     const data=await res.json();results.replaceChildren();
     if(!data.length){results.textContent=words[1];return;}
     const list=document.createElement('ul');
     for(const item of data){
      if(!/^\/(?:materias\/[a-z0-9-]+\/|plataformas\/[a-z0-9-]+\/ficha\/)$/.test(item.href))continue;
      const li=document.createElement('li'),a=document.createElement('a');a.href=item.href;
      if(locale!=='pt-BR')a.searchParams.set('lang',locale);
      a.textContent=item.title;li.append(a);list.append(li);
     }
     results.append(list);
    }catch(e){if(e.name!=='AbortError')results.textContent=words[2];}
   },250);
  });
 }
})();
