// Single action API for public SSR, legacy template adaptation and the catalog.
import React from 'react';
const h=React.createElement;
export const actionVariants=Object.freeze(['primary','secondary','accent','outline','neutral','danger']);
export const actionSizes=Object.freeze(['sm','md','lg','xl']);
export function Action({href,children,variant='primary',size='md',disabled=false,busy=false,type='button',icon,demoState,id,label,appearance='default'}){
  if(!actionVariants.includes(variant)||!actionSizes.includes(size)||!['default','cover'].includes(appearance)||(appearance==='cover'&&!['primary','outline'].includes(variant)))throw new TypeError('Unknown Design System action');
  const inactive=disabled||busy;
  const shared={id,className:'ds-action'+(appearance==='cover'?' gs-hero-action':''),'data-appearance':appearance==='cover'?appearance:undefined,'data-variant':variant,'data-size':size,'data-state':demoState,
    'aria-label':label,'aria-busy':busy||undefined};
  const content=h('span',{className:'ds-action__content'},
    icon&&h('span',{className:'ds-action__icon','aria-hidden':true},icon),children);
  return href&&!inactive?h('a',{...shared,href},content)
    :h('button',{...shared,type,disabled:inactive},content);
}
