'use strict';
// Keep navigation centered on the image itself, excluding its caption.
function measureGallery(stage,image=stage.querySelector('img')) {
 if(!image)return;
 const update=()=>{const height=image.getBoundingClientRect().height;if(height)stage.style.setProperty('--gallery-image-height',height+'px');};
 update();
 if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(update);observer.observe(image);return ()=>observer.disconnect();}
 image.addEventListener('load',update);
 return ()=>image.removeEventListener('load',update);
}
const galleryControllers=new WeakMap();
document.querySelectorAll('[data-ds-gallery]').forEach(gallery=>{
 const stage=gallery.querySelector('.ds-gallery__stage'),slides=[...gallery.querySelectorAll('[data-gallery-slide]')],controls=gallery.querySelector('.ds-gallery__controls');
 if(!stage||slides.length<2||!controls)return;
 let index=0,start=null,stopMeasure;
 function show(n){
  index=(n+slides.length)%slides.length;
  slides.forEach((slide,i)=>slide.hidden=i!==index);
  gallery.querySelector('[data-gallery-status]').textContent=(index+1)+' / '+slides.length;
  stopMeasure?.();stopMeasure=measureGallery(stage,slides[index].querySelector('img'));
 }
 galleryControllers.set(gallery,{show});
 controls.hidden=false;show(0);
 gallery.querySelector('[data-gallery-prev]').onclick=()=>show(index-1);
 gallery.querySelector('[data-gallery-next]').onclick=()=>show(index+1);
 gallery.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}});
 gallery.addEventListener('touchstart',e=>{start=e.changedTouches[0].clientX;},{passive:true});
 gallery.addEventListener('touchend',e=>{if(start===null)return;const d=e.changedTouches[0].clientX-start;start=null;if(Math.abs(d)>50)show(index+(d<0?1:-1));},{passive:true});
});
let imageDialog,stopDialogMeasure;
document.addEventListener('click',event=>{
 const link=event.target.closest('a[data-image-zoom]');
 if(!link||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(!imageDialog){
  imageDialog=document.createElement('dialog');imageDialog.className='ds-gallery__dialog';imageDialog.setAttribute('aria-label','Imagem ampliada');document.body.append(imageDialog);
  imageDialog.addEventListener('click',e=>{if(e.target===imageDialog)imageDialog.close();});
  imageDialog.addEventListener('close',()=>{stopDialogMeasure?.();stopDialogMeasure=null;});
 }
 const gallery=link.closest('[data-ds-gallery]'),links=gallery?[...gallery.querySelectorAll('a[data-image-zoom]')]:[link];
 let index=links.indexOf(link);
 const close=document.createElement('button');close.type='button';close.className='ds-gallery__close';close.textContent='×';close.setAttribute('aria-label','Fechar');close.onclick=()=>imageDialog.close();
 const frame=document.createElement('div'),thumbs=document.createElement('div'),controls=document.createElement('div');
 frame.className='ds-gallery__frame';thumbs.className='ds-gallery__thumbs';controls.className='ds-gallery__controls';
 function nav(label,arrow,delta){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.textContent=arrow;b.onclick=()=>show(index+delta);return b;}
 const previous=nav('Imagem anterior','←',-1),next=nav('Próxima imagem','→',1);
 controls.append(previous,next);
 function show(n){
  index=(n+links.length)%links.length;
  const figure=links[index].closest('figure').cloneNode(true),anchor=figure.querySelector('[data-image-zoom]');anchor.replaceWith(...anchor.childNodes);
  frame.replaceChildren(figure,...(links.length>1?[controls]:[]));
  stopDialogMeasure?.();stopDialogMeasure=measureGallery(frame);
  galleryControllers.get(gallery)?.show(index);
  if(links.length>1){
   thumbs.replaceChildren();
   links.forEach((l,i)=>{const b=document.createElement('button'),img=l.querySelector('img').cloneNode();b.type='button';b.setAttribute('aria-label','Imagem '+(i+1));b.setAttribute('aria-pressed',String(i===index));img.loading='eager';b.append(img);b.onclick=()=>{show(i);thumbs.children[i]?.focus();};thumbs.append(b);});
  }
 }
 imageDialog.onkeydown=e=>{if(links.length>1&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));}};
 imageDialog.replaceChildren(close,frame,...(links.length>1?[thumbs]:[]));
 show(index);imageDialog.showModal();close.focus();
});
