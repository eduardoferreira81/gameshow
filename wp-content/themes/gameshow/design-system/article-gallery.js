'use strict';
document.querySelectorAll('[data-ds-gallery]').forEach(gallery=>{
  const slides=[...gallery.querySelectorAll('[data-gallery-slide]')];
  const controls=gallery.querySelector('.ds-gallery__controls');
  if(slides.length<2||!controls)return;
  let index=0,start=null;
  const show=n=>{
    index=(n+slides.length)%slides.length;
    slides.forEach((slide,i)=>{slide.hidden=i!==index;});
    gallery.querySelector('[data-gallery-status]').textContent=(index+1)+' / '+slides.length;
  };
  controls.hidden=false;show(0);
  gallery.querySelector('[data-gallery-prev]').addEventListener('click',()=>show(index-1));
  gallery.querySelector('[data-gallery-next]').addEventListener('click',()=>show(index+1));
  gallery.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}
  });
  gallery.addEventListener('touchstart',e=>{start=e.changedTouches[0].clientX;},{passive:true});
  gallery.addEventListener('touchend',e=>{
    if(start===null)return;
    const delta=e.changedTouches[0].clientX-start;start=null;
    if(Math.abs(delta)>50)show(index+(delta<0?1:-1));
  },{passive:true});
});

let imageDialog;
document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-image-zoom]');
  if(!link||!HTMLDialogElement.prototype.showModal||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(!imageDialog){
    imageDialog=document.createElement('dialog');imageDialog.className='ds-gallery__dialog';
    imageDialog.setAttribute('aria-label','Imagem ampliada');
    const close=document.createElement('button');close.type='button';close.textContent='Fechar';
    close.addEventListener('click',()=>imageDialog.close());
    imageDialog.append(close,document.createElement('div'));document.body.append(imageDialog);
    imageDialog.addEventListener('click',e=>{if(e.target===imageDialog)imageDialog.close();});
  }
  const figure=link.closest('figure').cloneNode(true),anchor=figure.querySelector('[data-image-zoom]');
  anchor.replaceWith(...anchor.childNodes);
  imageDialog.lastElementChild.replaceChildren(figure);imageDialog.showModal();
});
