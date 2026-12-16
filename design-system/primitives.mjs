// Shared server-rendered primitives. Editorial workflows pass children as text,
// not HTML. Variants are intentionally closed so callers cannot inject styling.
import { createElement as h } from 'react';

const tags = new Set(['div','section','article','aside','fieldset','header','footer','nav','main','p','span','ul','ol']);
const sizes = new Set(['none','xs','sm','md','lg']);
const safeTag = (tag, fallback) => tags.has(tag) ? tag : fallback;
const gapClass = (gap) => sizes.has(gap) ? 'ds-gap-'+gap : 'ds-gap-md';

export function Box({as, children, id}) {
  return h(safeTag(as,'div'),{className:'ds-box',id},children);
}
export function Container({as, children,id}) {
  return h(safeTag(as,'div'),{className:'nl-wrap ds-container',id},children);
}
export function Stack({as, children,gap,id}) {
  return h(safeTag(as,'div'),{className:'ds-stack '+gapClass(gap),id},children);
}
export function Inline({as, children,gap,id}) {
  return h(safeTag(as,'div'),{className:'ds-inline '+gapClass(gap),id},children);
}
export function Grid({as, children,gap,id}) {
  return h(safeTag(as,'div'),{className:'ds-grid '+gapClass(gap),id},children);
}
export function Text({as, children, muted=false}) {
  return h(as==='span'?'span':'p',{className:muted?'ds-text-muted':'ds-text'},children);
}
export function Heading({level=2, children,id}) {
  return h(Number.isInteger(level)&&level>=1&&level<=6?'h'+level:'h2',{className:'ds-heading',id},children);
}
export function Divider() { return h('hr',{className:'ds-divider'}); }
export function Link({href, children,current=false}) {
  return h('a',{href,className:'ds-link',...(current?{'aria-current':'page'}:{})},children);
}
export function Button({children,variant='primary',type='button',disabled=false,busy=false,id,name,value}) {
  const v=new Set(['primary','secondary','tertiary','danger']).has(variant)?variant:'primary';
  return h('button',{type,id,name,value,disabled:disabled||busy,'aria-busy':busy||undefined,className:'ds-button ds-button--'+v},children);
}
const iconPaths={
  close:'M6 6l12 12M18 6 6 18',
  plus:'M12 5v14M5 12h14',
  search:'M20 20l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0'
};
export function Icon({name}) {
  return Object.hasOwn(iconPaths,name) ? h('svg',{className:'ds-icon',viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'},h('path',{d:iconPaths[name]})) : null;
}
export function IconButton({name,label,disabled=false,id}) {
  return h('button',{type:'button',id,className:'ds-button ds-button--icon','aria-label':label,disabled},h(Icon,{name}));
}
function Field({id,label,hint,error,children}) {
  return h('div',{className:'ds-field'},h('label',{htmlFor:id},label),children,
    hint&&h('small',{id:id+'-hint',className:'ds-text-muted'},hint),
    error&&h('small',{id:id+'-error',className:'ds-field-error'},error));
}
function fieldAttributes({id,name,required,disabled,hint,error}) {
  return {className:'ds-control',id,name,required,disabled,'aria-invalid':error?true:undefined,
    'aria-describedby':[hint&&id+'-hint',error&&id+'-error'].filter(Boolean).join(' ')||undefined};
}
export function Input({type='text',defaultValue,autoComplete,...props}) {
  return h(Field,props,h('input',{...fieldAttributes(props),type,defaultValue,autoComplete}));
}
export function Textarea({defaultValue,rows=4,...props}) {
  return h(Field,props,h('textarea',{...fieldAttributes(props),defaultValue,rows}));
}
export function Select({options=[],defaultValue,...props}) {
  return h(Field,props,h('select',{...fieldAttributes(props),defaultValue},
    options.map(({value,label,disabled})=>h('option',{key:value,value,disabled},label))));
}
function Toggle({id,name,label,defaultChecked,disabled,value,type,role}) {
  return h('label',{htmlFor:id,className:'ds-toggle'},h('input',{id,name,type,role,defaultChecked,disabled,value}),label);
}
export function Checkbox(props) {return h(Toggle,{...props,type:'checkbox'});}
export function Radio(props) {return h(Toggle,{...props,type:'radio'});}
export function Switch(props) {return h(Toggle,{...props,type:'checkbox',role:'switch'});}
const tones = new Set(['neutral','success','info','warning','error']);
const toneClass = tone => 'ds-tone-'+(tones.has(tone)?tone:'neutral');
export function Badge({tone,children}) {
  return h('span',{className:'ds-badge '+toneClass(tone)},children);
}
export function Alert({title,tone,children,live=false}) {
  return h('div',{className:'ds-alert '+toneClass(tone),role:live?(tone==='error'?'alert':'status'):undefined},
    title&&h('strong',null,title),children&&h('div',null,children));
}
export function Pagination({links,label='Paginação'}) {
  return h('nav',{className:'ds-pagination','aria-label':label},h('ul',null,
    links.map(({href,label,current})=>h('li',{key:href},current?h('span',{'aria-current':'page'},label):h(Link,{href},label)))));
}
export function Skeleton({label='Carregando'}) {
  return h('p',{className:'ds-skeleton',role:'status'},label);
}
export function EmptyState({title,children,actions}) {
  return h('div',{className:'ds-state'},h('strong',null,title),h('p',null,children),actions);
}
export function ErrorState({title,children,actions}) {
  return h(Alert,{tone:'error',title},h('div',null,h('p',null,children),actions));
}
// A disclosure is deliberately not given a menu/tab role: its native keyboard
// semantics apply. A tooltip's information instead remains in the description.
export function Disclosure({label,children}) {
  return h('details',{className:'ds-disclosure'},h('summary',null,label),children);
}

export function Tooltip({id,label,children}) {
  return h('span',{className:'ds-tooltip'},
    h('button',{className:'ds-button ds-button--icon',type:'button','aria-label':label,'aria-describedby':id},'?'),
    h('span',{className:'ds-tooltip-copy',id,role:'tooltip'},children));
}
export function Dialog({id,title,label='Abrir diálogo',drawer=false,children}) {
  return h('div',{className:'ds-dialog-anchor'},
    h('button',{type:'button',className:'ds-button ds-button--secondary',hidden:true,'data-ds-open-dialog':id,'aria-haspopup':'dialog'},label),
    h('dialog',{id,className:drawer?'ds-dialog ds-drawer':'ds-dialog','aria-labelledby':id+'-title'},
      h(Heading,{id:id+'-title',level:3},title),children,
      h('form',{method:'dialog'},h(Button,{type:'submit',variant:'secondary'},'Fechar'))));
}
export function Drawer(props) { return h(Dialog,{...props,drawer:true}); }
export function Tabs({id,items,label}) {
  return h('div',{className:'ds-tabs','data-ds-tabs':''},
    h('div',{className:'ds-tabs-list','data-ds-tabs-list':'','data-ds-label':label},
      items.map(({slug,label})=>h('a',{key:slug,id:id+'-'+slug+'-tab',href:'#'+id+'-'+slug,'data-ds-tab':''},label))),
    items.map(({slug,children})=>h('section',{key:slug,id:id+'-'+slug,'data-ds-tab-panel':''},children)));
}
export function DataTable({caption,columns=[],rows=[]}) {
  return h('div',{className:'ds-table-region',role:'region','aria-label':caption,tabIndex:0},
    h('table',{className:'ds-table'},
      h('caption',null,caption),h('thead',null,h('tr',null,
        ...columns.map(({key,label})=>h('th',{key,scope:'col'},label)))),
      h('tbody',null,...rows.map(row=>h('tr',{key:row.id},...columns.map(({key,heading})=>
        heading?h('th',{key,scope:'row'},row.cells[key]):h('td',{key},row.cells[key])))))));
}
export function Breadcrumbs({items,label='Localização'}) {
  return h('nav',{className:'ds-crumbs','aria-label':label},h('ol',null,
    ...items.map(({label,href,current})=>h('li',{key:href??label},
      current?h('span',{'aria-current':'page'},label):h(Link,{href},label)))));
}
