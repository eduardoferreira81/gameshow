import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {SharePanel} from '../design-system/navigation-tools.mjs';
import {validAnalyticsPath} from '../cms/public-analytics.mjs';
const labels={
 'pt-BR':['Compartilhar','WhatsApp','Telegram','Facebook','X','Copiar link','Compartilhar pelo dispositivo','Link copiado'],
 en:['Share','WhatsApp','Telegram','Facebook','X','Copy link','Share using device','Link copied'],
 es:['Compartir','WhatsApp','Telegram','Facebook','X','Copiar enlace','Compartir desde el dispositivo','Enlace copiado']
};
export function engagementMarkup(html,path,locale='pt-BR',{reviewing=false,tracking=false}={}){
 if(!validAnalyticsPath(path)||!html.includes('</body>'))return html;
 const l=labels[locale]??labels['pt-BR'];
 const detail=/^\/(?:materias|noticias|jogos|eventos|equipe)\/[a-z0-9-]+\/$/.test(path)||
   /^\/consoles\/[a-z0-9-]+\/(?:ficha\/)?$/.test(path);
 if(detail&&html.includes('</main>')&&!html.includes('data-no-share="true"')){
  const box=renderToStaticMarkup(React.createElement(SharePanel,{labels:l}));
  const article=html.search(/<article\b[^>]*class="[^"]*\bve-article\b/);
  const end=article>=0?html.indexOf('</header>',article):-1;
  if(end>=0){
   html=html.slice(0,end+9)+box+html.slice(end+9);
   html=html.replace(/(<section class="gs-share ds-share-panel"[\s\S]*?<\/section>)(<\/article>)/,'$1$2');
  }
  else html=html.replace('</main>',box+'</main>');
 }
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/public-engagement.css"></head>');
 return html.replace('</body>','<script defer src="/assets/next-level/public-engagement.js" data-review="'+
   (reviewing?'yes':'no')+'" data-path="'+path+'" data-track="'+(tracking?'yes':'no')+'"></script></body>');
}
