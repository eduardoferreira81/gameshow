import React from 'react';
import {Action} from '../design-system/action.mjs';
import {Icon,SectionHeading,Media,StoryCard} from '../design-system/editorial-ui.mjs';
const h=React.createElement;
const highlights=[
 ['Novidade','RPG épico ganha nova expansão','side-rpg','/previa/rpg-expansao/'],
 ['Hardware','Placa de vídeo com nova geração','side-hardware','/previa/placa-de-video/'],
 ['Retro Lab','O clássico que marcou uma era','side-retro','/previa/classico/']
];
const news=[
 ['Aventura de mundo aberto chega em todas as plataformas','news-city','/previa/mundo-aberto/','Hoje · 5 min de leitura'],
 ['Novo update traz melhorias de desempenho e correções','news-pad','/previa/novo-update/','Hoje · 3 min de leitura'],
 ['Indie brasileiro surpreende e ganha destaque internacional','news-game','/previa/indie-brasileiro/','Ontem · 4 min de leitura']
];
const reviews=[
 ['Final Fantasy VII Rebirth','review-rpg','9,5','PS5 · PC · XSX','/previa/final-fantasy-vii-rebirth/'],
 ['Forza Motorsport','review-car','9,0','Xbox · PC','/previa/forza-motorsport/']
];
const releases=[
 ['27','MAR','Racer Nexus','calendar-car','PS5 · XSX · PC','/previa/racer-nexus/'],
 ['28','MAR','Chronicles of Valen','calendar-rpg','PS5 · PC','/previa/chronicles-of-valen/'],
 ['04','ABR','Steel Frontier','calendar-action','PS5 · XSX · PC','/previa/steel-frontier/']
];
const team=[
 ['Pixel','Retrogaming','pixel'],['Kika','RPG & JRPG','kika'],
 ['Ryuji','Jogos de luta','ryuji'],['Byte','Hardware','byte']
];
const more=[['gamepad','Guias e detonados','/guias/'],['book','Análises técnicas','/analises/'],['team','Comunidade','/retro-lab/'],['grid','Especiais e coleções','/consoles/']];
export const homeTeam=team.map(([name,area,image])=>({name,area,image,slug:name.toLowerCase()}));
export function HomeEditorial({assets,published=[]}){
 const heading=(icon,title,href,linkText)=>h(SectionHeading,{icon,title,href,linkText});
 const media=(name,priority=false)=>h(Media,{name,assets,priority});
 const panel=(head,...children)=>h('section',{className:'ds-panel'},head,...children);
 const group=(name,...children)=>h('div',{className:name},...children);
 const hero=h('article',{className:'home-hero'},
   group('home-hero__art',media('hero',true)),
   group('home-hero__copy',
     h('span',{className:'ds-badge'},'Análise'),
     h('h1',null,'Expedition ',h('em',null,'33')),
     h('p',{className:'home-hero__subtitle'},'Uma jornada épica que mistura emoção, estratégia e beleza visual'),
     h('p',{className:'home-hero__description'},'Descubra por que este RPG está conquistando jogadores em todo o mundo.'),
     group('ds-actions',h(Action,{href:'/previa/expedition-33/',icon:h(Icon,{name:'play'})},'Ler análise ',h(Icon,{name:'arrow'})),h(Action,{href:'/previa/expedition-33/#detalhes',variant:'outline'},'Ver detalhes')),
     h('span',{className:'home-hero__dots','aria-hidden':true},h('i'),h('i'),h('i'))));
 const rail=h('aside',{className:'home-rail','aria-label':'Mais destaques'},...highlights.map(([tag,title,image,href])=>
   h('a',{className:'ds-rail-card',href,key:tag},media(image),
     h('div',null,h('span',{className:'ds-badge','data-tone':tag==='Hardware'?'lime':'violet'},tag),h('b',null,title)),h(Icon,{name:'arrow'}))));
 const stories=published.length?published.slice(0,3).map((a,i)=>({title:a.title,href:'/noticias/'+encodeURIComponent(a.slug)+'/',image:null,meta:'Notícia'})):
   news.map(([title,image,href,meta])=>({title,image,href,meta}));
 const newsPanel=panel(heading('bolt','Últimas notícias','/noticias/'),
   group('home-news-cards',...stories.map(a=>h(StoryCard,{...a,assets,key:a.href}))));
 const reviewPanel=panel(heading('star','Reviews em destaque','/reviews/'),
   group('home-reviews',...reviews.map(([title,image,score,platform,href])=>
     h('article',{className:'ds-review-card',key:title},
       h('a',{href,className:'ds-review-card__link'},media(image),
         h('div',null,h('h3',null,title),h('small',null,platform)),
         h('div',{className:'ds-score','aria-label':'Nota '+score+' de 10'},h('b',null,score),h('small',null,'Excelente')))))));
 const calendar=panel(heading('calendar','Calendário de lançamentos','/lancamentos/','Ver completo'),
   h('ol',{className:'ds-calendar'},...releases.map(([day,month,title,image,platform,href])=>
     h('li',{key:title},h('a',{href},h('time',null,h('b',null,day),h('small',null,month)),media(image),h('div',null,h('b',null,title),h('small',null,platform)))))));
 const retro=panel(heading('lab','Retro Lab','/retro-lab/','Conheça mais'),
   h('article',{className:'ds-feature-card'},media('retro'),h('div',null,h('h3',null,'Sonic Megamix'),
     h('p',null,'O hack que expande o clássico no Mega Drive.'),h(Action,{href:'/previa/sonic-megamix/',size:'sm'},'Explorar ',h(Icon,{name:'arrow'})))));
 const hardware=panel(heading('chip','Hardware & tecnologia','/hardware/','Ver mais'),
   h('article',{className:'ds-hardware-card'},media('hardware'),h('div',null,h('h3',null,'Novo controle promete mais precisão e durabilidade.'),
     h('p',null,'Conheça a tecnologia dos controles.'),h(Action,{href:'/previa/controle/',size:'sm',label:'Ver hardware'},h(Icon,{name:'arrow'})))));
 const teamPanel=panel(heading('team','Equipe editorial','/redacao/','Conheça a equipe'),
   group('ds-team-grid',...homeTeam.map(({name,area,image,slug})=>h('article',{className:'ds-team-card',key:slug},
     h('a',{href:'/redacao/'+slug+'/'},media(image),h('div',null,h('b',null,name),h('small',null,area)))))));
 const morePanel=panel(heading('layers','Mais conteúdos'),
   group('ds-more-grid',...more.map(([icon,title,href])=>h('a',{className:'ds-more-card',href,key:title},h(Icon,{name:icon}),h('span',null,title)))));
 return h('main',{id:'conteudo',className:'editorial-home'},group('home-shell',
   h('section',{className:'home-lead','aria-label':'Destaques editoriais'},hero,rail),
   h('aside',{className:'home-ad','aria-label':'Espaço publicitário reservado'},h(Icon,{name:'gamepad'}),
     h('div',null,h('b',null,'Espaço publicitário'),h('small',null,'728 × 90 · Anuncie no portal'))),
   group('home-news-grid',newsPanel,reviewPanel),group('home-feature-grid',calendar,retro,hardware),
   group('home-bottom-grid',teamPanel,morePanel),h('p',{className:'home-demo-note'},'Prévia editorial · Imagens e pautas demonstrativas.')));
}
export function TeamPage({slug,assets}){
 const person=homeTeam.find(p=>p.slug===slug);if(!person)return null;
 return h('main',{id:'conteudo',className:'editorial-home'},h('div',{className:'home-shell ds-panel ds-team-profile'},
  h(Media,{name:person.image,assets}),h('div',null,h('p',null,'Equipe editorial'),h('h1',null,person.name),h('p',null,person.area),h(Action,{href:'/redacao/'},'Ver equipe'))));
}

const samples=[
 ['Expedition 33','Análise','hero','Uma jornada épica que mistura emoção, estratégia e beleza visual.','expedition-33'],
 ...highlights.map(([tag,title,image,href])=>[title,tag,image,'Destaque editorial demonstrativo.',href.split('/')[2]]),
 ...news.map(([title,image,href])=>[title,'Notícia',image,'Pauta demonstrativa para a capa editorial.',href.split('/')[2]]),
 ...reviews.map(([title,image,score])=>[title,'Review',image,'Exemplo visual de nota '+score+' de 10.',title==='Forza Motorsport'?'forza-motorsport':'final-fantasy-vii-rebirth']),
 ...releases.map(([, ,title,image, ,href])=>[title,'Lançamento',image,'Entrada demonstrativa do calendário.',href.split('/')[2]]),
 ['Sonic Megamix','Retro Lab','retro','Exemplo de apresentação de um projeto da comunidade.','sonic-megamix'],
 ['Novo controle','Hardware','hardware','Exemplo de apresentação de hardware.','controle']
];
export function SamplePage({slug,assets}){
 const sample=samples.find(([title,kind,image,summary,key])=>key===slug);
 if(!sample)return null;
 const [title,kind,image,summary]=sample;
 return {title,main:h('main',{id:'conteudo',className:'editorial-home'},h('div',{className:'home-shell'},
   h('article',{className:'ds-panel ds-team-profile'},h(Media,{name:image,assets,priority:true}),
     h('div',{id:'detalhes'},h('p',null,kind+' · Demonstração editorial'),h('h1',null,title),h('p',null,summary),
       h(Action,{href:'/'},'Voltar à capa')))))};
}
export function TeamDirectory({assets}){
 return h('main',{id:'conteudo',className:'editorial-home'},h('div',{className:'home-shell'},
   h('section',{className:'ds-panel'},h('h1',null,'Equipe editorial'),
     h('div',{className:'ds-team-grid'},...homeTeam.map(({name,area,image,slug})=>
       h('article',{className:'ds-team-card',key:slug},h('a',{href:'/redacao/'+slug+'/'},h(Media,{name:image,assets}),
         h('div',null,h('b',null,name),h('small',null,area)))))),
     h('p',null,h('a',{href:'/redacao/lia-vetor/'},'Lia Vetor'),' · ',h('a',{href:'/redacao/caio-bit/'},'Caio Bit')))));
}
