import React from 'react';
const h=React.createElement;
const house=new Map([
  ['Notícias','news'], ['Reviews','review'], ['Guias','guide'], ['Análises','analysis'],
  ['Lançamentos','release'], ['Hardware','hardware'], ['Retro Lab','lab'],
]);
export const articleTreatment=kind=>house.get(kind);

export function EditorialArticle({kind,title,summary,byline,tags,score,media,related,children}) {
  const treatment=articleTreatment(kind);
  return h('article',{className:'entry gs-article ve-article','data-ve-article':treatment},
    h('header',{className:'ve-article__heading'},
      h('div',{className:'ve-article__intro'},
        h('p',{className:'ve-article__kicker'},kind),
        title,summary,
        (byline||tags)&&h('div',{className:'ve-article__meta'},byline,tags)),
      score&&h('div',{className:'ve-article__review-score'},score)),
    media,
    h('div',{className:'ve-article__lower'+(related?' ve-article__lower--related':'')},
      h('div',{className:'ve-article__reading'},children),
      related));
}
