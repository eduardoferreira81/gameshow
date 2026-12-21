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
  const dialog=gallery.querySelector('dialog');
  const zoom=gallery.querySelector('[data-gallery-zoom]');
  if(dialog?.showModal&&zoom){
    zoom.addEventListener('click',()=>{
      const content=dialog.querySelector('[data-gallery-zoom-content]');
      content.replaceChildren(slides[index].querySelector('figure').cloneNode(true));
      dialog.showModal();
    });
    dialog.querySelector('[data-gallery-close]').addEventListener('click',()=>dialog.close());
  } else if(zoom)zoom.hidden=true;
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

document.querySelectorAll('[data-card-gallery]').forEach(gallery=>{
  const slides=[...gallery.querySelectorAll('[data-card-slide]')];
  const controls=gallery.querySelector('[data-card-controls]');
  if(slides.length<2||!controls)return;
  let index=0;
  const show=n=>{
    index=(n+slides.length)%slides.length;
    slides.forEach((slide,i)=>{slide.hidden=i!==index;});
    gallery.querySelector('[data-card-status]').textContent=(index+1)+' / '+slides.length;
  };
  controls.hidden=false;show(0);
  gallery.querySelector('[data-card-prev]').addEventListener('click',()=>show(index-1));
  gallery.querySelector('[data-card-next]').addEventListener('click',()=>show(index+1));
  gallery.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1));
    }
  });
});
