'use strict';
for(const carousel of document.querySelectorAll('[data-gc-carousel]')){
 const slides=[...carousel.querySelectorAll('[data-gc-slide]')];
 if(!slides.length)continue;
 let current=0;
 function show(index){
  current=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{slide.hidden=i!==current;});
  carousel.querySelector('[data-gc-count]').textContent=(current+1)+' / '+slides.length;
 }
 carousel.querySelector('[data-gc-prev]').addEventListener('click',()=>show(current-1));
 carousel.querySelector('[data-gc-next]').addEventListener('click',()=>show(current+1));
}
