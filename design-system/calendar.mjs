import React from 'react';
import { platformLogos } from './platform-logos.mjs';
import { Icon, Panel, SectionHeading } from './editorial-ui.mjs';
import { safeMediaPath } from './article-media.mjs';
const h=React.createElement;
export function calendarDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const date=new Date(value+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
  return {day:value.slice(8),month:new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(date).replace('.','').toUpperCase()};
}
function platformMark(name) {
  const key=/switch/i.test(name)?'nintendo':/playstation|^ps[1-5]/i.test(name)?'playstation':/xbox/i.test(name)?'xbox':/^(pc|windows)$/i.test(name)?'pc':'other';
  return h('span',{key:name,className:'ds-platform-mark ds-platform-mark--'+key,title:name,'aria-label':name},
    platformLogos[name]?h('img',{src:platformLogos[name],alt:name}):h('span',null,name));
}
export function ReleaseRow({record:r}) {
  const p=r.payload,date=calendarDate(p.date);
  if(!date)return null;
  const href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':null;
  const body=[h('time',{key:'date',dateTime:p.date},h('b',null,date.day),h('small',null,date.month+' '+p.date.slice(0,4))),
        h('span',{key:'art',className:'ds-calendar-list__art','aria-hidden':true},safeMediaPath(p.coverPath)?h('img',{src:p.coverPath,alt:'',loading:'lazy'}):h(Icon,{name:'gamepad'})),
        h('span',{key:'copy',className:'ds-calendar-list__copy'},h('b',null,[p.title,p.region].filter(Boolean).join(' · ')),p.status==='rumor'&&h('small',null,'Rumor')),
        h('span',{key:'platforms',className:'ds-calendar-list__platforms'},...(p.platforms??[]).map(platformMark))];
  return href?h('a',{href,className:'ds-calendar-list__row'},...body):h('div',{className:'ds-calendar-list__row'},...body);
}
export function CalendarPanel({releases=[]}) {
  const rows=releases.slice(0,3).filter(r=>calendarDate(r.payload.date));
  return h(Panel,{className:'ds-calendar-panel'},
    h(SectionHeading,{icon:'calendar',title:'Calendário de Lançamentos',href:'/lancamentos/',linkText:'Ver completo',stretch:true}),
    rows.length?h('ol',{className:'ds-calendar-list'},...rows.map(r=>{
      const p=r.payload,d=calendarDate(p.date),href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':null;
      const content=[h('time',{key:'date',dateTime:p.date},h('b',null,d.day),h('small',null,d.month+' '+p.date.slice(0,4))),
        h('span',{key:'copy',className:'ds-home-release-copy'},h('b',null,[p.title,p.region,p.status==='rumor'?'Rumor':''].filter(Boolean).join(' · ')),h('small',null,(p.platforms??[]).join(' · ')))];
      return h('li',{key:r.slug},href?h('a',{href,className:'ds-home-release-compact'},...content):h('div',{className:'ds-home-release-compact'},...content));
    })):
      h('p',null,'Nenhum lançamento cadastrado.'));
}
