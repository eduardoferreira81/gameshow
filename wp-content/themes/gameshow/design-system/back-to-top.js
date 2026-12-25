(()=>{
 const root=document.documentElement;
 if(document.getElementById('gs-back-to-top'))return;
 const labels={en:'Back to top',es:'Volver arriba','pt-BR':'Voltar ao topo'};
 const button=document.createElement('button');
 button.id='gs-back-to-top';
 button.className='gs-back-to-top';
 button.type='button';
 button.setAttribute('aria-label',labels[root.lang]??labels['pt-BR']);
 button.title=button.getAttribute('aria-label');
 button.hidden=true;
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 14 7-7 7 7M12 7v12"/></svg>';
 document.body.append(button);
 let scheduled=false;
 const update=()=>{
  scheduled=false;
  button.hidden=window.scrollY<420;
 };
 window.addEventListener('scroll',()=>{
  if(scheduled)return;
  scheduled=true;
  window.requestAnimationFrame(update);
 },{passive:true});
 update();
 button.addEventListener('click',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
})();
