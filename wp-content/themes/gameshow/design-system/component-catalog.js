'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GSComponentCatalog=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const components={
  consoleCard:['Card de console','.ds-console-showcase-card,.gs-console-card'],
  editorialCard:['Card editorial','.gs-directory-row,.ds-card'],
  profileCard:['Card de perfil','.gs-profile-story,.ds-team-card'],
  adCard:['Publicidade','.gs-rail-ad'],
  contentCard:['Card de conteúdo','.ds-content-card'],
  topicLink:['Link de assunto','.ds-content-card__body nav a'],
  companyBadge:['Badge de fabricante','.gs-company-badge'],
  navigation:['Link de navegação','.nl-nav .ds-nav-link'],
  action:['Botão','.ds-action'],
  viewSwitch:['Lista e grade','.gs-view-switch button'],
  filter:['Filtro','.console-toolbar .ds-action'],
  pageHeader:['Cabeçalho de página','.ds-page-header h1'],
  publicationDay:['Separador de data','.ds-publication-day,.ds-editorial-divider'],
  input:['Campo de formulário','.gs-console-filter input,.gs-console-filter select'],
  footer:['Rodapé','.gs-site-footer'],
  breadcrumb:['Trilha de navegação','.ds-breadcrumb'],
  articleCard:['Card de matéria','.ds-card'],
  featureCard:['Card de destaque','.ds-feature-card,.home-hero'],
  reviewCard:['Card de review','.ds-review-card'],
  releaseCard:['Card de lançamento','.ds-calendar-release'],
  releaseFeatureCard:['Card de lançamento editorial','.ds-release-feature-card'],
  consolePanel:['Painel de console','.console-facts-card,.console-variant-card'],
  gallery:['Galeria de imagens','.article-gallery'],
  galleryButton:['Setas da galeria','.article-gallery button'],
  search:['Busca no cabeçalho','.gs-header-search__panel'],
  menu:['Menu móvel','.gs-mobile-menu'],
  select:['Seletor','.gs-select-native'],
  tag:['Tag editorial','.ds-tag'],
  pagination:['Paginação','.gs-pagination'],
  panel:['Painel','.ds-panel'],
  table:['Tabela','.entry-content table'],
  link:['Link editorial','.gs-editorial-link'],
  calendar:['Calendário','.ds-calendar'],
  articleHeader:['Cabeçalho de matéria','.ds-article-kickers'],
  profile:['Perfil editorial','.ds-profile-intro'],
  toolbar:['Barra de filtros','.console-toolbar'],
  sectionHeading:['Título de seção','.ds-section-heading'],
  contentHeading:['Cabeçalho de card','.ds-content-card__header'],
  railCard:['Card lateral','.gs-rail-card'],
  hero:['Destaque principal','.home-hero'],
  railItem:['Item de destaque lateral','.ds-rail-card'],
  consoleName:['Nome do console','.gs-console-name'],
  calendarItem:['Item do calendário','.ds-home-release-compact'],
  dateBadge:['Data do calendário','.ds-calendar-release time,.ds-home-release-compact time,.ds-release-feature-card__date'],
  textLink:['Link de seção','.ds-text-link'],
  formLabel:['Rótulo de formulário','.nr-field label'],
  tableRow:['Linha de tabela','.entry-content tr'],
  galleryImage:['Imagem da galeria','.article-gallery img'],
  breadcrumbCurrent:['Página atual da trilha','.ds-breadcrumb-current'],
  header:['Cabeçalho do site','.gs-mast'],
  cardSurface:['Superfície de card','.ds-card-surface'],
  icon:['Ícone','.ds-icon'],
  contentIcon:['Ícone de seção','.ds-section-icon'],
  editorialTag:['Tag de notícia','.ds-tag[data-content-type="news"]'],
  reviewTag:['Tag de review','.ds-tag[data-content-type="review"]'],
  actionPrimary:['Botão · principal','.ds-action[data-variant="primary"]'],
  actionSecondary:['Botão · secundário','.ds-action[data-variant="secondary"]'],
  actionAccent:['Botão · destaque','.ds-action[data-variant="accent"]'],
  actionOutline:['Botão · contorno','.ds-action[data-variant="outline"]'],
  actionNeutral:['Botão · neutro','.ds-action[data-variant="neutral"]'],
  actionDanger:['Botão · perigo','.ds-action[data-variant="danger"]'],
  score:['Nota de avaliação','.ds-score'],
  share:['Compartilhamento','.ds-share-panel'],
  consolePhoto:['Imagem de console','.gs-console-photo'],
  articleImage:['Imagem editorial','.ds-article-image'],
  mobileNavigation:['Navegação móvel','.gs-mobile-menu .nl-nav']
 };
 const legacy={relatedCard:['Leia também','.ds-content-card'],topicsCard:['Explore por assunto','.ds-content-card']};
 const lookup=id=>components[id]??legacy[id];
 const ranges={radius:[0,24],border:[0,4],shadow:[0,24],padding:[0,32],fontSize:[10,48]};
 const colors=['background','foreground','borderColor'];
 const sample=(id)=>({radius:2,border:1,shadow:12,padding:12,fontSize:16});
 function valid(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>Object.keys(components).length+Object.keys(legacy).length)return false;
  return Object.entries(value).every(([id,v])=>!!lookup(id)&&v&&typeof v==='object'&&!Array.isArray(v)&&
   Object.entries(v).every(([k,x])=>Object.hasOwn(ranges,k)?Number.isInteger(x)&&x>=ranges[k][0]&&x<=ranges[k][1]:
    colors.some(c=>k==='light_'+c||k==='dark_'+c)&&typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)));
 }
 function css(value){
  if(!valid(value))return '';
  let out='';
  const root=':root:is([data-gs-theme="next-level"],[data-gs-concept])[data-direction="next-level"]';
  const select=(id,state='')=>{
   const parts=lookup(id)[1].split(',').map(s=>root+state+' '+s);
   parts.push(':root[data-gs-concept][data-direction="next-level"]'+state+' [data-ds-component="'+id+'"]');
   return parts.join(',');
  };
  for(const [id,v] of Object.entries(value)){
   const selectors=select(id);
   let rules=[];
   if(v.radius!==undefined)rules.push('border-radius:'+v.radius+'px!important');
   if(v.border!==undefined)rules.push('border-width:'+v.border+'px!important','border-style:solid!important');
   if(v.shadow!==undefined)rules.push('box-shadow:0 4px '+v.shadow+'px #14153924!important');
   if(v.padding!==undefined)rules.push('padding:'+v.padding+'px!important');
   if(v.fontSize!==undefined)rules.push('font-size:'+v.fontSize+'px!important');
   if(rules.length)out+=selectors+'{'+rules.join(';')+'}\n';
   for(const mode of ['light','dark']){
    const props={background:'background',foreground:'color',borderColor:'border-color'},r=[];
    for(const [key,prop] of Object.entries(props))if(v[mode+'_'+key])r.push(prop+':'+v[mode+'_'+key]+'!important');
    if(r.length){
     const sel=select(id,'[data-theme="'+mode+'"]');
     out+=sel+'{'+r.join(';')+'}\n';
     const auto=select(id,':not([data-theme])');
     out+='@media(prefers-color-scheme:'+mode+'){'+auto+'{'+r.join(';')+'}}\n';
    }
   }
  }
  return out;
 }
 return {components,ranges,colors,sample,valid,css};
});

