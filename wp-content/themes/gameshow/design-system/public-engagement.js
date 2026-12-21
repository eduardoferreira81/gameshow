(() => {
 'use strict';
 const script=document.currentScript,review=script?.dataset.review==='yes';
 const locale=['pt-BR','en','es'].includes(document.documentElement.lang)?document.documentElement.lang:'pt-BR';
 const path=script?.dataset.path||location.pathname;
 if(!/^\/(?:[a-z0-9-]+\/)*$/.test(path))return;
 const url=new URL(path,location.origin);
 if(locale!=='pt-BR')url.searchParams.set('lang',locale);
 let session='';
 if(!review&&script?.dataset.track==='yes'&&navigator.doNotTrack!=='1'&&!navigator.globalPrivacyControl)try{
  session=sessionStorage.getItem('gs-visit')||'';
  if(!/^[a-f0-9]{32}$/.test(session)){
   const bytes=crypto.getRandomValues(new Uint8Array(16));
   session=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   sessionStorage.setItem('gs-visit',session);
  }
 }catch{session='';}
 const record=(type,extra={})=>{
  if(review||script?.dataset.track!=='yes'||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||!session)return;
  const payload=JSON.stringify({type,path,locale,session,...extra});
  if(type==='engagement'&&navigator.sendBeacon){
   navigator.sendBeacon('/api/public/analytics',new Blob([payload],{type:'application/json'}));return;
  }
  fetch('/api/public/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:payload,keepalive:true,credentials:'omit'}).catch(()=>{});
 };
 let referrer='';try{if(document.referrer)referrer=new URL(document.referrer).origin;}catch{}
 record('view',{referrer});
 let active=document.visibilityState==='visible'?Date.now():0,elapsed=0;
 const flush=()=>{
  if(active){elapsed+=Math.floor((Date.now()-active)/1000);active=0;}
  if(elapsed>0){record('engagement',{seconds:Math.min(1800,elapsed)});elapsed=0;}
 };
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else active=Date.now();});
 addEventListener('pagehide',flush);
 for(const box of document.querySelectorAll('.gs-share')){
  const native=box.querySelector('[data-share="native"]');
  if(native&&navigator.share)native.hidden=false;
  box.addEventListener('click',async e=>{
   const button=e.target.closest('[data-share]');if(!button)return;
   const n=button.dataset.share,link=url.href,title=document.querySelector('main h1')?.textContent?.trim()||document.title,enc=encodeURIComponent;
   if(n==='copy'){
    try{await navigator.clipboard.writeText(link);const s=box.querySelector('[role="status"]');if(s)s.textContent=s.dataset.copied;record('share',{detail:n});}catch{const s=box.querySelector('[role="status"]');if(s)s.textContent='Não foi possível copiar o link.';}
   }else if(n==='native'&&navigator.share){
    try{await navigator.share({title,url:link});record('share',{detail:n});}catch{}
   }else{
    const targets={whatsapp:'https://wa.me/?text='+enc(title+' '+link),telegram:'https://t.me/share/url?url='+enc(link)+'&text='+enc(title),
     facebook:'https://www.facebook.com/sharer/sharer.php?u='+enc(link),x:'https://twitter.com/intent/tweet?url='+enc(link)+'&text='+enc(title)};
    if(targets[n]){window.open(targets[n],'_blank','noopener,noreferrer');record('share',{detail:n});}
   }
  });
 }
})();
