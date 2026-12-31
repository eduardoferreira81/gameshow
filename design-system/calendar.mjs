import React from 'react';
import { Icon, Panel, SectionHeading } from './editorial-ui.mjs';
import { safeMediaPath } from './article-media.mjs';
import { releaseGameTitle, releaseDisplayTitle, releaseDetails, releaseNotes } from './release-title.mjs';
import { Tag, tagFamily } from './platform-tag.mjs';
const h=React.createElement;
export function calendarDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const date=new Date(value+'T12:00:00Z');if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return null;
  return {day:value.slice(8),month:new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(date).replace('.','').toUpperCase()};
}
export function ReleaseRow({record:r,locale='pt-BR'}) {
  const p=r.payload,date=calendarDate(p.date);
  if(!date)return null;
  const href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':null;
  const body=[h('time',{key:'date',className:'ds-date-badge',dateTime:p.date},h('b',null,date.day),h('small',null,date.month+' '+p.date.slice(0,4))),
        h('span',{key:'art',className:'ds-calendar-list__art','aria-hidden':true},safeMediaPath(p.coverPath)?h('img',{src:p.coverPath,alt:'',loading:'lazy'}):h(Icon,{name:'gamepad'})),
        h('span',{key:'copy',className:'ds-calendar-list__copy'},h('b',null,releaseGameTitle(p)),p.status==='rumor'&&h('small',null,'Rumor'),...releaseNotes(p,locale).map(note=>h('small',{className:'gs-release-note',key:note},note)))];
  return href?h('a',{href,title:releaseDetails(p),className:'ds-calendar-list__row'},...body):h('div',{className:'ds-calendar-list__row'},...body);
}
export function ReleaseFeatureCard({record:r,released=false}) {
  const p=r?.payload,date=calendarDate(p?.date);
  if(!p||!date)return null;
  const href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':'/lancamentos/';
  const platforms=Array.isArray(p.platformTags)?p.platformTags:[];
  const image=safeMediaPath(p.coverPath)?p.coverPath:null;
  return h('a',{href,title:releaseDetails(p),className:'ds-release-feature-card'+(released?' ds-release-feature-card--released':'')},
    h('time',{className:'ds-date-badge ds-release-feature-card__date',dateTime:p.date},h('b',null,date.day),h('small',null,date.month+' '+p.date.slice(0,4)),released?h('span',{className:'ds-release-feature-card__status'},'LANÇADO'):null),
    h('span',{className:'ds-release-feature-card__art'+(image?'':' ds-release-feature-card__art--placeholder'), 'aria-hidden':true},image?h('img',{src:image,alt:'',loading:'lazy',decoding:'async'}):h(Icon,{name:'gamepad'})),
    h('span',{className:'ds-release-feature-card__content'},
      h('span',{className:'ds-release-feature-card__copy'},h('b',null,releaseDisplayTitle(p))),
      platforms.length?h('span',{className:'ds-release-feature-card__platforms','aria-label':'Plataformas'},...platforms.map((platform,i)=>h(Tag,{key:platform.slug+'-'+i,label:platform.title,color:tagFamily(platform.slug,platform.style),fill:'gradient',tagStyle:platform.style}))):null));
}
export function CalendarPanel({releases=[],recentReleases=[],title='Calendário de Lançamentos',limit=3,locale='pt-BR'}) {
  const denseReleases=releases.length>limit;
  const rowLimit=denseReleases?Math.min(releases.length,limit+2):limit;
  const rows=releases.slice(0,rowLimit).filter(r=>calendarDate(r.payload.date));
  const monthSource=rows[0]?.payload.date??new Date().toISOString().slice(0,10),monthStart=new Date(monthSource.slice(0,7)+'-01T12:00:00Z');
  const year=monthStart.getUTCFullYear(),month=monthStart.getUTCMonth(),offset=(monthStart.getUTCDay()+6)%7,days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
  const released=new Set(releases.filter(r=>r.payload.date?.startsWith(monthSource.slice(0,7))).map(r=>String(Number(r.payload.date.slice(8)))));
  const calendar=!denseReleases&&rows.length?h('section',{className:'gs-release-calendar-mini','aria-label':'Calendário mensal de lançamentos'},
    h('div',{className:'gs-release-calendar-mini__head'},h('b',null,new Intl.DateTimeFormat(locale,{month:'long',year:'numeric',timeZone:'UTC'}).format(monthStart)),h('a',{href:'/lancamentos/'},'Ver calendário')),
    h('div',{className:'gs-release-calendar-mini__days','aria-hidden':'true'},
      ...['S','T','Q','Q','S','S','D'].map((d,i)=>h('span',{key:'w'+i,className:'weekday'},d)),
      ...Array.from({length:offset},(_,i)=>h('span',{key:'e'+i})),
      ...Array.from({length:days},(_,i)=>{const d=String(i+1);return h('span',{key:d,className:released.has(d)?'has-release':''},d)}))):null;
  const recent=recentReleases.slice(0,4).filter(r=>calendarDate(r.payload.date));
  const recentList=recent.length?h('section',{className:'gs-home-recent-releases'},h('h3',null,'Lançamentos recentes'),h('ol',null,...recent.map(r=>{
    const p=r.payload,d=calendarDate(p.date),href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':null;
    const content=[h('time',{key:'date',className:'ds-date-badge',dateTime:p.date},h('b',null,d.day),h('small',null,d.month+' '+p.date.slice(0,4))),
      h('span',{key:'art',className:'home-release-art'+(safeMediaPath(p.coverPath)?'':' home-release-art--placeholder'),'aria-hidden':true},safeMediaPath(p.coverPath)?h('img',{src:p.coverPath,alt:'',loading:'lazy'}):h(Icon,{name:'gamepad'})),
      h('span',{key:'copy',className:'ds-home-release-copy home-release-copy'},h('b',null,releaseDisplayTitle(p)),h('small',{className:'gs-home-release-status'},'Lançado'))];
    return h('li',{key:r.slug},href?h('a',{href,title:releaseDetails(p),className:'ds-home-release-compact ds-home-release-compact--released'},...content):h('div',{className:'ds-home-release-compact ds-home-release-compact--released'},...content));
  }))):null;
  return h(Panel,{className:'ds-calendar-panel'},
    h(SectionHeading,{icon:'calendar',title,href:'/lancamentos/',linkText:'Ver completo',stretch:true}),
    rows.length?h('ol',{className:'ds-calendar-list'},...rows.map(r=>{
      const p=r.payload,d=calendarDate(p.date),href=/^[a-z0-9-]+$/.test(p.gameSlug??'')?'/jogos/'+p.gameSlug+'/':p.articleSlug?'/materias/'+p.articleSlug+'/':null;
      const content=[h('time',{key:'date',className:'ds-date-badge',dateTime:p.date},h('b',null,d.day),h('small',null,d.month+' '+p.date.slice(0,4))),
        h('span',{key:'art',className:'home-release-art'+(safeMediaPath(p.coverPath)?'':' home-release-art--placeholder'),'aria-hidden':true},safeMediaPath(p.coverPath)?h('img',{src:p.coverPath,alt:'',loading:'lazy'}):h(Icon,{name:'gamepad'})),
        h('span',{key:'copy',className:'ds-home-release-copy home-release-copy'},h('b',null,releaseDisplayTitle(p)),...releaseNotes(p,locale).map(note=>h('small',{className:'gs-release-note',key:note},note)))];
      return h('li',{key:r.slug},href?h('a',{href,title:releaseDetails(p),className:'ds-home-release-compact'},...content):h('div',{className:'ds-home-release-compact'},...content));
    })):h('p',null,'Nenhum lançamento cadastrado.'),recentList,calendar);
}
