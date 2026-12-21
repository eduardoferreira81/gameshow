'use strict';
document.querySelectorAll('[data-ds-gallery]').forEach(gallery=>{
 const slides=[...gallery.querySelectorAll('[data-gallery-slide]')],controls=gallery.querySelector('.ds-gallery__controls');
 if(slides.length<2||!controls)return;
 let index=0,start=null;
 function show(n){index=(n+slides.length)%slides.length;slides.forEach((s,i)=>s.hidden=i!==index);
  gallery.querySelector('[data-gallery-status]').textContent=(index+1)+' / '+slides.length;}
 controls.hidden=false;show(0);
 gallery.querySelector('[data-gallery-prev]').onclick=()=>show(index-1);
 gallery.querySelector('[data-gallery-next]').onclick=()=>show(index+1);
 gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}});
 gallery.addEventListener('touchstart',e=>{start=e.changedTouches[0].clientX;},{passive:true});
 gallery.addEventListener('touchend',e=>{if(start===null)return;const d=e.changedTouches[0].clientX-start;start=null;if(Math.abs(d)>50)show(index+(d<0?1:-1));},{passive:true});
});
let imageDialog;
document.addEventListener('click',event=>{
 const link=event.target.closest('a[data-image-zoom]');
 if(!link||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(!imageDialog){
  imageDialog=document.createElement('dialog');imageDialog.className='ds-gallery__dialog';imageDialog.setAttribute('aria-label','Imagem ampliada');document.body.append(imageDialog);
  imageDialog.addEventListener('click',e=>{if(e.target===imageDialog)imageDialog.close();});
 }
 const gallery=link.closest('[data-ds-gallery]'),links=gallery?[...gallery.querySelectorAll('a[data-image-zoom]')]:[link];
 let index=links.indexOf(link);
 const close=document.createElement('button');close.type='button';close.className='ds-gallery__close';close.textContent='×';close.setAttribute('aria-label','Fechar');close.onclick=()=>imageDialog.close();
 const frame=document.createElement('div'),thumbs=document.createElement('div');frame.className='ds-gallery__frame';thumbs.className='ds-gallery__thumbs';
 function show(n){
  index=(n+links.length)%links.length;
  const figure=links[index].closest('figure').cloneNode(true),anchor=figure.querySelector('[data-image-zoom]');anchor.replaceWith(...anchor.childNodes);
  frame.replaceChildren(figure);
  if(links.length>1){
   thumbs.replaceChildren();
   links.forEach((l,i)=>{const b=document.createElement('button'),img=l.querySelector('img').cloneNode();b.type='button';b.setAttribute('aria-label','Imagem '+(i+1));b.setAttribute('aria-pressed',String(i===index));b.append(img);b.onclick=()=>show(i);thumbs.append(b);});
  }
 }
 imageDialog.replaceChildren(close,frame,...(links.length>1?[thumbs]:[]));show(index);imageDialog.showModal();close.focus();
});
