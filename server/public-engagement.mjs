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
 if(detail&&html.includes('</main>')){
  const buttons=['whatsapp','telegram','facebook','x','copy','native'].map((n,i)=>
   '<button type="button" data-share="'+n+'"'+(n==='native'?' hidden':'')+'>'+l[i+1]+'</button>').join('');
  const box='<section class="gs-share" aria-label="'+l[0]+'"><strong>'+l[0]+'</strong><div>'+buttons+
   '</div><span class="gs-share-status" role="status" aria-live="polite" data-copied="'+l[7]+'"></span></section>';
  const article=html.search(/<article\b[^>]*class="[^"]*\bve-article\b/);
  const end=article>=0?html.indexOf('</header>',article):-1;
  if(end>=0)html=html.slice(0,end+9)+box+html.slice(end+9);
  else html=html.replace('</main>',box+'</main>');
 }
 html=html.replace('</head>','<link rel="stylesheet" href="/assets/next-level/public-engagement.css"></head>');
 return html.replace('</body>','<script defer src="/assets/next-level/public-engagement.js" data-review="'+
   (reviewing?'yes':'no')+'" data-path="'+path+'" data-track="'+(tracking?'yes':'no')+'"></script></body>');
}
