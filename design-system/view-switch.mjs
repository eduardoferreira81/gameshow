import React from 'react';
import switchApi from '../wp-content/themes/gameshow/design-system/view-switch.js';
const h=React.createElement;
export function ViewSwitch({name='directory-view',prefix='directory',value='list'}){
 return h('div',{className:'gs-view-switch',role:'group','aria-label':'Visualização'},...['list','grid'].map(key=>{
  const label=key==='list'?'Lista':'Grade',id=prefix+'-'+key;
  return h(React.Fragment,{key},h('input',{type:'radio',name,id,defaultChecked:key===value}),
   h('label',{htmlFor:id,title:label,'aria-label':label},h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:switchApi.paths[key]}))));
 }));
}
