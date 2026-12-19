'use strict';
for(const carousel of document.querySelectorAll('[data-gx-carousel]')){
 const slides=[...carousel.querySelectorAll('[data-gx-slide]')];
 if(!slides.length)continue;
 let current=0;
 function show(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{slide.hidden=i!==current;});
  carousel.querySelector('[data-gx-count]').textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
 }
 carousel.querySelector('[data-gx-prev]').addEventListener('click',()=>show(current-1));
 carousel.querySelector('[data-gx-next]').addEventListener('click',()=>show(current+1));
}
