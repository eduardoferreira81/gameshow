import React from 'react';
const h=React.createElement;
const sections=new Map([
  ['/noticias/', ['Notícias','Atualidade','Jogos, estúdios e as comunidades que mantêm essa cultura viva.','desk']],
  ['/reviews/', ['Reviews','Crítica','O que cada jogo propõe e como suas escolhas aparecem na prática.','critique']],
  ['/analises/', ['Análises','Em profundidade','Design, sistemas e as decisões que dão forma aos jogos.','critique']],
  ['/guias/', ['Guias','Na prática','Primeiros passos, rotas e referências para jogar do seu jeito.','desk']],
  ['/retro-lab/', ['Retro Lab','Preservação e comunidade','ROM hacks, homebrews, traduções e outros projetos que reinventam os clássicos.','lab']],
  ['/hardware/', ['Hardware','Tecnologia','Controles, acessórios e equipamentos sob a perspectiva de quem joga.','desk']],
  ['/lancamentos/', ['Lançamentos','Agenda','Estreias organizadas por data e plataforma.','compact']],
]);
const labSections=[
  ['rom-hacks','ROM Hacks','Modificações e melhorias feitas pela comunidade.'],
  ['homebrews','Homebrews','Jogos e ferramentas novos para sistemas clássicos.'],
  ['traducoes','Traduções','Projetos de fãs que levam jogos a mais idiomas.'],
  ['em-andamento','Projetos em andamento','Iniciativas em desenvolvimento ou preservação.'],
];
export function sectionMeta(path){return sections.get(path);}
export function EditorialMasthead({path,headingId,assets}){
  const [title,kicker,description,style]=sectionMeta(path);
  const lab=style==='lab';
  return h('header',{className:'ve-masthead ve-masthead--'+style},
    lab&&h('div',{className:'ve-masthead__media'},h('img',{src:assets+'media/saturn.webp',width:900,height:498,alt:'',fetchPriority:'high'})),
    h('div',{className:'ve-masthead__copy'},
      h('p',{className:'ve-masthead__kicker'},kicker),
      h('h1',{id:headingId,className:'ve-masthead__title'},title),
      h('p',{className:'ve-masthead__deck'},description),
      lab&&h('nav',{className:'ve-lab-nav','aria-label':'Áreas do Retro Lab'},
        ...labSections.map(([id,label])=>h('a',{href:'#'+id,key:id},label)))));
}
export function LabDirectory({children}){
  return h(React.Fragment,null,
    h('section',{className:'ve-lab-directory','aria-labelledby':'lab-directory-title'},
      h('h2',{id:'lab-directory-title',className:'nl-section-title'},'Explore por tipo de projeto'),
      h('p',{className:'ve-masthead__deck'},'O catálogo ainda não está publicado. Conheça as áreas previstas.'),
      h('div',{className:'ve-lab-directory__grid'},
        ...labSections.map(([id,label,description])=>h('section',{id,key:id,className:'ve-lab-directory__item',tabIndex:-1},
          h('h3',null,label),h('p',null,description))))),
    h('section',{className:'ve-lab-reading','aria-labelledby':'lab-reading-title'},
      h('h2',{id:'lab-reading-title',className:'nl-section-title'},'Leitura no Retro Lab'),children));
}
