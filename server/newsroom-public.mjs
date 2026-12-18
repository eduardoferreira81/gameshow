import { CalendarPanel, calendarDate } from '../design-system/calendar.mjs';
import { ArticleImage, ArticleGallery, mediaLayoutFor, safeMediaPath } from '../design-system/article-media.mjs';
import React from 'react';
import { Action } from '../design-system/action.mjs';
import { Icon, Panel, SectionHeading, Score, Surface, Tag } from '../design-system/editorial-ui.mjs';
const h=React.createElement;
export const labels={news:'Notícias',review:'Reviews',analysis:'Análises',guide:'Guias',release:'Lançamentos',hardware:'Hardware',retro:'Retro Lab'};
export const factLabels={rumor:'Rumor',confirmed:'Confirmado',official:'Anúncio oficial',leak:'Vazamento',denied:'Desmentido',updated:'Atualizado',investigating:'Em apuração'};
const sectionTypes={'/noticias/':'news','/reviews/':'review','/analises/':'analysis','/guias/':'guide','/hardware/':'hardware','/retro-lab/':'retro'};
const mediaPath=safeMediaPath;
function Card({article:a}) {
  return h(Surface,{className:'ds-card'},h('a',{className:'ds-card__link',href:'/materias/'+a.slug+'/'},
    h('div',{className:'ds-card__media'},mediaPath(a.media?.assetPath)?h('img',{src:a.media.assetPath,alt:a.media.alt??'',loading:'lazy'}):
      h('span',{className:'ds-card__placeholder','aria-hidden':true},h(Icon,{name:a.content_type==='news'?'bolt':'book'}),h('span',null,labels[a.content_type]))),
    h('div',{className:'ds-card__body'},h('div',{className:'ds-card__eyebrow'},h(Tag,null,labels[a.content_type]),a.fact_state==='rumor'&&h(Tag,null,'Rumor')),
      h('h3',null,a.title),h('p',null,a.summary))));
}
function shell(...children){return h('main',{id:'conteudo',className:'editorial-home'},h('div',{className:'home-shell'},...children));}
export function newsroomHome(articles,curation,events,{releases=[],profiles=[]}={}) {
  const order=curation?.payload?.slugs??[];
  const ranked=[...articles].sort((a,b)=>(order.includes(a.slug)?order.indexOf(a.slug):10000)-(order.includes(b.slug)?order.indexOf(b.slug):10000));
  if(!order.length)ranked.sort((a,b)=>Number(Boolean(artFor(b)))-Number(Boolean(artFor(a))));
  function artFor(a){return mediaPath(a?.media?.assetPath);}
  const [hero,...rest]=ranked;
  const art=a=>mediaPath(a?.media?.assetPath);
  const href=a=>'/materias/'+a.slug+'/';
  const panel=(icon,title,link,...children)=>h(Panel,null,h(SectionHeading,{icon,title,href:link,linkText:'Ver todas'}),...children);
  const news=ranked.filter(a=>a.content_type==='news').slice(0,3);
  const scored=ranked.filter(a=>a.content_type==='review').slice(0,2);
  const reviews=scored.length?scored:ranked.filter(a=>a.content_type==='analysis').slice(0,2);
  const retro=ranked.find(a=>a.content_type==='retro'),hardware=ranked.find(a=>a.content_type==='hardware');
  const feature=(a,icon,title,link)=>a&&panel(icon,title,link,h(Surface,{className:'ds-feature-card'},
    art(a)&&h('img',{src:art(a),alt:a.media.alt??''}),h('div',null,h('h3',null,a.title),h('p',null,a.summary),h(Action,{href:href(a),size:'sm'},'Explorar'))));
  return shell(
    hero&&h('section',{className:'home-lead','aria-label':'Destaques editoriais'},
      h('article',{className:'home-hero'},h('a',{className:'home-hero__link',href:href(hero),'aria-label':'Ler matéria: '+hero.title},art(hero)&&h('div',{className:'home-hero__art'},h('img',{src:art(hero),alt:''})),
        h('div',{className:'home-hero__copy'},h('span',{className:'home-hero__eyebrow'},'Em destaque'),h(Tag,null,labels[hero.content_type]),h('h1',null,hero.title),
          h('p',{className:'home-hero__subtitle'},hero.summary),h('div',{className:'ds-actions'},h('span',{className:'ds-action','data-variant':'primary','data-size':'md'},h('span',{className:'ds-action__content'},'Ler matéria')))))),
      h('aside',{className:'home-rail'},...rest.slice(0,3).map(a=>h(Surface,{as:'a',className:'ds-rail-card',key:a.slug,href:href(a)},
        art(a)&&h('img',{src:art(a),alt:''}),h('div',null,h(Tag,null,labels[a.content_type]),h('b',null,a.title)),h(Icon,{name:'arrow'}))))),
    !hero&&h(Panel,null,h('h1',null,'Gameshow'),h('p',null,'Nenhuma matéria publicada.')),
    h('aside',{className:'home-ad','aria-label':'Espaço publicitário reservado'},h(Icon,{name:'gamepad'}),
      h('div',null,h('b',null,'Espaço publicitário'),h('small',null,'728 × 90 · Anuncie no portal'))),
    h('div',{className:'home-news-grid'},
      panel('bolt','Últimas Notícias','/noticias/',h('div',{className:'home-news-cards'},...news.map(a=>h(Card,{key:a.slug,article:a})))),
      panel('star',scored.length?'Reviews em Destaque':'Análises em Destaque',scored.length?'/reviews/':'/analises/',h('div',{className:'home-reviews'},...reviews.map(a=>
        h(Surface,{className:'ds-review-card',key:a.slug},h('a',{className:'ds-review-card__link',href:href(a)},
          art(a)&&h('img',{src:art(a),alt:''}),h('div',null,h('h3',null,a.title),h('small',null,a.metadata.platforms.join(' · '))),
          a.metadata.score!==null&&h(Score,{value:a.metadata.score}))))))),
    h('div',{className:'home-feature-grid'+(hardware?'':' home-feature-grid--two')},
      h(CalendarPanel,{releases}),
      feature(retro,'lab','Retro Lab','/retro-lab/'),feature(hardware,'chip','Hardware & Tecnologia','/hardware/')),
    h('div',{className:'home-bottom-grid'},
      panel('team','Equipe Editorial','/equipe/',h('div',{className:'ds-team-grid'},...profiles.map(p=>
        h(Surface,{key:p.slug,className:'ds-team-card'},h('a',{href:'/equipe/'+p.slug+'/'},p.payload.portrait&&/^\/assets\/next-level\/media\/critic-(racing|fighting|rpg|retro|adventure|strategy)\.webp$/.test(p.payload.portrait)&&h('img',{src:p.payload.portrait,alt:'',loading:'lazy'}),h('b',null,p.payload.title),h('small',null,p.payload.specialty??p.payload.description)))))),
      panel('layers','Mais Conteúdos','/guias/',h('div',{className:'ds-more-grid'},...[
        ['gamepad','Guias e Detonados','/guias/'],['book','Análises Técnicas','/analises/'],['team','Retro Lab','/retro-lab/'],['grid','Consoles','/consoles/']
      ].map(([icon,title,url])=>h(Surface,{as:'a',className:'ds-more-card',href:url,key:title},h(Icon,{name:icon}),h('span',null,title)))))),
    events.length>0&&panel('calendar','Eventos','/eventos/',h('ul',null,...events.map(e=>h('li',{key:e.slug},h('a',{href:'/eventos/'+e.slug+'/'},e.payload.title))))));
}
export function newsroomSection(path,articles) {
  const type=sectionTypes[path],title=labels[type]??'Matérias';
  return shell(h(Panel,{className:'ds-directory'},h('header',{className:'ds-directory-head'},
    h('span',{className:'ds-directory-kicker'},'Acervo editorial'),h('h1',{className:'ds-directory-title'},title),
    h('p',null,articles.length+' '+(articles.length===1?'matéria publicada':'matérias publicadas'))),articles.length?
    h('div',{className:'home-news-cards'},...articles.map(a=>h(Card,{key:a.slug,article:a}))):
    h('p',null,'Nenhuma matéria publicada.')));
}
export function articleDates(a) {
  function date(value,label) {
    if(!value)return null;
    const raw=value instanceof Date?value.toISOString():String(value);
    const iso=/^\d{4}-\d\d-\d\d \d\d:/.test(raw)?raw.replace(' ','T')+'Z':raw;
    const d=new Date(iso);if(!Number.isFinite(d.getTime()))return null;
    return {label,iso:d.toISOString(),labelDate:new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(d)};
  }
  const published=date(a.published_at,'Publicado em'),updated=date(a.updated_at,'Atualizado em');
  return [published,updated&&published&&Date.parse(updated.iso)-Date.parse(published.iso)>1000?updated:null].filter(Boolean);
}
export function newsroomArticle(a,media=null,items=[]) {
  const m=a.metadata??{};
  const images=items.length?items.map(v=>v.image):media?[media]:[];
  const layout=mediaLayoutFor(a.content_type,m.mediaLayout,images.length);
  const paragraphs=a.body.split('\n').filter(Boolean);
  const inline=new Map();
  if(layout==='inline')items.forEach((item,i)=>{
    const after=Math.min(Math.max(0,item.after??Math.floor((i+1)*paragraphs.length/(items.length+1))-1),Math.max(0,paragraphs.length-1));
    inline.set(after,[...(inline.get(after)??[]),item.image]);
  });
  return shell(h(Panel,null,h('article',{className:'ve-article'},
    h('header',{className:'ds-article-head'},
      h('div',{className:'ds-article-kickers'},h(Tag,null,labels[a.content_type]),h(Tag,null,factLabels[a.fact_state])),
      h('h1',null,a.title),h('p',{className:'gs-lede'},a.summary),
      h('div',{className:'ds-article-dates'},...articleDates(a).map(d=>h('span',{key:d.label},d.label+' ',h('time',{dateTime:d.iso},d.labelDate)))),
      m.profile&&/^[a-z0-9-]+$/.test(m.profile)&&h('a',{className:'ds-article-author',href:'/equipe/'+m.profile+'/'},'Equipe editorial · '+(a.profileTitle??m.profile))),
    m.score!==null&&m.score!==undefined&&h(Score,{value:m.score}),
    layout==='gallery'?h(ArticleGallery,{images}):layout==='cover'&&images[0]?h(ArticleImage,{image:images[0],priority:true}):null,
    h('div',{className:'entry-content'},...paragraphs.flatMap((s,i)=>[
      h('p',{key:'p'+i},s),...(inline.get(i)??[]).map((image,j)=>h(ArticleImage,{key:'i'+i+'-'+j,image}))
    ])),
    m.correction&&h('aside',null,h('h2',null,'Correção'),h('p',null,m.correction)),
    h('footer',null,h('h2',null,'Fontes e créditos'),h('ul',null,...(m.sources??[]).filter(s=>/^https:\/\//.test(s.url)).map(s=>
      h('li',{key:s.url},h('a',{href:s.url,rel:'noopener noreferrer'},s.name))))))));
}
export function newsroomRecord(kind,r) {
  const p=r.payload;
  if(kind==='profile')return shell(h(Panel,null,
    h('div',{className:'ds-profile-intro'},
      typeof p.portrait==='string'&&/^\/assets\/next-level\/media\/critic-(racing|fighting|rpg|retro|adventure|strategy)\.webp$/.test(p.portrait)&&h('img',{src:p.portrait,alt:''}),
      h('div',null,h('p',null,p.specialty??'Equipe editorial'),h('h1',null,p.title),h('p',null,p.description))),
    h('h2',null,'Matérias da equipe'),r.articles?.length?h('ul',null,...r.articles.map(a=>h('li',{key:a.slug},h('a',{href:'/materias/'+a.slug+'/'},a.title)))):h('p',null,'Nenhuma matéria vinculada.')));
  return shell(h(Panel,null,h('p',null,kind==='event'?'Evento':kind==='release'?'Lançamento':kind),
    h('h1',null,p.title),p.startsAt&&h('p',null,new Date(p.startsAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})),
    p.date&&h('p',null,p.date),p.description&&h('p',null,p.description),
    p.history&&h('section',null,h('h2',null,'História'),h('p',null,String(p.history))),
    p.specifications&&h('section',null,h('h2',null,'Ficha técnica'),h('dl',null,...Object.entries(p.specifications).flatMap(([k,v])=>[h('dt',{key:k},k),h('dd',{key:k+'-value'},String(v))]))),
    Array.isArray(p.announcements)&&h('section',null,h('h2',null,'Anúncios'),h('ul',null,...p.announcements.filter(a=>typeof a==='string').map((a,i)=>h('li',{key:i},a)))),
    p.url&&/^https:\/\//.test(p.url)&&h('a',{href:p.url,rel:'noopener noreferrer'},'Link oficial')));
}
export function newsroomRecords(kind,records) {
  const prefix=kind==='event'?'/eventos/':kind==='profile'?'/equipe/':'/consoles/';
  const title=kind==='event'?'Eventos':kind==='release'?'Lançamentos':kind==='profile'?'Equipe editorial':'Consoles';
  if(kind==='release')return shell(h(Panel,{className:'ds-directory'},
    h('header',{className:'ds-directory-head'},h('span',{className:'ds-directory-kicker'},'Agenda editorial'),
      h('h1',{className:'ds-directory-title'},title),h('p',null,'Datas e plataformas dos lançamentos cadastrados.')),
    h('div',{className:'ds-release-grid'},...records.map(r=>{
      const p=r.payload,date=calendarDate(p.date);if(!date)return null;
      const content=[h('time',{key:'date',dateTime:p.date},h('b',null,date.day),h('small',null,date.month)),
        h('div',{key:'copy'},h('h2',null,p.title),h('p',null,(p.platforms??[]).join(' · ')||'Plataformas a confirmar'),
          p.status==='rumor'&&h(Tag,null,'Rumor'))];
      return h(Surface,{key:r.slug,className:'ds-release-card'},p.articleSlug?
        h('a',{href:'/materias/'+p.articleSlug+'/'},...content):h('div',null,...content));
    }))));
  if(kind==='profile')return shell(h(Panel,null,h('h1',{className:'ds-directory-title'},title),
    h('div',{className:'ds-team-grid'},...records.map(r=>h(Surface,{key:r.slug,className:'ds-team-card'},
      h('a',{href:prefix+r.slug+'/'},
        typeof r.payload.portrait==='string'&&/^\/assets\/next-level\/media\/critic-(racing|fighting|rpg|retro|adventure|strategy)\.webp$/.test(r.payload.portrait)&&h('img',{src:r.payload.portrait,alt:'',loading:'lazy'}),
        h('b',null,r.payload.title),h('small',null,r.payload.specialty??r.payload.description)))))));
  return shell(h(Panel,null,h('h1',{className:'ds-directory-title'},title),
    h('ul',{className:'ds-record-list'},...records.map(r=>h('li',{key:r.slug},kind==='release'?(r.payload.articleSlug?h('a',{href:'/materias/'+r.payload.articleSlug+'/'},r.payload.date+' · '+r.payload.title):r.payload.date+' · '+r.payload.title):
      h('a',{href:prefix+r.slug+'/'},r.payload.title))))));
}

export function newsroomSearch(query,articles=[],consoles=[],profiles=[]) {
 const q=String(query??'').trim().slice(0,100);
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const matches=(...values)=>q&&normalize(values.join(' ')).includes(normalize(q));
 const results=[
  ...articles.filter(a=>matches(a.title,a.summary)).map(a=>({title:a.title,kind:labels[a.content_type],href:'/materias/'+a.slug+'/'})),
  ...consoles.filter(r=>matches(r.payload.title,r.payload.manufacturer)).map(r=>({title:r.payload.title,kind:'Console',href:'/consoles/'+r.slug+'/ficha/'})),
  ...profiles.filter(r=>matches(r.payload.title,r.payload.specialty)).map(r=>({title:r.payload.title,kind:'Equipe',href:'/equipe/'+r.slug+'/'}))
 ];
 return shell(h(Panel,{className:'ds-directory ds-search-page'},
   h('header',{className:'ds-directory-head'},h('span',{className:'ds-directory-kicker'},'Acervo editorial'),
     h('h1',{className:'ds-directory-title'},'Busca')),
   h('form',{action:'/busca/',method:'get',className:'ds-search-form'},
     h('label',{htmlFor:'editorial-search'},'Buscar no portal'),
     h('div',null,h('input',{id:'editorial-search',name:'q',type:'search',maxLength:100,defaultValue:q,placeholder:'Jogos, matérias ou consoles'}),
       h(Action,{type:'submit'},'Buscar'))),
   q?h('div',{className:'ds-search-results'},h('h2',null,results.length+' resultados'),
     results.length?h('ul',{className:'ds-record-list'},...results.map(r=>h('li',{key:r.href},h('a',{href:r.href},h(Tag,null,r.kind),' ',r.title)))):
       h('p',null,'Nenhum resultado. Tente outro termo.')):h('p',null,'Digite um termo para pesquisar no acervo.')));
}
