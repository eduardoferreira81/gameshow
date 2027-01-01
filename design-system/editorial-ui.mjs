import React from 'react';
const h=React.createElement;
const paths={
 play:'M7 4v16l13-8Z',
 gamepad:'M6 7h12c2.5 0 3.7 2.3 4.5 6.5l.7 3.2c.5 2.4-1.6 3.5-3.2 2.1l-3.8-3.1H7.8L4 18.8c-1.6 1.4-3.7.3-3.2-2.1l.7-3.2C2.3 9.3 3.5 7 6 7Z M7 10v5m-2.5-2.5h5m6-2h.1m3 3h.1',
 search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 5 7 7',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21c0-5 3-8 8-8s8 3 8 8',
 bolt:'m13 2-9 12h7l-1 8 10-13h-7l1-7Z',
 star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z',
 calendar:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-14 4h3m4 0h3',
 lab:'M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10',
 chip:'M6 6h12v12H6zM9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
 history:'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-2v5l4 2',
 team:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM2 21c0-5 3-8 9-8s9 3 9 8m-2-17c4 0 5 6 1 8',
 layers:'m12 3 10 6-10 6L2 9l10-6Zm-10 11 10 6 10-6',
 book:'M3 4h7c2 0 2 2 2 2v15s-1-2-4-2H3zM21 4h-7c-2 0-2 2-2 2v15s1-2 4-2h5z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
 grid:'M3 3h8v8H3zM14 3h7v8h-7zM3 14h8v7H3zM14 14h7v7h-7z',
 arrow:'M3 12h17m-6-6 6 6-6 6',
 menu:'M3 6h18M3 12h18M3 18h18'
};
export function Icon({name,className=''}) {
 if(!paths[name])throw new TypeError('Unknown icon');
 return h('svg',{className:'ds-icon '+className,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,focusable:'false'},h('path',{d:paths[name]}));
}
export function SectionHeading({icon,title,href,linkText='Ver todas',stretch=false}){
 return h('header',{className:'ds-section-heading'},h('span',{className:'ds-section-icon'},h(Icon,{name:icon})),h('h2',null,title),href&&h('a',{className:'ds-text-link'+(stretch?' ds-card-destination':''),href},linkText,h(Icon,{name:'arrow'})));
}
export function Media({name,assets,priority=false}){
 if(!/^[a-z-]+$/.test(name))throw new TypeError('Invalid image');
 return h('img',{src:assets+'next-art/'+name+'.webp',alt:'',loading:priority?'eager':'lazy',decoding:'async',fetchPriority:priority?'high':undefined});
}
export function StoryCard({title,href,image,assets,meta,tag,variant='story'}){
 return h(Surface,{className:'ds-card','data-card':variant},
  h('a',{href,className:'ds-card__link'},h('div',{className:'ds-card__media'},image?h(Media,{name:image,assets}):h('span',{className:'ds-media-placeholder'},h(Icon,{name:'book'}))),
   h('div',{className:'ds-card__body'},h('h3',null,title),h('div',{className:'ds-card__meta'},meta&&h('small',null,meta),tag&&h(Tag,{children:tag})))));
}


export function Skeleton({variant='line',animate=true,className='',...props}={}) {
 const variants=new Set(['line','media','block','avatar']);
 if(!variants.has(variant))throw new TypeError('Unknown skeleton variant');
 return h('span',{...props,className:['ds-skeleton','ds-skeleton--'+variant,animate?'':'ds-skeleton--static',className].filter(Boolean).join(' '),'aria-hidden':'true'});
}

export function Tag({children}) {
 return h('span',{className:'ds-tag'},children);
}
export function Panel({children,className=''}) {
 return h('section',{className:'ds-surface ds-panel ds-card-surface ds-card-surface--panel '+className},children);
}
export function Score({value,caption='Nota'}) {
 if(value===null||value===undefined||String(value).trim()==='')throw new RangeError('Score is required');
 const numeric=Number(String(value).replace(',','.'));
 if(!Number.isFinite(numeric)||numeric<0||numeric>10)throw new RangeError('Score must be between 0 and 10');
 const percent=numeric*10;
 const display=numeric.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
 return h('div',{className:'ds-score',role:'img','aria-label':caption+' '+display+' de 10'},
   h('span',{className:'ds-score__dial','aria-hidden':true},
     h('svg',{viewBox:'0 0 64 64',focusable:'false'},
       h('circle',{cx:32,cy:32,r:27,className:'ds-score__track'}),
       percent>0&&h('circle',{cx:32,cy:32,r:27,className:'ds-score__progress',pathLength:100,strokeDasharray:percent===100?undefined:percent+' 100',transform:'rotate(-90 32 32)'})),
     h('b',null,display)));
}
export function NavLink({href,active,children}) {
 return h('a',{href,className:'ds-nav-link','aria-current':active?'page':undefined},children);
}

// Shared editorial surface for every card variant.
export function Surface({as='article',className='',children,...props}) {
 return h(as,{...props,className:'ds-surface ds-card-surface ds-card-surface--item '+className},children);
}
