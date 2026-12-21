(function(root){
 'use strict';
 let active=false;
 function ask({title='Confirmar',description='',fields=[],confirmLabel='Confirmar',danger=false}={}){
  if(active)return Promise.resolve(null);
  active=true;
  return new Promise(resolve=>{
   const previous=document.activeElement,d=document.createElement('dialog'),f=document.createElement('form');
   d.className='gs-ui-dialog';d.setAttribute('aria-label',title);
   function el(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
   f.append(el('h2',title));if(description)f.append(el('p',description));
   const inputs={};
   for(const field of fields){
    const label=el('label',field.label),input=el(field.type==='textarea'?'textarea':'input');
    if(field.type!=='textarea')input.type=field.type||'text';
    if(field.type==='checkbox')input.checked=!!field.value;else input.value=field.value||'';
    input.required=!!field.required;if(field.minLength)input.minLength=field.minLength;
    label.append(input);f.append(label);inputs[field.name]=input;
   }
   const actions=el('div');actions.className='nr-actions';
   const cancel=el('button','Cancelar'),submit=el('button',confirmLabel);
   cancel.type='button';submit.type='submit';if(danger)submit.dataset.variant='danger';
   cancel.onclick=()=>d.close();actions.append(cancel,submit);f.append(actions);d.append(f);document.body.append(d);
   let result=null;
   f.onsubmit=e=>{e.preventDefault();result=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.type==='checkbox'?v.checked:v.value]));d.close();};
   d.addEventListener('close',()=>{active=false;d.remove();previous?.focus();resolve(result);},{once:true});
   d.showModal();(Object.values(inputs)[0]||cancel).focus();
  });
 }
 async function confirmAction(message){return !!await ask({title:message});}
 async function input(message,value='',options={}){const result=await ask({title:message,fields:[{name:'value',label:options.label||'Resposta',value,...options}]});return result?.value??null;}
 root.GSDialog={ask,confirm:confirmAction,input};
})(window);
