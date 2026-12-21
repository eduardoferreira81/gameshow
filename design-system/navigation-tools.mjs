import React from 'react';
const h=React.createElement;
const home=h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
  h('path',{d:'m3 10 9-7 9 7v10H6v-10'}),h('path',{d:'M9 20v-7h6v7'}));
const chevron=h('svg',{viewBox:'0 0 16 16',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round','aria-hidden':true},
  h('path',{d:'m6 4 4 4-4 4'}));

export function Breadcrumb({items, className='', label='Trilha de navegação'}) {
  return h('nav',{className:['ds-breadcrumb',className].filter(Boolean).join(' '),'aria-label':label},
    h('ol',null,...items.map((item,index)=>h('li',{key:index,'aria-current':index===items.length-1?'page':undefined},
      index>0&&h('span',{className:'ds-breadcrumb-separator'},chevron),
      index===items.length-1?h('span',{className:'ds-breadcrumb-current'},item.label):
        h('a',{href:item.href},index===0&&home,h('span',null,item.label))))));
}

const shareIcons={
 whatsapp:'<path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.3-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c0 4 3 7 7 7l1-2-3-1-1 1-3-3 1-1-1-2Z"/>',
 telegram:'<path d="m3 11 18-7-4 16-6-5-3 3v-5l9-7-11 6Z"/>',
 facebook:'<path d="M14 21v-8h3l1-4h-4V7c0-2 1-3 4-2V2c-5-1-8 1-8 5v2H7v4h3v8"/>',
 x:'<path d="M4 3h4l12 18h-4L4 3Zm16 0L4 21"/>',
 copy:'<rect x="9" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h4"/>',
 native:'<path d="M12 16V3m-5 5 5-5 5 5M5 12v9h14v-9"/>'
};
export function SharePanel({labels}) {
  const names=['whatsapp','telegram','facebook','x','copy','native'];
  return h('section',{className:'gs-share ds-share-panel','aria-label':labels[0]},
    h('strong',{className:'ds-share-heading'},labels[0]),
    h('div',{className:'ds-share-actions'},...names.map((name,i)=>h('button',{
      key:name,type:'button','data-share':name,'aria-label':labels[i+1],title:labels[i+1],hidden:name==='native'||undefined,
      className:i===4?'ds-share-copy':'ds-share-icon'
    },h('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round',
      'aria-hidden':true,dangerouslySetInnerHTML:{__html:shareIcons[name]}}),i===4&&h('span',null,labels[i+1])))),
    h('span',{className:'gs-share-status',role:'status','aria-live':'polite','data-copied':labels[7]}));
}
