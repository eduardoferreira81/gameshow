import React from 'react';
const h=React.createElement;

// Shared frame for editorial sidebar cards. The body is supplied by the caller.
export function ContentCard({title,children}) {
 return h('section',{className:'ds-content-card'},
  h('header',{className:'ds-content-card__header'},h('h2',null,title)),
  h('div',{className:'ds-content-card__body'},children));
}
