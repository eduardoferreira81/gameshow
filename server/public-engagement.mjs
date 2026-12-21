import {validAnalyticsPath} from '../cms/public-analytics.mjs';
const labels={
 'pt-BR':['Compartilhar','WhatsApp','Telegram','Facebook','X','Copiar link','Compartilhar pelo dispositivo','Link copiado'],
 en:['Share','WhatsApp','Telegram','Facebook','X','Copy link','Share using device','Link copied'],
 es:['Compartir','WhatsApp','Telegram','Facebook','X','Copiar enlace','Compartir desde el dispositivo','Enlace copiado']
};
const shareIcons={
 whatsapp:'<path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.3-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c0 4 3 7 7 7l1-2-3-1-1 1-3-3 1-1-1-2Z"/>',
 telegram:'<path d="m3 11 18-7-4 16-6-5-3 3v-5l9-7-11 6Z"/>',
 facebook:'<path d="M14 21v-8h3l1-4h-4V7c0-2 1-3 4-2V2c-5-1-8 1-8 5v2H7v4h3v8"/>',
 x:'<path d="M4 3h4l12 18h-4L4 3Zm16 0L4 21"/>',
 copy:'<path d="M9 8H5v13h12v-4M9 3h12v13H9z"/>',
 native:'<path d="M12 16V3m-5 5 5-5 5 5M5 12v9h14v-9"/>'
};
export function engagementMarkup(html,path,locale='pt-BR',{reviewing=false,tracking=false}={}){
 if(!validAnalyticsPath(path)||!html.includes('</body>'))return html;
 const l=labels[locale]??labels['pt-BR'];
 const detail=/^\/(?:materias|noticias|jogos|eventos|equipe)\/[a-z0-9-]+\/$/.test(path)||
   /^\/consoles\/[a-z0-9-]+\/(?:ficha\/)?$/.test(path);
 if(detail&&html.includes('</main>')){
  const buttons=['whatsapp','telegram','facebook','x','copy','native'].map((n,i)=>
   '<button type="button" data-share="'+n+'" aria-label="'+l[i+1]+'" title="'+l[i+1]+'"'+(n==='native'?' hidden':'')+'>'+
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shareIcons[n]+'</svg>'+
   (i>=4?'<span>'+l[i+1]+'</span>':'')+'</button>').join('');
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
