import React from 'react';
const h=React.createElement;

// One header contract for all ContentCards. Icons and actions are optional.
export function ContentCardHeader({title,icon,action,section=false}) {
 const actions=Array.isArray(action)?action:[action];
 const actionLink=actions.find(node=>React.isValidElement(node)&&typeof node.props?.href==='string');
 const heading=actionLink?h('a',{className:'ds-content-card__title-link',href:actionLink.props.href},title):title;
 return h('header',{className:'ds-content-card__header'+(section?' ds-section-heading':'')},
  icon,h('h2',null,heading),actionLink?null:action);
}
export function ContentCard({title,icon,action,children,className=''}) {
 return h('section',{className:['ds-content-card',className].filter(Boolean).join(' ')},
  h(ContentCardHeader,{title,icon,action}),
  h('div',{className:'ds-content-card__body'},children));
}
