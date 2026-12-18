import React from 'react';
import { Icon, Panel, SectionHeading } from './editorial-ui.mjs';
const h=React.createElement;
export function calendarDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const date=new Date(value+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
  return {day:value.slice(8),month:new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(date).replace('.','').toUpperCase()};
}
export function CalendarPanel({releases=[]}) {
  const rows=releases.slice(0,3).flatMap(r=>{
    const date=calendarDate(r.payload.date);return date?[{...r,date}]:[];
  });
  return h(Panel,{className:'ds-calendar-panel'},
    h(SectionHeading,{icon:'calendar',title:'Calendário de Lançamentos',href:'/lancamentos/',linkText:'Ver completo',stretch:true}),
    rows.length?h('ol',{className:'ds-calendar-list'},...rows.map(r=>{
      const p=r.payload,href=p.articleSlug?'/materias/'+p.articleSlug+'/':null;
      const body=[h('time',{key:'date',dateTime:p.date},h('b',null,r.date.day),h('small',null,r.date.month)),
        h('span',{key:'art',className:'ds-calendar-list__art','aria-hidden':true},h(Icon,{name:'gamepad'})),
        h('span',{key:'copy',className:'ds-calendar-list__copy'},h('b',null,p.title),
          h('small',null,[...(p.platforms??[]),p.status==='rumor'?'Rumor':null].filter(Boolean).join(' · ')))];
      return h('li',{key:r.slug},href?h('a',{href,className:'ds-calendar-list__row'},...body):h('div',{className:'ds-calendar-list__row'},...body));
    })):h('p',null,'Nenhum lançamento cadastrado.'));
}
