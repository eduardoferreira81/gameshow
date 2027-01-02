import React from 'react';
import { Action } from './action.mjs';

const h=React.createElement;

export function Pagination({children,label='Pagination',className=''}) {
  return h('nav',{className:['ds-pagination',className].filter(Boolean).join(' '),'aria-label':label},children);
}

export function PaginationItem({href,current=false,label,variant='secondary',children}) {
  if(current) {
    return h('span',{className:'ds-action ds-pagination__item','data-variant':'primary','data-size':'sm','aria-current':'page'},
      h('span',{className:'ds-action__content'},children));
  }
  return h(Action,{href,variant,size:'sm',label},children);
}
