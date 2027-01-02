'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const node=(tag,txt,attrs={})=>{
  const n=document.createElement(tag),text=()=>window.GSAdminI18n?window.GSAdminI18n.make(String(txt)):document.createTextNode(String(txt));
  if(tag==='button'){
   n.className='ds-action';n.dataset.variant='outline';n.dataset.size='sm';
   const label=document.createElement('span');label.className='ds-action__content';if(txt!==null)label.append(text());n.append(label);
  }else{if(txt!==null)n.append(text());if(tag==='select')n.classList.add('gs-select-native');}
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;
 };
 const button=(label,fn)=>{const b=node('button',label,{type:'button'});b.onclick=()=>run(fn);return b;};
 const status=message=>{el('nr-status').textContent=message;};
 let csrf='',role='',current='Painel';
 async function request(path,body) {
  const r=await fetch('/api/cms/workspace/'+path,{method:body?'POST':'GET',credentials:'same-origin',
   headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
  let data;try{data=await r.json();}catch{throw Error('O servidor não retornou uma resposta válida. Verifique a sessão e tente novamente.');}if(!r.ok){const e=Error(data.message||data.error||'Falha na operação');e.code=data.error;e.reason=data.reason;throw e;}return data;
 }
 const errors={FORBIDDEN:'Acesso negado para esta ação. Confira seu papel com o administrador.',
  CONFLICT:'O registro mudou. Reabra a tela antes de salvar novamente.',INVALID:'Confira os campos obrigatórios e tente novamente.',
  SEPARATION:'A ação exige outro responsável ou uma exceção justificada do administrador.',
  UNAUTHENTICATED:'Entre novamente para continuar.',MEDIA_DISABLED:'Uploads estão desativados ou seu papel não permite enviar imagens.',
  MEDIA_STORAGE_UNAVAILABLE:'Não foi possível gravar a imagem no armazenamento. Verifique o diretório e os logs do servidor.',
  UNAVAILABLE:'Serviço indisponível. Verifique a operação e os logs do servidor.'};
 async function fetchRecords(kind){
  const rows=[];
  for(let offset=0;;offset+=500){const page=await request('records?kind='+kind+'&offset='+offset);rows.push(...page);if(page.length<500)return rows;}
 }
 const fetchMedia=()=>fetchRecords('media');
 function imageGameOptions(records,selected=''){
  return records.filter(r=>r.state==='published'||r.state==='draft'||r.slug===selected)
   .sort((a,b)=>(a.payload.title||a.slug).localeCompare(b.payload.title||b.slug,'pt-BR'))
   .map(r=>[r.slug,(r.payload.title||r.slug)+(r.state==='draft'?' · Rascunho':r.state==='archived'?' · Arquivado':'')]);
 }

 const gameNames=new Map(),gameCatalog=new Map(),companyNames=new Map(),platformNames=new Map();
 const extraPlatforms=[['pc','PC'],['macos','macOS'],['linux','Linux'],['android','Android'],['ios','iOS'],['xbox-series-s','Xbox Series S']];
 async function fetchOrganization(){
  const [companies,platforms]=await Promise.all([fetchRecords('source'),fetchRecords('console')]);
  companyNames.clear();platformNames.clear();
  for(const r of companies.filter(r=>r.payload.category==='company'&&r.state!=='archived'))companyNames.set(r.slug,r.payload.name||r.slug);
  for(const [id,name] of extraPlatforms)platformNames.set(id,name);
  for(const r of platforms.filter(r=>r.state==='published'))platformNames.set(r.slug,r.payload.title||r.slug);
  return {companies,platforms};
 }
 async function fetchGames(){
  const rows=await fetchRecords('game');gameNames.clear();gameCatalog.clear();
  for(const r of rows){gameNames.set(r.slug,r.payload.title||r.slug);gameCatalog.set(r.slug,r);}return rows;
 }
 const readable=s=>String(s||'').replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 const gameName=s=>gameNames.get(s)||readable(s);
 const imageName=r=>r.payload?.title||r.payload?.alt||readable(r.slug);
 const imageGames=r=>[...new Set([
  ...(r.gameSlugs??[]),...(r.payload?.gameSlugs??[]),r.payload?.gameSlug,
  ...[...gameCatalog].filter(([,g])=>g.payload?.imageMedia===r.slug||(g.payload?.galleryMedia??[]).includes(r.slug)).map(([slug])=>slug)
 ].filter(Boolean))];
 const imageCompany=r=>r.payload?.companySlug||gameCatalog.get(imageGames(r)[0])?.payload?.companySlug||'';
 const formatBytes=value=>{const n=Number(value);if(!Number.isFinite(n)||n<0)return 'não registrado';if(n<1024)return n+' bytes';if(n<1024*1024)return (n/1024).toFixed(1)+' KB';return (n/1024/1024).toFixed(2)+' MB';};
 function mediaLibrary(parent,records,scope='all'){
  records=records.filter(r=>{const type=r.payload?.assetType||'game-art';return scope==='games'?type==='game-art':scope==='consoles'?type.startsWith('console-'):scope==='other'?type!=='game-art'&&!type.startsWith('console-'):true;});
  const bar=node('div',null,{class:'nr-toolbar nr-media-filters'}),search=node('input',null,{type:'search',placeholder:'Imagem, jogo ou crédito','aria-label':'Buscar imagens'});
  const company=node('select',null,{'aria-label':'Filtrar por empresa'}),platform=node('select',null,{'aria-label':'Filtrar por plataforma'}),
   game=node('select',null,{'aria-label':'Filtrar por jogo'}),
   consoleFilter=node('select',null,{'aria-label':'Filtrar por console'}),typeFilter=node('select',null,{'aria-label':'Filtrar por tipo de mídia'}),gallery=node('div',null,{class:'nr-media-results'}),
   controls=node('div',null,{class:'nr-actions'}),count=node('p','',{role:'status'});
  const rows=records.flatMap(r=>{const linked=imageGames(r);return (linked.length?linked:['']).map(game=>({r,game,platform:r.payload?.platformSlug||'',company:r.payload?.companySlug||gameCatalog.get(game)?.payload?.companySlug||'',console:r.payload?.consoleSlug||'',type:r.payload?.assetType||'game-art'}));});
  const companyName=id=>companyNames.get(id)||(id?readable(id):'Sem empresa vinculada');
  const platformName=id=>platformNames.get(id)||(id?readable(id):'Sem plataforma vinculada');
  function platformDisplay(id,game){
   if(id)return platformName(id);
   const ids=gameCatalog.get(game)?.payload?.platformSlugs??[];
   if(!ids.length)return 'Geral · sem versão identificada';
   const names=ids.map(platformName);
   return 'Geral · '+names.slice(0,3).join(', ')+(names.length>3?' +'+(names.length-3):'');
  }
  const title=id=>id?gameName(id):'Sem jogo vinculado';
  const consoleName=id=>id?(platformNames.get(id)||readable(id)):'Sem console';
  const typeNames={'game-art':'Arte de jogo','console-photo':'Foto de console','console-logo':'Logo de console','console-edition':'Edição de console','profile-portrait':'Retrato editorial',other:'Outra mídia'};
  const typeName=id=>typeNames[id]||id;
  const normalize=id=>id==='__none'?'':id;
  const matches=(r,field,select)=>!select.value||r[field]===normalize(select.value);
  function options(select,ids,label,display){
   const previous=select.value;
   select.replaceChildren(node('option',label,{value:''}));
   for(const id of [...new Set(ids)].sort((a,b)=>display(a).localeCompare(display(b),'pt-BR')))
    select.append(node('option',display(id),{value:id||'__none'}));
   if([...select.options].some(o=>o.value===previous))select.value=previous;
  }
  function filters(){
   options(consoleFilter,rows.map(r=>r.console).filter(Boolean),'Todos os consoles',consoleName);
   options(typeFilter,rows.map(r=>r.type),'Todos os tipos',typeName);
   options(company,[...companyNames.keys(),...rows.map(r=>r.company)],'Todas as empresas',companyName);
   const subset=rows.filter(r=>matches(r,'company',company));
   options(platform,[...platformNames.keys(),...subset.map(r=>r.platform)],'Todas as plataformas',platformName);
   options(game,[...gameCatalog.keys()].filter(id=>!company.value||((gameCatalog.get(id)?.payload?.companySlug||'')===normalize(company.value)))
     .concat(subset.filter(r=>matches(r,'platform',platform)).map(r=>r.game)),'Todos os jogos',title);
  }
  let view='grid';
  const viewControl=window.GSViewSwitch.create({value:view,onChange:key=>{view=key;draw();}});
  controls.append(viewControl);
  const labeled=(label,control)=>{const l=node('label',label);l.append(control);return l;};
  bar.append(labeled('Buscar',search),labeled('Empresa',company),labeled('Plataforma',platform));
  if(scope!=='consoles')bar.append(labeled('Jogo',game));
  bar.append(labeled('Console',consoleFilter),labeled('Tipo',typeFilter));
  parent.append(bar,node('p',scope==='consoles'?'Imagens agrupadas pelo console vinculado ou pela plataforma informada.':scope==='other'?'Organização por empresa e, dentro dela, por plataforma ou console. O filtro de plataforma mostra apenas imagens vinculadas àquela versão.':'Imagens gerais do jogo aparecem sem versão específica. O filtro de plataforma mostra apenas imagens vinculadas àquela versão.',{class:'nr-media-filter-note'}),controls,count,gallery);
  function draw(){
   const q=search.value.trim().toLocaleLowerCase('pt-BR');
   const visible=rows.filter(v=>matches(v,'company',company)&&matches(v,'platform',platform)&&matches(v,'game',game)&&matches(v,'console',consoleFilter)&&matches(v,'type',typeFilter)&&
    [consoleName(v.console),typeName(v.type),imageName(v.r),v.r.slug,v.r.payload?.credit,companyName(v.company),platformName(v.platform),title(v.game)].join(' ').toLocaleLowerCase('pt-BR').includes(q));
   viewControl.setValue(view);
   count.textContent=new Set(visible.map(v=>v.r.slug)).size+' imagens encontradas';gallery.className='nr-media-results nr-media-'+view;gallery.replaceChildren();
   if(!visible.length){empty(gallery,'Nenhuma imagem vinculada aos filtros selecionados.');return;}
   const tree=new Map();
   for(const entry of visible){
    const rootKey=(scope==='other'?entry.company:scope==='consoles'?entry.console||entry.platform:entry.game)||'__none',platformKey=entry.platform||'__general';
    if(!tree.has(rootKey))tree.set(rootKey,{entries:[],platforms:new Map()});
    const group=tree.get(rootKey);group.entries.push(entry);
    if(!group.platforms.has(platformKey))group.platforms.set(platformKey,[]);
    group.platforms.get(platformKey).push(entry);
   }
   const rootName=id=>scope==='other'?companyName(id):scope==='consoles'?consoleName(id):title(id);
   for(const [rootKey,groupData] of [...tree.entries()].sort((a,b)=>rootName(a[0]==='__none'?'':a[0]).localeCompare(rootName(b[0]==='__none'?'':b[0]),'pt-BR'))){
    const gameSlug=scope==='other'?'':rootKey==='__none'?'':rootKey,rootSlug=rootKey==='__none'?'':rootKey,
     folder=node('details',null,{class:'nr-media-group '+(scope==='other'?'nr-media-company-folder':'nr-media-game-folder')}),
     rootCards=node('div',null,{class:'nr-media-folder-grid'}),platformFolders=node('div',null,{class:'nr-media-platform-folders'});
    folder.open=Boolean(scope==='other'?company.value&&normalize(company.value)===rootSlug:scope==='consoles'?(consoleFilter.value&&normalize(consoleFilter.value)===rootSlug)||(platform.value&&normalize(platform.value)===rootSlug):game.value&&normalize(game.value)===rootSlug);
    const gameRecord=scope==='other'?null:gameCatalog.get(gameSlug),coverEntry=groupData.entries.find(entry=>entry.r.slug===gameRecord?.payload?.imageMedia)||groupData.entries.find(entry=>!entry.platform)||groupData.entries[0];
    const summary=node('summary',null,{class:'nr-media-game-summary '+(scope==='other'?'nr-media-company-summary':'')});
    if(coverEntry)thumb(summary,coverEntry.r.payload.assetPath,coverEntry.r.payload.alt||imageName(coverEntry.r));
    const label=node('span',null,{class:'nr-media-game-summary-label'});
    label.append(node('strong',rootName(rootSlug)),node('small',groupData.entries.length+' '+(groupData.entries.length===1?'imagem':'imagens')));
    summary.append(label);
    folder.append(summary,rootCards,platformFolders);gallery.append(folder);
    for(const [platformKey,entries] of [...groupData.platforms.entries()].sort((a,b)=>(scope==='other'?platformName(a[0]==='__general'?'':a[0]):platformDisplay(a[0]==='__general'?'':a[0],gameSlug)).localeCompare(scope==='other'?platformName(b[0]==='__general'?'':b[0]):platformDisplay(b[0]==='__general'?'':b[0],gameSlug),'pt-BR'))){
     const platformSlug=platformKey==='__general'?'':platformKey,generalGameImages=scope==='consoles'||scope!=='other'&&platformKey==='__general',
      subfolder=generalGameImages?null:node('details',null,{class:'nr-media-group nr-media-platform-folder'}),cards=generalGameImages?rootCards:node('div',null,{class:'nr-media-folder-grid'});
     const subfolderTitle=scope==='other'?(platformSlug?platformName(platformSlug):'Geral · sem plataforma'):platformDisplay(platformSlug,gameSlug);
     if(subfolder){subfolder.open=Boolean(platform.value&&normalize(platform.value)===platformSlug);subfolder.append(node('summary',subfolderTitle+' · '+entries.length),cards);platformFolders.append(subfolder);}
     for(const {r,company:c,platform:p,game:g} of entries){
    const card=node('article',null,{class:'nr-media-card'}),visual=node('div',null,{class:'nr-media-visual'}),
     info=node('div',null,{class:'nr-media-card-info'}),links=node('dl',null,{class:'nr-media-links'}),
     footer=node('div',null,{class:'nr-media-card-footer'});
    thumb(visual,r.payload.assetPath,r.payload.alt);
    const image=visual.querySelector?.('img')||null,technical=node('small','Resolução · '+(r.payload.imageWidth&&r.payload.imageHeight?r.payload.imageWidth+' × '+r.payload.imageHeight+' px':'lendo arquivo…')+' · Tamanho · '+formatBytes(r.payload.sizeBytes),{class:'nr-media-technical'});
    const updateResolution=()=>{if(image?.naturalWidth&&image?.naturalHeight)technical.textContent='Resolução · '+image.naturalWidth+' × '+image.naturalHeight+' px · Tamanho · '+formatBytes(r.payload.sizeBytes);};
    if(image){image.addEventListener('load',updateResolution,{once:true});image.addEventListener('error',()=>{technical.textContent='Resolução · indisponível · Tamanho · '+formatBytes(r.payload.sizeBytes);},{once:true});if(image.complete)updateResolution();}
    if(image&&!r.payload.sizeBytes&&String(r.payload.assetPath||'').startsWith('/'))fetch(r.payload.assetPath,{method:'HEAD',credentials:'same-origin'}).then(response=>{const n=Number(response.headers.get('content-length'));if(response.ok&&n>0){r.payload.sizeBytes=n;updateResolution();}}).catch(()=>{});
    const details=[['Empresa',companyName(c)],['Plataforma',platformDisplay(p,g)],...(scope==='consoles'?[]:[['Jogo',title(g)]]),['Console',consoleName(r.payload.consoleSlug)],['Tipo',typeName(r.payload.assetType||'game-art')]];
    for(const [label,value] of details){
     links.append(node('dt',label),node('dd',value));
    }
    const rightsLabel=r.imageRightsVerified?'🟢 Autorização verificada':'🔴 Autorização pendente';
    info.append(node('strong',imageName(r),{class:'nr-media-card-title',title:imageName(r)}),node('small',rightsLabel,{class:'nr-media-rights-status'}),links,
      node('small',r.payload.credit||'Crédito não informado',{class:'nr-media-credit'}),technical);
    footer.append(recordInfo(r.state,r.revision));
    if(['admin','publisher'].includes(role))footer.append(button('Editar',()=>mediaForm(r)));
    if(!c&&['admin','publisher'].includes(role))footer.append(button(gameCatalog.has(g)?'Vincular empresa ao jogo':'Vincular empresa',async()=>{
     if(gameCatalog.has(g))await structuredForm('game',gameCatalog.get(g));else await mediaForm(r);
     document.querySelector('#nr-content select[name="companySlug"]')?.focus();
    }));
    card.append(visual,info,footer);cards.append(card);
     }
    }
   }
  }
  company.onchange=()=>{platform.value='';game.value='';filters();draw();};
  platform.onchange=()=>{game.value='';filters();draw();};game.onchange=draw;consoleFilter.onchange=draw;typeFilter.onchange=draw;search.oninput=draw;
  filters();draw();
 }
 async function run(fn){try{status('');await fn();}catch(e){const msg=e.message&&e.message!==e.code?e.message:(errors[e.code]??e.message);status((window.GSAdminI18n?.translate(msg)??msg)+(e.reason?' ('+e.reason+')':''));}}
 function field(form,label,name,value='',type='text',choices=[]) {
  const wide=type==='textarea'||type==='url'||['title','slug','body','summary','description','releasePlatforms','releaseGame'].includes(name);
  const wrap=node('label',label,{class:'nr-field'+(wide?' nr-field--wide':'')+(type==='checkbox'?' nr-field--check':''),'data-field':name}),
   input=node(type==='textarea'?'textarea':type==='select'?'select':'input',null,{name});
  if(type==='select')for(const [v,t] of choices)input.append(node('option',t,{value:v}));
  else if(type!=='textarea')input.type=type;
  if(type==='select'&&(value==null||value==='')&&choices.length)input.selectedIndex=0;else input.value=value??'';
  wrap.append(input);
  const hint=name==='slug'?'Identificador usado nos links e vínculos. Use letras minúsculas, números e hífens.':
   name==='title'?'Nome ou título exibido no portal.':
   name==='description'?'Descrição pública do cadastro.':
   name==='summary'?'Resumo exibido nas listas e no início da matéria.':
   name==='body'?'Texto da matéria. Use o editor visual para formatar e inserir imagens.':
   name==='platforms'?'Separe os nomes das plataformas por vírgulas.':
   name==='profileLink'?'A redação usa a especialidade do personagem; se ficar sem escolha, a página tenta associá-lo ao gênero da matéria ou do jogo.':
   name==='state'?'Rascunho fica no CMS. Publicado disponibiliza o cadastro no portal. Arquivado retira a versão pública.':null;
  if(hint)wrap.append(node('small',hint,{class:'nr-field-hint'}));
  form.append(wrap);return input;
 }
 function formatCreated(value){
  if(!value)return 'data indisponível';
  const raw=String(value),d=new Date(/^\d{4}-\d\d-\d\d \d\d:/.test(raw)?raw.replace(' ','T')+'Z':raw);
  return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'}).format(d):'data indisponível';
 }
 const types=[['news','Notícia'],['review','Review'],['analysis','Análise'],['guide','Guia'],['release','Lançamento'],['hardware','Hardware'],['retro','Retro Lab']];
 const facts=[['rumor','Rumor'],['confirmed','Confirmado'],['official','Anúncio oficial'],['leak','Vazamento'],['denied','Desmentido'],['updated','Atualizado'],['investigating','Em apuração']];
 const modules=['Painel','Estatísticas','Comércio editorial','Operação','Política editorial do DOT','Matérias','Correções','Radar','Tarefas','Fontes','Mídia de jogos','Mídia de consoles','Outras mídias','Autorizações de mídia','Assessorias','Eventos','Lançamentos','Consoles','Tags','Jogos','Equipe','Empresas','Curadoria','Traduções','Aparência','Design system','Menus e Navegação','Configurações','Páginas institucionais','Usuários','Auditoria'];
 const kinds={'Fontes':'source','Mídia de jogos':'media','Mídia de consoles':'media','Outras mídias':'media','Eventos':'event','Lançamentos':'release','Consoles':'console','Jogos':'game','Equipe':'profile','Empresas':'source','Curadoria':'curation','Traduções':'translation','Configurações':'settings','Páginas institucionais':'institutional'};
 const examples={
  source:{name:'',url:'https://',kind:'primary',feedUrl:'',enabled:false},
  media:{assetPath:'',sourceUrl:'',policyId:'',credit:'',license:'',proof:'',alt:'',verified:false},
  event:{title:'',startsAt:'',url:'',description:'',announcements:[]},
  release:{title:'',date:'',platforms:[],gameSlug:'',imageMedia:'',event:'',url:''},
  console:{title:'',description:'',history:'',specifications:{},sales:[],games:[],sources:[]},
  game:{title:'',description:'',platforms:[],sources:[]},
  profile:{title:'',description:'',specialties:[]},
  curation:{slugs:[],sectionTitles:{news:'Últimas Notícias',launches:'Lançamentos',reviews:'Reviews em Destaque',analysis:'Análises',retro:'Retro',hardware:'Hardware',guides:'Guias',platforms:'Plataformas',events:'Próximos eventos'}},
  settings:{autoDraft:false,priorities:[],allowedSources:[],blockedSources:[],maxDailyTopics:10},
  institutional:{title:'',summary:'',sections:[],localizations:{}}
 };
 const guide=window.GSAdminGuide??{entries:{},states:{}};
 function guideBox(c,module){
  const lines=guide.entries[module];if(!lines)return;
  const box=node('section',null,{class:'nr-guide','aria-label':'Como usar esta área'});
  box.append(node('h2','Como usar esta área'));
  const dl=node('dl',null);
  for(const [i,label] of ['Para que serve','O que posso fazer','Efeito das ações'].entries())
   dl.append(node('dt',label),node('dd',lines[i][0]));
  box.append(dl);
  if(['Matérias','Fontes','Mídia','Eventos','Lançamentos','Consoles','Jogos','Equipe','Empresas','Curadoria','Traduções','Configurações','Páginas institucionais'].includes(module)){
   const d=node('details',null,{class:'nr-state-guide'});
   d.append(node('summary','Estados e versões'),node('p','Publicado aparece no portal. Rascunho fica no CMS. Arquivado deixa de aparecer no portal.'));
   if(module==='Matérias')d.append(node('p','Em revisão aguarda decisão editorial. Aprovado está pronto para publicação ou agendamento.'));
   d.append(node('p','Versão indica a revisão registrada. Ações editoriais também podem gerar uma nova versão.'));box.append(d);
  }
  c.append(box);
 }
 function stateText(state){return guide.states[state]??'Estado desconhecido';}
 function recordInfo(state,revision){
  const box=node('span',null,{class:'nr-record-info'});
  box.append(node('span',stateText(state),{class:'nr-badge','data-state':state}));
  if(revision!=null){const version=node('span',null,{class:'nr-version',title:'Versão indica a revisão registrada. Ações editoriais também podem gerar uma nova versão.'});
   version.append(node('span','Versão'),document.createTextNode(' '+revision));box.append(version);}
  return box;
 }
 function technical(parent,data){
  const details=node('details',null,{class:'nr-technical'});
  details.append(node('summary','Detalhes técnicos'),node('pre',JSON.stringify(data,null,2)));parent.append(details);
 }
 function empty(parent,message='Nenhum registro nesta área.'){parent.append(node('p',message,{class:'nr-empty'}));}
 function companyPermission(g){
  let evidence=false;
  try{const url=new URL(g?.evidenceUrl);evidence=url.protocol==='https:'&&!url.username&&!url.password;}catch{}
  const valid=g&&typeof g.scope==='string'&&g.scope.trim().length>0&&g.scope.length<=1000&&
   typeof g.instructions==='string'&&g.instructions.trim().length>0&&g.instructions.length<=5000&&
   ['press-material','own-gameplay','any-verified'].includes(g.origin)&&
   ['public','press','registered','invited','unknown'].includes(g.access)&&typeof g.accessConfirmed==='boolean';
  if(valid&&g.decision==='conditional'&&evidence&&Number.isFinite(Date.parse(g.checkedAt))&&
    g.access!=='unknown'&&(g.access==='public'||g.accessConfirmed))
   return {key:'yes',label:'Sim · com condições'};
  if(g?.decision==='restricted')return {key:'no',label:'Não · licença incompatível'};
  return {key:'unverified',label:'Não · sem permissão comprovada'};
 }
 function listTools(parent,list,companies=false,initialState=''){
  const bar=node('div',null,{class:'nr-toolbar'}),search=node('input',null,{type:'search',placeholder:'Buscar nesta lista','aria-label':'Buscar nesta lista'});
  const state=node('select',null,{'aria-label':'Todos os estados'});
  state.append(node('option','Todos os estados',{value:''}));
  for(const id of ['draft','review','approved','published','archived'])state.append(node('option',stateText(id),{value:id}));
  state.value=initialState;
  const sort=node('select',null,{'aria-label':'Ordenar lista'});
  const sorts=companies
   ?[['title','Empresa A–Z'],['title-desc','Empresa Z–A'],['permission-yes','Permissão · Sim primeiro'],['permission-no','Permissão · Não primeiro'],['new','Atualização mais recente'],['old','Atualização mais antiga']]
   :[['new','Atualização mais recente'],['old','Atualização mais antiga'],['week','Agrupar por semana'],['title','Título A–Z']];
  for(const [id,label] of sorts)sort.append(node('option',label,{value:id}));
  if(companies)sort.value='title';
  const permission=companies?node('select',null,{'aria-label':'Filtrar por permissão'}):null;
  if(permission)for(const [value,label] of [['','Todas as permissões'],['yes','Sim · com condições'],['no','Não · licença incompatível'],['unverified','Não · sem permissão comprovada']])
   permission.append(node('option',label,{value}));
  const none=node('p','Nenhum resultado para os filtros.',{class:'nr-empty',hidden:''});
  const totals=companies?node('p','',{class:'nr-company-totals','aria-live':'polite'}):null;
  function filter(){
   const q=search.value.trim().toLocaleLowerCase(),rows=[...list.querySelectorAll('.nr-item')];let shown=0;
   list.querySelectorAll('.nr-week-heading').forEach(n=>n.remove());
   const alphabetical=(a,b)=>(a.dataset.name||a.textContent).localeCompare(b.dataset.name||b.textContent,'pt-BR',{sensitivity:'base',numeric:true});
   const rank={yes:0,no:1,unverified:2};
   rows.sort((a,b)=>{
    if(sort.value==='title'||sort.value==='title-desc')return alphabetical(a,b)*(sort.value==='title-desc'?-1:1);
    if(sort.value.startsWith('permission-')){
     const difference=rank[a.dataset.permission]-rank[b.dataset.permission];
     if(difference)return sort.value==='permission-no'?-difference:difference;
     return alphabetical(a,b);
    }
    return (b.dataset.date||'').localeCompare(a.dataset.date||'')*(sort.value==='old'?-1:1);
   });
   let last='';
   for(const row of rows){
    const match=(!q||row.textContent.toLocaleLowerCase().includes(q))&&(!state.value||(row.dataset.state||row.querySelector('[data-state]')?.dataset.state)===state.value)&&(!permission?.value||row.dataset.permission===permission.value);
    row.hidden=!match;list.append(row);if(!match)continue;shown++;
    if(sort.value==='week'){
     const raw=row.dataset.date,day=raw?new Date(raw.replace(' ','T')+(raw.includes('T')?'':'Z')):null;
     let label='Sem data registrada';
     if(day&&Number.isFinite(day.getTime())){
      const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(day);
      const get=k=>parts.find(p=>p.type===k).value,d=new Date(get('year')+'-'+get('month')+'-'+get('day')+'T12:00:00Z');
      d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);label='Semana de '+d.toLocaleDateString('pt-BR',{timeZone:'UTC'});
     }
     if(label!==last){list.insertBefore(node('h3',label,{class:'nr-week-heading'}),row);last=label;}
    }
   }
   none.hidden=shown>0||!rows.length;
   if(totals){
    const count=key=>rows.filter(r=>r.dataset.permission===key).length;
    totals.textContent=rows.length+' empresas · '+count('yes')+' com permissão condicionada · '+count('no')+' incompatíveis · '+count('unverified')+' sem permissão comprovada'+(shown!==rows.length?' · '+shown+' exibidas':'');
   }
  }
  search.oninput=filter;state.onchange=filter;sort.onchange=filter;if(permission)permission.onchange=filter;
  bar.append(search,state,sort);if(permission)bar.append(permission);if(totals)parent.append(totals);parent.append(bar,none,list);
  return filter;
 }
 function thumb(parent,path,alt='Prévia da imagem'){
  if(/^\/assets\/next-level\/media\/marks\/(nintendo-64\.svg|playstation\.svg|sega-saturn\.png)$/.test(path??'')){parent.append(node('img',null,{src:path,alt,class:'nr-thumb',loading:'lazy'}));return;}
  if(!/^\/(cms-media\/[a-f0-9]{64}\.(png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(path??''))return;
  parent.append(node('img',null,{src:path,alt,class:'nr-thumb',loading:'lazy'}));
 }
 function picker(parent,records,initial=''){
  const wrap=node('div',null),gallery=node('div',null,{class:'nr-gallery'}),search=node('input',null,{type:'search',placeholder:'Buscar imagem por nome ou crédito','aria-label':'Buscar imagens'});
  const input=node('input',null,{type:'hidden'});input.value=initial;
  if(globalThis.GSMediaBrowser){
   let game='',platformFilter=()=>[],enforcePlatform=false;
   const selected=node('div',null,{class:'gs-media-selected'}),input=node('input',null,{type:'hidden'});
   input.value=initial;
   function drawSelected(){
    selected.replaceChildren();
    const r=records.find(r=>r.slug===input.value);
    if(r){thumb(selected,r.payload.assetPath,r.payload.alt);selected.append(node('strong',imageName(r)),node('small',r.payload.credit||''));
     const allowed=platformFilter();if(enforcePlatform&&r.payload.platformSlug&&!allowed.includes(r.payload.platformSlug))selected.append(node('small','Imagem vinculada a '+(platformNames.get(r.payload.platformSlug)||r.payload.platformSlug)+'; incompatível com as plataformas desta matéria.',{class:'nr-media-compatibility-error'}));}
    else selected.append(node('p',input.value?'Imagem indisponível · '+input.value:'Nenhuma imagem selecionada'));
    selected.append(button(input.value?'Alterar imagem':'Escolher imagem',async()=>{
     globalThis.GSMediaBrowser.open({records,game,selected:input.value,gameNames,platformNames,allowedPlatforms:platformFilter(),enforcePlatform,onSelect:id=>{
      input.value=id;drawSelected();input.dispatchEvent(new Event('change',{bubbles:true}));
     }});
    }));
    if(input.value)selected.append(button('Remover vínculo',async()=>{input.value='';drawSelected();input.dispatchEvent(new Event('change',{bubbles:true}));}));
   }
   const scope=node('p','');wrap.replaceChildren(scope,selected,input);parent.append(wrap);
   input.setGame=value=>{game=value||'';scope.textContent=game?'Jogo · '+gameName(game):'Sem jogo selecionado';};
   input.setPlatformFilter=read=>{platformFilter=typeof read==='function'?read:()=>Array.isArray(read)?read:[];};
   input.enforcePlatformFilter=value=>{enforcePlatform=Boolean(value);drawSelected();};
   input.refreshPlatform=drawSelected;
   input.setGame('');drawSelected();return input;
  }
  let game='';
  const scope=node('p','');
  const chosen=node('p','');wrap.append(scope,search,chosen,gallery,input);parent.append(wrap);
  const usable=records.filter(r=>r.state==='published'&&r.payload?.verified&&r.payload.proof&&r.payload.license);
  function draw(){
   gallery.replaceChildren();
   scope.textContent=game?'Imagens vinculadas ao jogo · '+gameName(game):'Biblioteca de imagens autorizadas · sem filtro de jogo.';
   const scoped=game?usable.filter(r=>imageGames(r).includes(game)):usable;
   if(game&&!scoped.length)gallery.append(node('p','Nenhuma imagem autorizada vinculada a este jogo. Cadastre ou vincule uma imagem na seção Mídia.'));
   const selected=usable.find(r=>r.slug===input.value);
   chosen.textContent=input.value?'Selecionada · '+(selected?imageName(selected):input.value):'Nenhuma imagem selecionada';
   const none=button('Sem imagem',async()=>{input.value='';draw();input.dispatchEvent(new Event('change',{bubbles:true}));});none.setAttribute('aria-pressed',String(!input.value));gallery.append(none);
   const matching=scoped.filter(r=>[r.slug,r.payload.title,r.payload.credit,r.payload.alt].join(' ').toLowerCase().includes(search.value.toLowerCase()));
   for(const platform of [...new Set(matching.map(r=>r.payload.platformSlug||''))].sort()){
    const group=node('details',null,{class:'nr-media-group'}),tiles=node('div',null,{class:'nr-gallery'});
    group.open=true;group.append(node('summary',platformNames.get(platform)||(platform?readable(platform):'Plataforma não informada')),tiles);
    for(const r of matching.filter(r=>(r.payload.platformSlug||'')===platform)){
     const b=button('',async()=>{input.value=r.slug;draw();input.dispatchEvent(new Event('change',{bubbles:true}));});b.setAttribute('aria-pressed',String(input.value===r.slug));
     thumb(b,r.payload.assetPath,r.payload.alt??r.slug);b.append(node('span',imageName(r)));tiles.append(b);
    }
    gallery.append(group);
   }
  }
  search.oninput=draw;input.setGame=value=>{game=value||'';draw();};draw();return input;
 }
 function recordTranslations(parent,initial={},keys=['title','description']){
  const box=node('fieldset',null),groups={};box.append(node('legend','Versões em inglês e espanhol'),
    node('p','Preencha manualmente os campos traduzidos. As versões acompanham o estado do cadastro.'));
  parent.append(box);
  const labels={title:'Título traduzido',description:'Descrição traduzida',specialty:'Especialidade traduzida',genre:'Gênero traduzido'};
  for(const [lang,label] of [['en','English'],['es','Español']]){
   const group=node('details',null);group.append(node('summary',label));box.append(group);
   const fields={};for(const k of keys)fields[k]=field(group,labels[k]??k,k,initial[lang]?.[k]??'',k==='description'?'textarea':'text');
   groups[lang]=fields;
  }
  return ()=>{
   const result={};
   for(const [lang,fields] of Object.entries(groups)){
    const values=Object.fromEntries(Object.entries(fields).filter(([,v])=>v.value.trim()).map(([k,v])=>[k,v.value.trim()]));
    if(Object.keys(values).length)result[lang]=values;
   }
   return result;
  };
 }
 function repeatFields(parent,label,initial,schema){
  const group=node('fieldset',null),list=node('div',null),rows=[];
  group.append(node('legend',label),list);parent.append(group);
  function add(value){
   const box=node('div',null,{class:'nr-item'}),fields={};
   for(const [key,title,type,options] of schema)fields[key]=field(box,title,key,value?.[key]??'',type??'text',options??[]);
   const row={box,fields};rows.push(row);list.append(box);
   box.append(button('Remover',async()=>{rows.splice(rows.indexOf(row),1);box.remove();}));
  }
  for(const value of initial??[])add(value);
  group.append(button('Adicionar item',async()=>add({})));
  const read=()=>rows.map(r=>Object.fromEntries(Object.entries(r.fields).map(([k,v])=>[k,v.value.trim()])));read.add=add;return read;
 }
 const themes=[
  ['aaa','FRAME','Capa cinematográfica em tela cheia, narrativa visual e sequência de destaques.'],
  ['network','THE BRIEF','Jornal digital em duas colunas, manchetes tipográficas e radar editorial compacto.'],
  ['interactive','SIDEQUEST','Central de exploração com trilhos horizontais, atalhos e navegação lateral.'],
  ['arena','OVERTIME','Transmissão editorial de alto impacto com placares, chamadas e módulos de cobertura.'],
  ['universe','ATLAS','Mapa de leitura com editorias orbitais, rotas claras e uma história em destaque.'],
  ['mosaic','PATCHWORK','Mosaico assimétrico de capas, proporções variadas e ritmo de revista independente.'],
  ['chronicle','REPLAY','Fluxo cronológico com linha do tempo, datas visíveis e contexto ao lado da notícia.'],
  ['studio','PLAYBOOK','Capa de revista com tipografia expressiva, matéria principal e prateleiras editoriais.'],
  ['command','LOADOUT','Painel modular de cobertura com radar, calendário e atalhos organizados por tarefa.'],
  ['versus','SPLIT SCREEN','Duas histórias em paralelo, composição editorial dividida e capítulos de leitura.']
 ];
 async function consoleNavigation(){
  const record=(await request('records?kind=settings')).find(r=>r.slug==='console-navigation');
  const defaults={families:{mesa:'Mesa',portatil:'Portáteis'},kindFamilies:{home:'mesa',handheld:'portatil',hybrid:'mesa',microconsole:'mesa',special:'mesa'},defaultView:'generation',generationOrder:'descending'};
  const p=record?.payload??defaults,c=content('Navegação dos consoles'),form=node('form',null);
  c.append(form);
  const labels={home:'Doméstico',handheld:'Portátil',hybrid:'Híbrido',microconsole:'Microconsole',special:'Especial'};
  const families={},kinds={};
  for(const id of ['mesa','portatil'])families[id]=field(form,'Nome do grupo '+id,id,p.families[id]);
  for(const [id,label] of Object.entries(labels))kinds[id]=field(form,label,'kind-'+id,p.kindFamilies[id],'select',['mesa','portatil'].map(v=>[v,p.families[v]]));
  const view=field(form,'Navegação inicial','defaultView',p.defaultView,'select',[['generation','Geração'],['brand','Fabricante']]);
  const order=field(form,'Ordem das gerações','order',p.generationOrder,'select',[['descending','Mais recentes primeiro'],['ascending','Mais antigas primeiro']]);
  form.append(node('button','Salvar regras',{type:'submit'}));
  form.onsubmit=async e=>{e.preventDefault();try{
   const payload={families:Object.fromEntries(Object.entries(families).map(([k,v])=>[k,v.value])),kindFamilies:Object.fromEntries(Object.entries(kinds).map(([k,v])=>[k,v.value])),defaultView:view.value,generationOrder:order.value};
   await request('record',{kind:'settings',slug:'console-navigation',payload,revision:record?.revision??0,state:'published'});
   await show('Consoles');status('Regras de navegação salvas.');
  }catch(err){status(err.message);}};
  c.append(button('Voltar',()=>show('Consoles')));
 }
 async function analyticsPage(c){
  const form=node('form',null),period=field(form,'Período','days','30','select',[['7','7 dias'],['30','30 dias'],['90','90 dias']]);
  c.append(form);const output=node('div',null);c.append(output);
  async function draw(){
   const r=await request('analytics?days='+period.value);output.replaceChildren();
   if(!r.enabled){output.append(node('p','Métricas indisponíveis. Verifique a migração e a configuração do CMS.'));return;}
   const n=v=>Number(v)||0,t=r.totals??{},grid=node('div',null,{class:'nr-grid'});
   for(const [label,value] of [['Visualizações',n(t.views)],['Sessões estimadas',n(t.sessions)],['Compartilhamentos iniciados',n(t.shares)],
      ['Tempo ativo médio por visualização',n(t.views)?Math.round(n(t.seconds)/n(t.views))+' s':'0 s']]){
    const card=node('article',null,{class:'nr-stat'});card.append(node('strong',String(value)),node('p',label));grid.append(card);
   }output.append(grid);
   const stamp=t.last_view_utc&&new Date(String(t.last_view_utc).replace(' ','T')+'Z');
   output.append(node('p',stamp&&!Number.isNaN(stamp.getTime())
    ?'Última visualização gravada no banco: '+stamp.toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})+' (Brasília).'
    :'Nenhuma visualização gravada neste período. Abra uma página pública e atualize o relatório.'));
   function table(title,rows,labelKey='label',valueKey='total'){
    output.append(node('h2',title));const list=node('div',null,{class:'nr-list'});output.append(list);
    if(!rows?.length){list.append(node('p','Sem dados no período.'));return;}
    const max=Math.max(1,...rows.map(x=>n(x[valueKey])));
    for(const row of rows){const line=node('div',null,{class:'nr-item'}),bar=node('progress',null,{max:String(max),value:String(n(row[valueKey])),'aria-label':String(row[labelKey])});
     line.append(node('span',String(row[labelKey])+' · '+n(row[valueKey])),bar);list.append(line);}
   }
   table('Visualizações por dia',r.daily,'day','views');table('Páginas mais acessadas',r.pages);
   table('Origens externas',r.referrers);table('Dispositivos',r.devices);table('Navegadores',r.browsers);
   table('Idiomas',r.locales);table('Compartilhamentos por canal',r.shares);
   output.append(node('p','Contagens estimadas por sessão, sem cookies de rastreamento. O tempo depende do envio do navegador ao sair da página.'));
  }
  period.onchange=()=>run(draw);form.onsubmit=e=>e.preventDefault();await draw();
 }
 async function menusPage(c){
  const api=window.GSSiteMenu,record=(await request('records?kind=settings')).find(r=>r.slug==='site-menu');
  let data=api.valid(record?.payload)?structuredClone(record.payload):api.defaults(),section='header',locale='pt-BR';
  const editable=['admin','publisher'].includes(role);
  c.append(node('p','Edite o cabeçalho e o rodapé separadamente. Ocultar um link não exclui a página.'));
  const top=node('div',null,{class:'nr-actions nr-menu-tabs'}),list=node('div',null,{class:'nr-menu-list'}),preview=node('section',null,{class:'nr-menu-preview'});
  const header=button('Cabeçalho',()=>{section='header';draw();}),footer=button('Rodapé',()=>{section='footer';draw();});
  const add=button('Adicionar item',()=>{
   if(data[section].length>=24)throw Error('Limite de 24 opções por menu.');
   const id='item-'+crypto.randomUUID().slice(0,8);
   data[section].push({id,href:'/',labels:{'pt-BR':'',en:'',es:''},enabled:true,parent:'',...(section==='footer'?{group:'explore'}:{})});opened.add(id);draw();
  });
  const opened=new Set(),previewBar=node('div',null,{class:'nr-repeat-heading'}),previewContent=node('div',null,{'data-menu-copy':'',class:'nr-menu-preview-content'});
  const lang=field(previewBar,'Idioma da prévia','menuPreviewLocale',locale,'select',[['pt-BR','Português'],['en','English'],['es','Español']]);
  lang.onchange=()=>{locale=lang.value;drawPreview();};
  previewBar.prepend(node('h2','Prévia das alterações'));preview.append(previewBar,previewContent);
  const actions=node('div',null,{class:'nr-actions'});
  const save=button('Publicar menus',async()=>{
   if(!editable)return;
   for(const items of [data.header,data.footer])for(const item of items){item.href=item.href.trim();for(const l of api.locales)item.labels[l]=item.labels[l].trim();}
   if(!api.valid(data))throw Error('Confira os nomes nos três idiomas, os links e os submenus.');
   if(!await GSDialog.confirm('Publicar os menus no portal para todos os visitantes?'))return;
   save.disabled=true;
   try{await request('record',{kind:'settings',slug:'site-menu',state:'published',revision:record?.revision??0,payload:data});await show('Menus e Navegação');status('Menus publicados.');}
   finally{save.disabled=false;}
  });save.dataset.variant='primary';
  const reset=button('Restaurar padrão',async()=>{if(await GSDialog.confirm('Restaurar a configuração padrão na prévia? Nada será publicado até confirmar.')){data=api.defaults();opened.clear();draw();}});
  top.append(header,footer);if(editable)top.append(add);
  if(editable)actions.append(save,reset);c.append(top,preview,list,actions);
  function copy(tag,text,attrs={}){const n=node(tag,null,attrs);n.textContent=text;return n;}
  function drawPreview(){
   previewContent.replaceChildren();
   const makeItem=item=>{
    const part=node('div',null,{class:'nr-menu-preview-item'});part.append(copy('span',item.labels[locale]||'…'));
    if(item.children?.length){const nested=node('div',null,{class:'nr-menu-preview-children'});for(const child of item.children)nested.append(copy('span',child.labels[locale]||'…'));part.append(nested);}
    return part;
   };
   const visible=api.visible(data[section]);
   if(section==='header')for(const item of visible)previewContent.append(makeItem(item));
   else for(const group of api.groups){if(!visible.some(i=>i.group===group))continue;const col=node('div',null,{class:'nr-menu-preview-group'});col.append(copy('strong',api.groupLabels[group][locale]));for(const item of visible.filter(i=>i.group===group))col.append(makeItem(item));previewContent.append(col);}
   if(!visible.length)previewContent.append(node('p','Nenhuma opção visível.'));
  }
  function move(from,to){const items=data[section];if(to<0||to>=items.length||from===to)return;const [item]=items.splice(from,1);items.splice(to,0,item);draw();}
  function draw(){
   header.setAttribute('aria-pressed',String(section==='header'));footer.setAttribute('aria-pressed',String(section==='footer'));
   header.dataset.variant=section==='header'?'primary':'outline';footer.dataset.variant=section==='footer'?'primary':'outline';
   list.replaceChildren();const items=data[section];
   if(!items.length)list.append(node('p','Nenhuma opção cadastrada.'));
   items.forEach((item,index)=>{
    const row=node('article',null,{class:'nr-menu-row','data-menu-id':item.id}),bar=node('div',null,{class:'nr-menu-row-bar'});
    const grip=node('span','⋮⋮',{class:'nr-menu-grip','aria-hidden':'true',draggable:String(editable)});
    if(editable){
     grip.ondragstart=e=>{e.dataTransfer.setData('text/plain',item.id);e.dataTransfer.effectAllowed='move';};
     row.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move';};
     row.ondrop=e=>{e.preventDefault();const from=items.findIndex(x=>x.id===e.dataTransfer.getData('text/plain'));if(from>=0)move(from,index);};
    }
    const title=copy('strong',item.labels['pt-BR']||'…',{'data-menu-copy':''});
    const visible=field(bar,'Visível','menu-visible',item.enabled,'checkbox');visible.checked=item.enabled;visible.disabled=!editable;
    const parentName=()=>items.find(i=>i.id===item.parent)?.labels['pt-BR'];
    const context=copy('small',section==='footer'?api.groupLabels[item.group]['pt-BR']:parentName()?'↳ '+parentName():'');
    visible.onchange=()=>{item.enabled=visible.checked;row.dataset.enabled=String(item.enabled);drawPreview();};
    const labels=node('div',null,{class:'nr-menu-row-label'});labels.append(title,context);
    bar.prepend(grip,labels);
    if(editable){
     const up=button('↑',()=>move(index,index-1)),down=button('↓',()=>move(index,index+1));
     up.setAttribute('aria-label','Mover para cima');down.setAttribute('aria-label','Mover para baixo');
     up.disabled=index===0;down.disabled=index===items.length-1;
     bar.append(up,down,button('Remover',async()=>{if(await GSDialog.confirm('Remover esta opção do menu?')){data[section]=items.filter(i=>i.id!==item.id);for(const child of data[section])if(child.parent===item.id)child.parent='';opened.delete(item.id);draw();}}));
    }
    const details=node('details',null,{class:'nr-menu-editor'});details.open=opened.has(item.id);details.ontoggle=()=>{if(details.open)opened.add(item.id);else opened.delete(item.id);};
    const grid=node('div',null,{class:'nr-field-grid'});details.append(node('summary','Editar opção'),grid);
    for(const [l,label] of [['pt-BR','Nome em português'],['en','Nome em inglês'],['es','Nome em espanhol']]){
     const input=field(grid,label,'menu-label-'+l,item.labels[l]);input.maxLength=48;input.disabled=!editable;
     input.oninput=()=>{item.labels[l]=input.value;if(l==='pt-BR')title.textContent=input.value||'…';drawPreview();};
    }
    const url=field(grid,'Destino (URL HTTPS ou caminho /...)','menu-href',item.href);url.maxLength=250;url.disabled=!editable;
    url.oninput=()=>{item.href=url.value;};
    if(section==='header'){
     const parents=[['','Menu principal'],...items.filter(i=>i.id!==item.id&&!i.parent&&!items.some(c=>c.parent===item.id)).map(i=>[i.id,i.labels['pt-BR']||i.id])];
     const parent=field(grid,'Submenu de','menu-parent',item.parent,'select',parents);parent.disabled=!editable;
     parent.onchange=()=>{item.parent=parent.value;draw();};
    }else{
     const group=field(grid,'Grupo do rodapé','menu-group',item.group,'select',api.groups.map(g=>[g,api.groupLabels[g]['pt-BR']]));group.disabled=!editable;
     group.onchange=()=>{item.group=group.value;context.textContent=api.groupLabels[item.group]['pt-BR'];drawPreview();};
    }
    row.dataset.enabled=String(item.enabled);row.append(bar,details);list.append(row);
   });
   drawPreview();
  }
  draw();
 }
 async function componentEditor(c){
  const api=window.GSComponents,record=(await request('records?kind=settings')).find(r=>r.slug==='site-components');
  let values=api.valid(record?.payload)?{...record.payload}:api.defaults();
  const panel=node('section',null,{class:'nr-item'}),form=node('form',null),sample=node('iframe',null,{class:'nr-ds-global-preview',title:'Prévia dos ajustes globais'});
  panel.append(node('h2','Design system · Componentes'),node('p','Ajustes do Next Level para cards, tipografia e modo claro.'),form,sample);c.append(panel);
  const labels={radius:'Raio da borda (px)',border:'Espessura da borda (px)',shadow:'Suavidade da sombra (px)',padding:'Espaçamento interno (px)',titleSize:'Tamanho do título (px)',metaSize:'Tamanho dos metadados (px)',lightHeader:'Cabeçalho claro',lightInk:'Texto claro',lightSurface:'Superfície clara',lightBorder:'Borda clara'};
  function preview(){
   try{const style=sample.contentDocument?.getElementById('draft-style');if(style)style.textContent=api.css(values);}catch{}
  }
  sample.onload=preview;sample.src='/assets/ds-catalog-preview?component=consoleCard&mode=light';
  for(const [key,label] of Object.entries(labels)){
   const input=field(form,label,key,values[key],api.colors.includes(key)?'color':'number');
   if(api.ranges[key]){input.min=api.ranges[key][0];input.max=api.ranges[key][1];input.step=1;}
   input.oninput=()=>{values[key]=api.colors.includes(key)?input.value:Number(input.value);if(api.valid(values))preview();};
  }
  form.append(node('button','Publicar ajustes',{type:'submit'}),button('Restaurar valores padrão',()=>{values=api.defaults();preview();for(const input of form.querySelectorAll('input'))if(input.name in values)input.value=values[input.name];}));
  form.onsubmit=e=>{e.preventDefault();run(async()=>{if(!api.valid(values))throw Error('Confira os valores.');if(!await GSDialog.confirm('Publicar os ajustes visuais do Next Level?'))return;
   await request('record',{kind:'settings',slug:'site-components',state:'published',revision:record?.revision??0,payload:values});await show('Design system');status('Ajustes publicados.');});};
  preview();
 }
 async function catalogEditor(c){
  const api=window.GSComponentCatalog,record=(await request('records?kind=settings')).find(r=>r.slug==='site-component-catalog');
  let values=api.valid(record?.payload)?structuredClone(record.payload):{},selected='consoleCard',mode='light';
  const panel=node('section',null,{class:'nr-item nr-ds-catalog'}),form=node('form',null),fields=node('div',null);
  const gallery=node('iframe',null,{class:'nr-ds-gallery',title:'Galeria visual de componentes do design system'});
  const sample=node('iframe',null,{class:'nr-ds-preview',title:'Prévia do componente selecionado'});
  panel.append(node('h2','Catálogo visual do design system'),
   node('p','Selecione um componente na galeria para editar seus parâmetros. As prévias usam os estilos do portal Next Level.'),
   gallery,sample,form);c.append(panel);
  const choice=field(form,'Componente','component',selected,'select',Object.entries(api.components).map(([id,[name]])=>[id,name]));
  const modeChoice=field(form,'Modo da prévia','preview-mode','light','select',[['light','Claro'],['dark','Escuro']]);
  form.append(fields);
  const names={radius:'Raio (px)',border:'Borda (px)',shadow:'Sombra (px)',padding:'Espaçamento (px)',fontSize:'Fonte (px)',background:'Fundo',foreground:'Texto',borderColor:'Cor da borda'};
  const previewUrl=(id,g=false)=>'/assets/ds-catalog-preview?'+new URLSearchParams(g?{gallery:'1',mode}:{component:id,mode});
  function updateDraft(){
   try{
    const doc=sample.contentDocument;if(!doc?.getElementById('draft-style'))return;
    doc.getElementById('draft-style').textContent=api.css({[selected]:values[selected]??{}});
   }catch{}
  }
  function preview(){
   if(sample.dataset.component!==selected||sample.dataset.mode!==mode){
    sample.dataset.component=selected;sample.dataset.mode=mode;sample.src=previewUrl(selected);
   }else updateDraft();
  }
  sample.onload=updateDraft;
  gallery.onload=()=>{
   const doc=gallery.contentDocument;if(!doc)return;
   doc.addEventListener('click',e=>{
    const target=e.target.closest('[data-component]');
    e.preventDefault();
    if(!target||!Object.hasOwn(api.components,target.dataset.component))return;
    selected=target.dataset.component;choice.value=selected;choice.dispatchEvent(new Event('change',{bubbles:true}));
    sample.scrollIntoView({block:'center',behavior:'smooth'});
   });
  };
  gallery.src=previewUrl('',true);
  modeChoice.onchange=()=>{mode=modeChoice.value;gallery.src=previewUrl('',true);preview();};
  function draw(){
   fields.replaceChildren();
   const v=values[selected]??{},defaults=api.sample(selected);
   for(const [key,range] of Object.entries(api.ranges)){
    const line=node('div',null),on=field(line,'Personalizar '+names[key],'use-'+key,Object.hasOwn(v,key),'checkbox');
    const input=field(line,names[key],key,v[key]??defaults[key],'number');on.checked=Object.hasOwn(v,key);
    input.min=range[0];input.max=range[1];input.step=1;input.disabled=!on.checked;
    const update=()=>{input.disabled=!on.checked;values[selected]??={};if(on.checked)values[selected][key]=Number(input.value);else delete values[selected][key];preview();};
    on.onchange=update;input.oninput=update;fields.append(line);
   }
   for(const mode of ['light','dark'])for(const key of api.colors){
    const k=mode+'_'+key,line=node('div',null),label=names[key]+(mode==='light'?' · claro':' · escuro');
    const on=field(line,'Personalizar '+label,'use-'+k,false,'checkbox'),input=field(line,label,k,v[k]??(key==='foreground'?'#17213d':key==='borderColor'?'#cfcaef':'#ffffff'),'color');
    on.checked=Object.hasOwn(v,k);input.disabled=!on.checked;
    const update=()=>{input.disabled=!on.checked;values[selected]??={};if(on.checked)values[selected][k]=input.value;else delete values[selected][k];preview();};
    on.onchange=update;input.oninput=update;fields.append(line);
   }
   preview();
  }
  choice.onchange=()=>{selected=choice.value;draw();};
  form.append(button('Restaurar componente',()=>{delete values[selected];draw();}),node('button','Publicar catálogo',{type:'submit'}));
  form.onsubmit=e=>{e.preventDefault();run(async()=>{
   if(!api.valid(values))throw Error('Confira os valores do catálogo.');
   if(!await GSDialog.confirm('Publicar as personalizações do catálogo?'))return;
   await request('record',{kind:'settings',slug:'site-component-catalog',state:'published',revision:record?.revision??0,payload:values});
   await show('Design system');status('Catálogo publicado.');
  });};
  draw();
 }
 async function appearance(c){
  const rows=await request('records?kind=settings'),record=rows.find(r=>r.slug==='site-design');
  const active=record?.state==='published'?record.payload.theme:'next-level';
  if(['admin','publisher'].includes(role))c.append(button('Editar componentes do design system',()=>show('Design system')));
  c.append(node('a','Comparar as dez propostas',{href:'/homologacao/?comparar-layouts=1',target:'_blank',rel:'noopener'}));
  const grid=node('div',null,{class:'nr-grid'});c.append(grid);
  for(const [id,name,desc] of [['next-level','Next Level','Visual atual do portal.'],...themes]){
   const card=node('article',null,{class:'nr-theme'}),sample=node('div',null,{class:'nr-theme-sample'});
   sample.dataset.theme=id;sample.setAttribute('aria-hidden','true');
   const miniature=node('div',null,{class:'nr-theme-mini'});
   for(let i=0;i<6;i++)miniature.append(node('i',null));
   sample.append(miniature);
   card.append(sample,node('h2',name),node('p',desc));
   const preview=node('a','Abrir prévia',{href:'/homologacao/?tema-preview='+id,target:'_blank',rel:'noopener'});card.append(preview);
   if(active===id)card.append(node('p','Tema ativo'));
   else if(['admin','publisher'].includes(role))card.append(button('Ativar tema',async()=>{
    if(!await GSDialog.confirm('Ativar '+name+' no portal público?'))return;
    await request('record',{kind:'settings',slug:'site-design',payload:{theme:id},revision:record?.revision??0,state:'published'});
    await show('Aparência');status('Tema ativado.');
   }));
   grid.append(card);
  }
 }
 function content(title){
  const c=node('div',null,{class:'nr-view'});el('nr-content').replaceChildren(c);c.append(node('h1',title));
  const contexts={'Nova matéria':'Matérias','Editar matéria':'Matérias','Novo console':'Consoles','Editar console':'Consoles',
   'Navegação dos consoles':'Consoles','Cadastrar assessoria':'Assessorias','Preparar solicitação':'Assessorias',
   'Alterar senha':'Conta','Autorização de mídia':'Autorizações de mídia','Editar fonte':'Fontes','Nova fonte':'Fontes',
   'Editar tradução':'Traduções','Nova tradução':'Traduções','Imagem editorial':current.startsWith('Mídia')||current==='Outras mídias'?current:'Mídia de jogos',
   'Editar integrante':'Equipe','Novo integrante':'Equipe','Alterar acesso':'Usuários','Criar usuário':'Usuários'};
  guideBox(c,contexts[title]??current);return c;
 }
 function nav(){const n=el('nr-nav');n.replaceChildren();
  const groups=[
   ['Visão geral',['Painel','Estatísticas','Comércio editorial','Operação','Política editorial do DOT']],
   ['Redação',['Matérias','Correções','Radar','Tarefas','Traduções']],
   ['Biblioteca',['Mídia de jogos','Mídia de consoles','Outras mídias','Autorizações de mídia','Consoles','Tags','Jogos','Equipe','Empresas']],
   ['Programação',['Fontes','Assessorias','Eventos','Lançamentos','Curadoria']],
   ['Administração',['Aparência','Design system','Menus e Navegação','Configurações','Páginas institucionais','Usuários','Auditoria']]
  ];
  const toggle=button('Navegação · '+current,()=>{n.dataset.open=n.dataset.open==='true'?'false':'true';toggle.setAttribute('aria-expanded',n.dataset.open);});
  toggle.className='nr-nav-toggle';toggle.setAttribute('aria-expanded','false');
  const body=node('div',null,{class:'nr-nav-body'});
  const search=node('input',null,{type:'search',placeholder:'Buscar área','aria-label':'Buscar área do CMS'});
  body.append(node('p','Áreas do CMS',{class:'nr-nav-title'}),search);
  for(const [label,items] of groups){
   const group=node('section',null,{class:'nr-nav-group'});group.append(node('h2',label));
   for(const m of items){if(!modules.includes(m)||m==='Comércio editorial'&&!['admin','publisher','editor'].includes(role)||m==='Usuários'&&role!=='admin'||['Política editorial do DOT','Menus e Navegação','Design system','Operação','Tarefas','Auditoria','Assessorias'].includes(m)&&!['admin','publisher'].includes(role)||['Correções','Radar'].includes(m)&&role==='contributor')continue;
    const b=button(m,()=>show(m));if(m===current)b.setAttribute('aria-current','true');group.append(b);}
   body.append(group);
  }
  const account=node('section',null,{class:'nr-nav-group nr-nav-account'});account.append(node('h2','Conta'),button('Alterar senha',()=>passwordForm()));
  account.append(button('Sair',async()=>{const r=await fetch('/api/cms/auth/logout',{method:'POST',headers:{'X-CSRF-Token':csrf}});if(!r.ok)throw Error('Logout falhou');location.reload();}));
  const noResults=node('p','Nenhuma área encontrada.',{class:'nr-empty',hidden:'',role:'status'});
  body.append(account,noResults);
  const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
  search.oninput=()=>{const q=normalize(search.value.trim());let matches=0;for(const g of body.querySelectorAll('.nr-nav-group')){
   for(const b of g.querySelectorAll('button')){b.hidden=!normalize(b.textContent).includes(q);if(!b.hidden)matches++;}
   g.hidden=![...g.querySelectorAll('button')].some(b=>!b.hidden);
  }noResults.hidden=matches>0;};
  n.dataset.open='false';n.append(toggle,body);
 }
 function passwordForm() {
  const c=content('Alterar senha'),f=node('form',null);
  const old=field(f,'Senha atual','currentPassword','','password');
  const next=field(f,'Nova senha (mínimo 12 caracteres)','newPassword','','password');
  const repeat=field(f,'Repita a nova senha','repeat','','password');
  f.append(node('button','Salvar senha',{type:'submit'}));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   if(next.value!==repeat.value||next.value.length<12)throw Error('Confira a nova senha.');
   const r=await fetch('/api/cms/auth/password',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},
    body:JSON.stringify({currentPassword:old.value,newPassword:next.value})});
   if(!r.ok)throw Error('Não foi possível alterar. Confira a senha atual e a nova senha.');
   location.reload();
  });};
  c.append(f,button('Voltar',()=>show('Matérias')));
 }
 function showGrokTokenOnce(token){
  const d=document.createElement('dialog'),f=document.createElement('form'),heading=node('h2','Token do MCP do Grok'),description=node('p','Copie e guarde este token agora. Ele não poderá ser consultado novamente; uma nova rotação invalida o anterior.'),input=document.createElement('input'),actions=document.createElement('div');
  d.className='gs-ui-dialog';d.setAttribute('aria-label','Token do MCP do Grok');input.type='password';input.readOnly=true;input.value=token;input.autocomplete='off';input.setAttribute('aria-label','Token de acesso');input.onfocus=()=>input.select();
  actions.className='nr-actions';const copy=node('button','Copiar token',{type:'button'}),close=node('button','Fechar',{type:'submit'});copy.onclick=async()=>{try{await navigator.clipboard.writeText(token);status('Token copiado. Guarde-o em local seguro.');}catch{input.type='text';input.select();status('Selecione e copie o token exibido.');}};
  f.append(heading,description,input);actions.append(copy,close);f.append(actions);d.append(f);document.body.append(d);d.addEventListener('close',()=>d.remove(),{once:true});f.onsubmit=e=>{e.preventDefault();d.close();};d.showModal();input.focus();input.select();
 }
 async function show(m,options={}) {
  current=m;nav();const c=content(m);
  if(m==='Configurações'&&role==='admin'){
   const imageTest=await request('dot-image-test');
   const imageSection=node('section',null,{class:'nr-stat'});
   imageSection.append(node('h2','Direitos de imagem do DOT'),node('p',imageTest.enabled?'Modo de teste ligado: rascunhos podem ter imagens com direitos pendentes. A publicação continua exigindo autorização.':'Bloqueio ligado: o DOT exige autorização de imagem para criar rascunhos.'),button(imageTest.enabled?'Desligar modo de teste':'Ligar modo de teste',async()=>{await request('dot-image-test',{enabled:!imageTest.enabled});await show(m);status('Configuração de imagem atualizada.');}));
   c.append(imageSection);
   const dot=await request('dot-access'),section=node('section',null,{class:'nr-stat'}),dotActions=node('div',null,{class:'nr-actions'});
   section.append(node('h2','Acesso do DOT'),node('p',dot.configured?'Conector autorizado para rascunhos e revisão.':'Conector sem acesso ao CMS.'));
   const generate=node('a','Gerar nova identificação',{href:'https://gameshow-conector-editorial.humble-fawn-4315.chatgpt.site/',target:'_blank',rel:'noopener noreferrer'});
   section.append(node('p','Gere uma nova identificação no conector privado e copie-a abaixo. O token secreto permanece no conector.'),generate);
   dotActions.append(button('Associar identificação',async()=>{
    const value=await GSDialog.ask({title:'Associar acesso do DOT',description:'Cole a identificação gerada no conector privado. A identificação anterior deixará de funcionar.',fields:[{name:'pair',label:'Identificação do conector',type:'text',required:true}],confirmLabel:'Associar'});
    if(!value)return;await request('dot-access',{action:'connect',pair:value.pair.trim()});await show(m);status('Acesso do DOT atualizado.');
   }));
   if(dot.configured)dotActions.append(button('Invalidar acesso',async()=>{
    if(!await GSDialog.confirm('Invalidar o acesso do DOT? A produção automática ficará sem acesso até você associar uma nova identificação.'))return;
    await request('dot-access',{action:'revoke'});await show(m);status('Acesso do DOT invalidado.');
   }));
   section.append(dotActions);c.append(section);
   const grok=await request('grok-mcp'),grokSection=node('section',null,{class:'nr-stat'}),grokActions=node('div',null,{class:'nr-actions'}),enabled=!!grok.autonomousPublish;
   grokSection.append(node('h2','Integração MCP do Grok'),
    node('p','Endpoint: '+location.origin+'/mcp/grok. Autenticação por token exclusivo armazenado somente como hash no servidor.'),
    node('p',grok.tokenConfigured?'Token configurado. A rotação invalida o token anterior.':'Nenhum token configurado.'),
    node('p',enabled?'Publicação autônoma LIGADA: o Grok ainda precisa passar por todas as validações editoriais e de direitos do CMS.':'Publicação autônoma DESLIGADA: tentativas de publicação serão recusadas no servidor; o Grok pode criar/editar rascunhos próprios e enviá-los à revisão.'),
    !grok.policyReady&&node('p','A política ativa ainda precisa da atualização versionada v1. Até lá, o CMS impede ligar e usar publicação autônoma.'));
   grokActions.append(button(grok.tokenConfigured?'Rotacionar token':'Gerar token',async()=>{
    if(grok.tokenConfigured&&!await GSDialog.confirm('Rotacionar o token? O token atual será invalidado imediatamente.'))return;
    const result=await request('grok-mcp',{action:'rotate-token'});showGrokTokenOnce(result.token);await show(m);status('Token do MCP do Grok rotacionado.');
   }));
   if(grok.tokenConfigured)grokActions.append(button('Revogar token',async()=>{
    if(!await GSDialog.confirm('Revogar o token do Grok? A integração perderá acesso imediatamente.'))return;
    await request('grok-mcp',{action:'revoke-token'});await show(m);status('Token do Grok revogado.');
   }));
   grokActions.append(button(enabled?'Desligar publicação autônoma':'Ligar publicação autônoma',async()=>{
    const message=enabled?'Desligar a publicação autônoma do Grok? As próximas tentativas serão recusadas.':'Ligar a publicação autônoma do Grok? O CMS ainda bloqueará qualquer matéria que não passe pelas validações editoriais e de direitos.';
    if(!await GSDialog.confirm(message))return;
    await request('grok-mcp',{action:'set-autonomous',enabled:!enabled});await show(m);status('Permissão de publicação autônoma atualizada.');
   }));
   grokSection.append(grokActions);c.append(grokSection);
   const diagnostics=node('details',null,{class:'nr-diagnostics'}),actions=node('div',null,{class:'nr-actions'});
   diagnostics.append(node('summary','Diagnóstico técnico'));
   actions.append(button('Testar armazenamento',async()=>{
    const result=await request('media-storage-test',{});status('Armazenamento validado em '+(result.backend==='mysql'?'MySQL':'disco')+'. A imagem temporária foi removida.');
   }));diagnostics.append(actions);c.append(diagnostics);
  }
  if(m==='Aparência')return appearance(c);
  if(m==='Design system'){if(!['admin','publisher'].includes(role))return;await catalogEditor(c);await componentEditor(c);return;}
  if(m==='Menus e Navegação')return menusPage(c);
  if(m==='Estatísticas')return analyticsPage(c);
  if(m==='Comércio editorial')return commercePage(c);

  if(m==='Painel'){
   const [articles,media,sources]=await Promise.all([request('articles'),fetchMedia(),request('records?kind=source')]);
   const grid=node('div',null,{class:'nr-grid'});
   for(const [label,count,target,filter,action] of [['Matérias',articles.length,'Matérias'],['Rascunhos',articles.filter(a=>a.state==='draft').length,'Matérias','draft'],
    ['Em revisão',articles.filter(a=>a.state==='review').length,'Matérias','review'],
    ['Imagens cadastradas',media.length,'Mídia de jogos',null,'Mídia de jogos'],['Fontes e empresas',sources.length,'Fontes']]){
    const card=node('article',null,{class:'nr-stat'});card.append(node('strong',String(count)),node('p',label),button(action||'Abrir',()=>show(target,{state:filter})));grid.append(card);
   }
   const quickActions=node('div',null,{class:'nr-actions'});
   quickActions.append(button('Nova matéria',()=>articleForm()),button('Mídia de jogos',()=>show('Mídia de jogos')),button('Mídia de consoles',()=>show('Mídia de consoles')),button('Outras mídias',()=>show('Outras mídias')),button('Explorar propostas de layout',()=>show('Aparência')));
   c.append(grid,node('h2','Ações rápidas'),quickActions);
   if(['admin','publisher','editor'].includes(role)){
    const coverage=node('section',null,{class:'nr-coverage'});coverage.append(node('h2','Cobertura editorial do DOT'));
    try{
     const run=await request('dot-coverage');
     if(!run)coverage.append(node('p','Nenhuma rodada registrada.'));
     else{
      const label=run.state==='complete'?'Completa':run.state==='incomplete'?'Incompleta':'Em andamento',s=run.summary;
      coverage.append(node('p',label+' · '+s.verified+'/'+s.total+' empresas verificadas · '+s.blocked+' bloqueadas · '+s.pending+' pendentes'));
      if(run.snapshot.version===2){coverage.append(node('p',s.channelsVerified+'/'+s.channelsTotal+' canais verificados · '+s.candidatesTotal+' pautas registradas · '+s.candidatesPending+' pendentes'));
       const counts=s.candidateCounts??{};coverage.append(node('p',(counts.covered??0)+' já cobertas · '+(counts.review??0)+' em revisão · '+(counts.outside_date??0)+' fora da data'));
      }
      const detail=node('details');detail.append(node('summary','Ver empresas e evidências'));
      const list=node('ul');for(const company of run.snapshot.companies){
       const state=company.status==='verified'?'Verificada':company.status==='blocked'?'Bloqueada':'Pendente';
       const row=node('li',company.name+' — '+state+(company.reason?' · '+company.reason:''));
       if(company.audit)row.append(document.createTextNode(' · Canais: '+company.audit.detail+' · Imprensa: '+company.audit.pressEvidence));
       for(const source of company.sources??[]){const link=node('a','Fonte consultada',{href:source.url,target:'_blank',rel:'noopener noreferrer'});row.append(document.createTextNode(' · '),link,document.createTextNode(' — '+source.detail));}
       if(company.channels){const channels=node('ul');for(const channel of company.channels){const entry=node('li',channel.status==='verified'?'Verificado: ':channel.status==='blocked'?'Bloqueado: ':'Pendente: ');entry.append(node('a',channel.url,{href:channel.url,target:'_blank',rel:'noopener noreferrer'}),document.createTextNode((channel.checkedAt?' · Consulta: '+new Date(channel.checkedAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'')+(channel.dates?' · Datas: '+channel.dates:'')+(channel.detail?' · '+channel.detail:'')));channels.append(entry);}if(!company.channels.length)channels.append(node('li','Nenhum canal cadastrado; descoberta pendente.'));row.append(channels);}
       list.append(row);
      }detail.append(list);coverage.append(detail);
      if(run.snapshot.version===2){const topics=node('details');topics.append(node('summary','Ver pautas e pendências'));const entries=node('ul');for(const candidate of run.snapshot.candidates){const entry=node('li',candidate.title+' · '+candidate.status+' · '+candidate.detail+(candidate.publishedAt?' · Data original: '+candidate.publishedAt:'')+(candidate.mediaPending?' · Autorização de imagem pendente':'')+(candidate.company==='external'?' · Empresa fora do catálogo':'')+(candidate.articleSlug?' · Matéria: '+candidate.articleSlug:''));entry.append(document.createTextNode(' · '),node('a','Fonte original',{href:candidate.url,target:'_blank',rel:'noopener noreferrer'}));entries.append(entry);}if(!run.snapshot.candidates.length)entries.append(node('li','Nenhuma pauta registrada.'));topics.append(entries);coverage.append(topics);}
     }
    }catch{coverage.append(node('p','Cobertura indisponível. Não foi possível verificar a última rodada.'));}
    c.append(coverage);
   }
   return;
  }
  if(m==='Matérias'){
   const primary=node('div',null,{class:'nr-article-primary'});
   primary.append(button('Nova matéria',()=>articleForm()));
   if(role==='admin'){
    const tools=node('details',null,{class:'nr-article-tools'});tools.append(node('summary','Ferramentas de importação'));
    tools.append(button('Publicar curadoria inicial',async()=>{
    if(!await GSDialog.confirm('Publicar a curadoria documental, equipe, jogos e empresas? Registros existentes serão preservados.'))return;
    const result=await request('collection-import',{});await show(m);status(JSON.stringify(result));
    }));primary.append(tools);
   }
   c.append(primary);
   const selected=new Map();
   if(role==='admin'){
    const bulk=node('section',null,{class:'nr-bulk-actions','aria-label':'Ações em lote'}),selection=node('div',null,{class:'nr-bulk-selection'}),commands=node('div',null,{class:'nr-bulk-commands'}),counter=node('span','Nenhuma matéria selecionada',{'aria-live':'polite'});
    const execute=async operation=>{
     const items=[...selected.values()];if(!items.length){status('Selecione ao menos uma matéria.');return;}
     const titles=items.map(a=>'• '+a.title).join('\n');
     if(operation==='delete'){
      const result=await GSDialog.ask({title:'Excluir matérias definitivamente',description:'A exclusão apaga as matérias e seus históricos. Administradores também podem excluir matérias em revisão. Matérias publicadas devem ser despublicadas antes.\n\n'+titles,fields:[{name:'confirmation',label:'Digite EXCLUIR para confirmar',type:'text',required:true}],confirmLabel:'Excluir definitivamente'});
      if(result?.confirmation!=='EXCLUIR')return;
     }else if(!await GSDialog.confirm((operation==='fast-publish'?'Publicar as versões salvas selecionadas? Os requisitos editoriais e de imagem serão verificados individualmente.':'Despublicar as matérias selecionadas? Elas serão arquivadas.')+'\n\n'+titles))return;
     const ok=[],failed=[];
     for(const a of items){
      try{
       if(operation==='delete')await request('delete-article',{slug:a.slug,revision:a.revision,confirm:a.slug});
       else await request('action',{slug:a.slug,revision:a.revision,action:operation,detail:operation==='archive'?{reason:'Despublicação em lote pelo administrador.'}:{}});
       ok.push(a.title);
      }catch(e){failed.push(a.title+': '+(e.message||errors[e.code]||'não foi possível concluir'));}
     }
     await show('Matérias',options);
     status(ok.length+' concluída(s).'+(failed.length?' Não concluídas: '+failed.join(' | '):''));
    };
    const actions=[button('Publicar selecionadas',()=>execute('fast-publish')),button('Despublicar selecionadas',()=>execute('archive')),button('Excluir selecionadas',()=>execute('delete'))];
    const refresh=()=>{counter.textContent=selected.size?selected.size+' selecionada(s)':'Nenhuma matéria selecionada';for(const b of actions)b.disabled=!selected.size;};
    selection.append(button('Selecionar visíveis',()=>{for(const input of list.querySelectorAll('.nr-article-row:not([hidden]) .nr-article-select')){input.checked=true;input.dispatchEvent(new Event('change'));}}),
     button('Limpar seleção',()=>{for(const input of list.querySelectorAll('.nr-article-select')){input.checked=false;input.dispatchEvent(new Event('change'));}}),counter);
    commands.append(...actions);bulk.append(selection,commands);refresh();c.append(bulk);
    selected.refresh=refresh;
   }
   const list=node('div',null,{class:'nr-list'}),refreshList=listTools(c,list,false,options.state||'');
   const articles=await request('articles');if(!articles.length)empty(list);
   for(const a of articles){const row=node('div',null,{class:'nr-item nr-article-row'});row.dataset.date=a.updated_at||'';
    if(role==='admin'){const select=node('input',null,{type:'checkbox','aria-label':'Selecionar '+a.title,class:'nr-article-select'});select.onchange=()=>{if(select.checked)selected.set(a.slug,a);else selected.delete(a.slug);selected.refresh();};row.append(select);}
    row.append(node('strong',a.title),node('small','Criada em '+formatCreated(a.created_at)),recordInfo(a.state,a.revision),button('Abrir',()=>articleForm(a.slug)));list.append(row);}refreshList();return;
  }
  if(m==='Política editorial do DOT'){
   const data=await request('editorial-policy'),p=data.policy,f=node('form',null);
   c.append(node('p','O DOT lê a versão ativa no início de cada pauta. Publicar esta política não ativa a produção automática.'));
   const prompt=field(f,'Prompt editorial ativo','prompt',p.prompt,'textarea');prompt.className='nr-body';
   const minimum=field(f,'Mínimo de veículos independentes','minimum',p.minSecondarySources,'number');minimum.min='3';minimum.max='10';
   const regions=field(f,'Regiões prioritárias (separadas por vírgula)','regions',p.regions.join(', '));
   const from=field(f,'Início do arquivo','from',p.archiveFrom,'date'),to=field(f,'Fim do arquivo','to',p.archiveTo,'date');
   f.append(node('button','Salvar nova versão da política',{type:'submit'}));
   const read=()=>({prompt:prompt.value,minSecondarySources:Number(minimum.value),regions:regions.value.split(',').map(x=>x.trim()).filter(Boolean),archiveFrom:from.value,archiveTo:to.value});
   f.onsubmit=e=>{e.preventDefault();run(async()=>{
    if(!await GSDialog.confirm('Salvar esta versão como política editorial ativa?'))return;
    await request('record',{kind:'settings',slug:'editorial-policy',payload:read(),revision:data.revision,state:'published'});
    await show(m);status('Política editorial salva.');
   });};c.append(node('p','Versão ativa · '+data.revision),f);
   c.append(button('Consultar arquivo no período salvo',async()=>{
    if(!await GSDialog.confirm('Enfileirar consulta às fontes ativas no período salvo? A produção automática continua sujeita à configuração da operação.'))return;
    await request('enqueue',{kind:'scan',key:'archive:'+Date.now(),payload:{archive:true,from:p.archiveFrom,to:p.archiveTo}});
    status('Consulta de arquivo enfileirada. Confira Tarefas e Radar.');
   }),node('h2','Histórico de versões'));
   for(const entry of data.history){
    const details=node('details',null,{class:'nr-editor-section'});details.append(node('summary','Versão '+entry.detail?.revision+' · '+entry.occurred_at+' · '+entry.actor),
      node('pre',JSON.stringify(entry.detail?.policy??{},null,2)));c.append(details);
   }return;
  }
  if(m==='Operação'){
   const op=await request('operations');
   c.append(node('p',op.settings.paused?'Processamento automático pausado':'Processamento automático ativo'),node('h2','Estado da fila'));
   if(!op.tasks.length)empty(c,'Nenhuma tarefa nesta fila.');
   for(const t of op.tasks)c.append(recordInfo(t.state),node('span',' · '+t.total));
   c.append(node('h2','Reservas de orçamento em US$'));
   if(!op.budgets.length)empty(c);
   for(const b of op.budgets)c.append(node('p',b.period_key+' · US$ '+(Number(b.reserved_microusd)/1000000).toFixed(6)));
   technical(c,op);
   c.append(button(op.settings.paused?'Retomar worker':'Pausar worker',async()=>{
    await request('record',{kind:'settings',slug:'editorial',payload:{...op.settings,paused:!op.settings.paused},state:'published',revision:op.revision});
    await show(m);
   }));return;
  }
  if(m==='Usuários'){
   c.append(button('Criar usuário',()=>accountForm()));
   const accounts=await request('accounts');if(!accounts.length)empty(c);
   for(const a of accounts){const row=node('div',null,{class:'nr-item'});row.append(node('span',a.login_name+' · '+a.role+(a.disabled_at?' · desativado':'')),button('Alterar acesso',()=>accountForm(a)));c.append(row);}return;
  }
  if(m==='Correções'){
   const proposals=await request('proposals');if(!proposals.length)empty(c);
   for(const p of proposals){const box=node('section',null,{class:'nr-proposal'});
    box.append(node('h2',p.slug??'Correção'),node('h3','Justificativa da correção'),node('p',p.reason??''),node('h3','Conteúdo proposto'),
     node('strong',p.payload?.title??''),node('p',p.payload?.summary??''),node('div',p.payload?.body??'',{class:'nr-proposal-body'}));technical(box,p);
    const actions=node('div',null,{class:'nr-actions'}),feedback=node('p','',{role:'status',class:'nr-proposal-status'});
    for(const accept of ['admin','publisher'].includes(role)?[true,false]:[]){const action=button(accept?'Aceitar e publicar':'Rejeitar',async()=>{
      const result=await GSDialog.ask({title:accept?'Aceitar e publicar correção':'Rejeitar correção',
       description:'A justificativa será registrada na auditoria.',fields:[{name:'notes',label:'Justificativa da decisão',type:'textarea',required:true}],
       confirmLabel:accept?'Aceitar e publicar':'Rejeitar'});
      if(!result?.notes.trim())return;
      const payload={id:Number(p.id),accept,notes:result.notes.trim()};
      for(const b of actions.querySelectorAll('button'))b.disabled=true;
      feedback.textContent='Registrando decisão…';
      try{
       try{await request('decide',payload);}catch(e){
        if(e.code!=='SEPARATION'||role!=='admin')throw e;
        const override=await GSDialog.ask({title:'Exceção de responsável único',description:'A exceção será registrada na auditoria.',
         fields:[{name:'reason',label:'Justificativa da exceção',type:'textarea',required:true,minLength:12}],confirmLabel:accept?'Autorizar e publicar':'Autorizar rejeição'});
        if(!override){feedback.textContent='Decisão cancelada.';return;}
        await request('decide',{...payload,overrideReason:override.reason.trim()});
       }
       box.remove();status(accept?'Correção publicada.':'Correção rejeitada.');
       await show(m);
      }catch(e){feedback.textContent=e.message||'Não foi possível registrar a decisão.';throw e;}
      finally{for(const b of actions.querySelectorAll('button'))b.disabled=false;}
    });actions.append(action);}
    box.append(actions,feedback);c.append(box);
   }return;
  }
  if(m==='Radar'||m==='Tarefas'||m==='Auditoria'){
   if(m==='Tarefas'){
    c.append(button('Consultar fontes agora',async()=>{await request('enqueue',{kind:'scan',key:'scan:'+Date.now(),payload:{}});await show(m);}));
    c.append(button('Atualizar imagens nas matérias existentes',async()=>{
     const articles=(await request('articles')).filter(a=>['draft','published'].includes(a.state));
     if(!articles.length){status('Não há matérias em rascunho ou publicadas para atualizar.');return;}
     const d=document.createElement('dialog'),f=document.createElement('form');d.className='gs-ui-dialog';d.setAttribute('aria-label','Atualizar imagens nas matérias existentes');
     const h=document.createElement('h2');h.textContent='Atualizar imagens nas matérias existentes';
     const intro=document.createElement('p');intro.textContent='A rodada percorre as fontes registradas de cada matéria e adiciona novos candidatos à revisão. Candidatos não ganham autorização automaticamente. Matérias publicadas recebem uma proposta; rascunhos recebem os candidatos no próprio cadastro.';
     const selectAllLabel=document.createElement('label'),selectAll=document.createElement('input');selectAll.type='checkbox';selectAll.checked=true;
     selectAllLabel.append(selectAll,document.createTextNode(' Selecionar até 20 matérias nesta rodada'));f.append(h,intro,selectAllLabel);
     const list=document.createElement('div');list.className='nr-refresh-article-list';const checks=[];
     for(const [index,article] of articles.entries()){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=index<20;check.value=article.slug;
      check.onchange=()=>{if(check.checked&&checks.filter(item=>item.checked).length>20){check.checked=false;status('O limite é 20 matérias por rodada.');}};
      label.append(check,document.createTextNode(' '+article.title+' · '+(article.state==='published'?'publicada':'rascunho')));list.append(label);checks.push(check);}
     selectAll.onchange=()=>checks.forEach((check,index)=>check.checked=selectAll.checked&&index<20);
     const actions=document.createElement('div');actions.className='nr-actions';const cancel=document.createElement('button'),runRefresh=document.createElement('button');
     cancel.type='button';cancel.textContent='Cancelar';cancel.onclick=()=>d.close();runRefresh.type='submit';runRefresh.textContent='Iniciar rodada';actions.append(cancel,runRefresh);f.append(list,actions);d.append(f);document.body.append(d);
     let selection=null;const selected=await new Promise(resolve=>{f.onsubmit=e=>{e.preventDefault();selection=checks.filter(check=>check.checked).map(check=>check.value);d.close();};d.addEventListener('close',()=>{d.remove();resolve(selection);},{once:true});d.showModal();});
     if(!selected?.length){if(selected)status('Selecione pelo menos uma matéria.');return;}
     const key='image-refresh:'+Date.now();await request('enqueue',{kind:'monitor',key,payload:{mode:'article-image-refresh',slugs:selected}});
     const task=(await request('tasks')).find(row=>row.task_key===key);if(!task)throw Error('A tarefa foi enfileirada, mas não apareceu na lista.');
     const result=await request('dot-run-task',{id:String(task.id)});await show(m);
     status(result.state==='started'?'Rodada iniciada para '+selected.length+' matérias. Atualize a lista para conferir os resultados.':
      result.state==='paused'?'O worker está pausado nas configurações. A tarefa continua na fila.':'Tarefa enfileirada; estado: '+result.state+'.');
    }));
   }
   const rows=await request(m==='Radar'?'discoveries':m==='Tarefas'?'tasks':'audit');
   const list=node('div',null,{class:'nr-list'});c.append(list);
   if(!rows.length)empty(list);
   for(const row of rows){const box=node('div',null,{class:'nr-item'});
    if(m==='Auditoria')box.append(node('strong',({create:'Criação',edit:'Edição',submit:'Envio à revisão',review:'Parecer',approve:'Aprovação',publish:'Publicação',archive:'Arquivamento',restore:'Restauração',propose:'Proposta de correção'})[row.action]??row.action??''),node('span','Responsável'),node('span',row.actor??''),node('span','Destino'),node('span',row.target??''),node('span','Data registrada'),node('span',row.occurred_at??''));
    else if(m==='Tarefas'){
     box.append(node('strong',row.payload?.mode==='article-image-refresh'?'Atualização de imagens':({scan:'Consulta às fontes',draft:'Preparação de matéria',monitor:'Monitoramento',publish:'Publicação'})[row.kind]??row.kind??''),recordInfo(row.state),node('span','Tentativas: '+(row.attempts??0)),row.last_error?node('p',row.last_error):node('span',''));
     if(row.payload?.result?.results){const result=row.payload.result.results;box.append(node('p',result.length+' matérias processadas · '+result.reduce((sum,item)=>sum+(item.found??0),0)+' imagens encontradas · '+result.reduce((sum,item)=>sum+(item.registered??0),0)+' arquivos salvos na biblioteca · '+result.reduce((sum,item)=>sum+(item.downloadFailures??0),0)+' falhas ao baixar.'));}
    }
    else box.append(node('strong',row.payload?.title??row.fingerprint??''),recordInfo(row.state),node('p',row.payload?.description??''));
    technical(box,row);
    if(m==='Tarefas'&&['admin','publisher'].includes(role)&&row.state==='pending'&&['scan','monitor','draft'].includes(row.kind))
      box.append(button('Executar esta tarefa',async()=>{
        const r=await request('dot-run-task',{id:String(row.id)});
        await show(m);
        status(({started:'Tarefa iniciada. Atualize a lista para conferir o resultado.',paused:'Worker pausado nas configurações.',
          ai_disabled:'IA sem configuração ou limites válidos no servidor.',unavailable:'Tarefa indisponível ou aguardando nova tentativa.'})[r.state]??'Tarefa indisponível.');
      }));
    if(m==='Tarefas'&&row.state==='failed')box.append(button('Tentar novamente',async()=>{await request('task-retry',{id:String(row.id)});await show(m);}));
    if(m==='Radar'&&row.payload?.relatedPublished)for(const key of row.payload.relatedPublished)
      box.append(button('Conferir matéria: '+key,()=>articleForm(key)));
    if(m==='Radar'&&row.state==='new'&&['admin','publisher'].includes(role))box.append(button('Preparar matéria',async()=>{await request('enqueue',{kind:'draft',key:'draft:'+row.fingerprint,payload:{fingerprint:row.fingerprint}});status('Tarefa incluída na fila.');}));
    list.append(box);}return;
  }
  if(m==='Páginas institucionais')c.append(node('p','Textos institucionais, traduções e seções são editados aqui no CMS. O código define apenas estrutura, validação e apresentação.'));
  if(m==='Tags')return tagsPage(c);
  if(m==='Assessorias')return pressPage(c);
  if(m==='Autorizações de mídia')return rightsPage(c);
  if(m==='Lançamentos')c.append(node('p','Esta lista reúne os registros de lançamentos cadastrados aqui. Datas vinculadas às matérias publicadas também alimentam o calendário e são editadas nas respectivas matérias.'));
  const kind=kinds[m];if(!kind)return;
  const mediaScope=m==='Mídia de consoles'?'consoles':m==='Mídia de jogos'?'games':'other';
  const mediaSeed=()=>({assetType:mediaScope==='consoles'?'console-photo':mediaScope==='games'?'game-art':'other'});
  if(m==='Empresas'){
   const directory=await request('company-directory'),existing=new Set((await request('records?kind=source')).map(r=>r.slug));
   const pending=directory.filter(r=>!existing.has(r.slug));
   const details=node('details',null),summary=node('summary',pending.length+' sugestões disponíveis no diretório');
   details.append(summary);
   for(const entry of pending){
    const row=node('div',null,{class:'nr-item'});
    row.append(node('span',entry.payload.name),node('a','Site sugerido',{href:entry.payload.url,target:'_blank',rel:'noopener noreferrer'}));
    if(['admin','publisher'].includes(role))row.append(button('Cadastrar rascunho',()=>recordForm('source',null,{...entry.payload,suggestedSlug:entry.slug})));
    details.append(row);
   }
   c.append(details);
  }
  if(m==='Empresas'&&role==='admin')c.append(button('Preencher condições do levantamento',async()=>{
   if(!await GSDialog.confirm('Preencher somente empresas sem condições cadastradas? Os dados existentes e estados serão preservados.'))return;
   const r=await request('company-guidance-import',{});await show(m);
   status(r.updated+' empresas preenchidas; '+r.skipped+' preservadas ou sem correspondência.');
  }));
  if(m==='Empresas'&&role==='admin')c.append(button('Importar diretório de empresas',async()=>{
   if(!await GSDialog.confirm('Adicionar sugestões como rascunho sem ativar consultas?'))return;
   const r=await request('company-import',{});await show(m);status(r.created+' empresas adicionadas; '+r.skipped+' existentes preservadas.');
  }));
  if(kind==='translation'&&['admin','publisher'].includes(role)){
   c.append(button('Importar traduções editoriais disponíveis',async()=>{
    if(!await GSDialog.confirm('Publicar traduções correspondentes às matérias originais, preservando traduções já cadastradas?'))return;
    const r=await request('localization-import',{});await show(m);status(r.created+' traduções publicadas; '+r.skipped+' preservadas ou sem correspondência.');
   }));
  }
  if(kind==='console'&&['admin','publisher'].includes(role)){
   c.append(button('Configurar navegação',consoleNavigation));
   c.append(button('Complementar histórias da prévia',async()=>{
    if(!await GSDialog.confirm('Adicionar apenas os parágrafos ausentes às fichas cuja história original permanece intacta?'))return;
    const r=await request('console-enrich',{});await show(m);status(r.updated+' fichas atualizadas; '+r.skipped+' preservadas.');
   }));
  }
  if(kind==='console'&&['admin','publisher'].includes(role))
   c.append(button('Importar e publicar catálogo inicial',async()=>{
    if(!await GSDialog.confirm('Importar consoles ausentes, complementar dados e migrar as cores das empresas para o CMS? Registros e cores já salvos serão preservados.'))return;
    const result=await request('console-import',{});await show(m);status(result.created+' consoles publicados; '+(result.updated??0)+' fichas complementadas; '+(result.companyColorsCreated??0)+' cores de empresa e '+(result.genericTagsCreated??0)+' tags genéricas migradas para o CMS.');
   }));
  if(kind==='media'&&mediaScope==='consoles'&&['admin','publisher'].includes(role))
   c.append(button('Importar fotos do catálogo de consoles',async()=>{
    if(!await GSDialog.confirm('Adicionar à biblioteca as fotos existentes do catálogo com seus créditos? Registros existentes serão preservados.'))return;
    const r=await request('console-media-import',{});await show(m);status(r.created+' fotos adicionadas; '+r.skipped+' registros preservados.');
   }));
  if(kind==='media'&&['admin','publisher'].includes(role)) {
   const upload=node('input',null,{type:'file',id:'nr-media-file',class:'nr-file-input',accept:'image/png,image/jpeg,image/webp'});
   const chooser=node('label',null,{for:'nr-media-file',class:'nr-file-choice ds-action','data-variant':'neutral','data-size':'sm'});
   chooser.append(node('span','Escolher imagem',{class:'ds-action__content'}));
   const filename=node('span','Nenhum arquivo selecionado',{class:'nr-file-name','aria-live':'polite'});
   const sendImage=button('Enviar imagem',async()=>{const f=upload.files[0];if(!f||f.size>3*1024*1024)throw Error('Selecione imagem até 3 MB.');
    let imageWidth=0,imageHeight=0;try{const bitmap=await createImageBitmap(f);imageWidth=bitmap.width;imageHeight=bitmap.height;bitmap.close();}catch{}
    const id=crypto.randomUUID(),size=128*1024,count=Math.ceil(f.size/size);
    if(!count)throw Error('Imagem vazia.');
    for(let index=0;index<count;index++){
     const part=f.slice(index*size,(index+1)*size);
     const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(part);});
     await request('upload-part',{id,index,base64:data});
    }
    const v=await request('upload-finish',{id,count});await recordForm(kind,null,{...mediaSeed(),...v,sizeBytes:f.size,imageWidth,imageHeight,title:f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')});});
   sendImage.disabled=true;upload.onchange=()=>{filename.textContent=upload.files[0]?.name||'Nenhum arquivo selecionado';sendImage.disabled=!upload.files.length;};
   const uploadBox=node('div',null,{class:'nr-upload-box'}),fileRow=node('div',null,{class:'nr-file-row'}),actions=node('div',null,{class:'nr-actions'});
   fileRow.append(upload,chooser,filename);actions.append(sendImage,button('Novo registro',()=>recordForm(kind,null,mediaSeed())));
   uploadBox.append(fileRow,actions);c.append(uploadBox);
  } else if(kind!=='media'&&['admin','publisher'].includes(role))c.append(button('Novo registro',()=>recordForm(kind)));

  if(kind==='media'){
   const [records]=await Promise.all([fetchMedia(),fetchGames(),fetchOrganization()]);
   mediaLibrary(c,records,mediaScope);return;
  }
  const list=node('div',null,{class:kind==='media'?'nr-gallery nr-media-library':'nr-list'}),refreshList=listTools(c,list,m==='Empresas');
  const records=(await request('records?kind='+kind)).filter(r=>(kind!=='settings'||r.slug==='editorial')&&(kind!=='source'||(m==='Empresas'?r.payload.category==='company':r.payload.category!=='company')));
  if(!records.length)empty(list);
  if(m==='Empresas'){
   list.classList.add('nr-company-list');
   const header=node('div',null,{class:'nr-company-list-head','aria-hidden':'true'});
   header.append(node('span','Empresa'),node('span','Direito de publicar imagens'),node('span','Ação'));
   c.insertBefore(header,list);
   c.insertBefore(node('p','Sim indica uso condicionado às regras registradas e à verificação da imagem. Não indica licença incompatível ou ausência de permissão comprovada.',{class:'nr-field-hint'}),header);
  }
  for(const r of records){
   const row=node('div',null,{class:'nr-item'});row.dataset.date=r.updated_at||'';
   if(m==='Empresas'){
    const name=r.payload.name||r.slug,g=r.payload.mediaGuidance,permission=companyPermission(g);
    row.classList.add('nr-company-row');row.dataset.name=name;row.dataset.permission=permission.key;row.dataset.state=r.state;
    const badge=node('span',permission.label,{class:'nr-permission-badge','data-permission':permission.key});
    if(g?.scope)badge.title=g.scope;
    const channelCount=r.payload.newsChannels?.length??0;
    const channelBadge=node('small',channelCount?channelCount+' '+(channelCount===1?'canal de notícias':'canais de notícias'):'Sem canal de notícias');
    const links=(r.newsChannelAudit??[]).filter(v=>v.access!=='readable').length;
    if(links)channelBadge.title=links+' canal(is) com leitura limitada, bloqueada ou não verificada no levantamento';
    const companyName=node('div',null,{class:'nr-company-name'});companyName.append(node('strong',name),channelBadge);
    row.append(companyName,badge);if(['admin','publisher'].includes(role))row.append(button('Editar',()=>recordForm(kind,r)));
   }else{
    if(kind==='media')thumb(row,r.payload.assetPath,r.payload.alt);
    row.append(node('strong',r.payload.title||r.payload.name||r.slug),recordInfo(r.state,r.revision));if(['admin','publisher'].includes(role))row.append(button('Editar',()=>recordForm(kind,r)));
   }
   list.append(row);
  }refreshList();
 }
 function accountForm(a=null) {
  const c=content(a?'Alterar acesso':'Criar usuário'),f=node('form',null);
  const login=field(f,'Usuário','login',a?.login_name??'');if(a)login.readOnly=true;
  const password=a?null:field(f,'Senha (mínimo 12 caracteres)','password','','password');
  const r=field(f,'Papel','role',a?.role??'contributor','select',[['contributor','Colaborador'],['editor','Editor'],['publisher','Editor-chefe'],['admin','Administrador']]);
  const disabled=a?field(f,'Acesso','disabled',a.disabled_at?'yes':'no','select',[['no','Ativo'],['yes','Desativado']]):null;
  f.append(node('button','Salvar',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request(a?'account-update':'account-create',a?{id:String(a.id),role:r.value,disabled:disabled.value==='yes'}:{login:login.value,password:password.value,role:r.value});
   await show('Usuários');status('Conta salva.');});};c.append(f,button('Voltar',()=>show('Usuários')));
 }
 function tagPreview(title,slug,payload,settings=[]){
  const badge=node('span',String(title??'').toLocaleUpperCase('pt-BR'),{class:'gs-platform-tag'});
  for(const [key,value] of Object.entries(GSPlatformTags.style(slug,payload,settings)))badge.style.setProperty(key,value);
  return badge;
 }
 function tagColors(form,slug,payload){
  const currentSlug=()=>typeof slug==='function'?slug():slug;
  const initial=GSPlatformTags.colors(currentSlug(),payload);
  const base=field(form,'Cor principal da tag','tagBase',initial.base,'color');
  const accent=field(form,'Cor de destaque no modo escuro','tagAccent',initial.accent,'color');
  const preview=node('div',null,{class:'gs-platform-tags'});form.append(preview);
  const read=()=>({base:base.value,accent:accent.value});
  const draw=()=>preview.replaceChildren(tagPreview(payload.title||currentSlug()||'Prévia',currentSlug(),{tagStyle:read()}));
  let customized=!!payload.tagStyle;
  base.oninput=accent.oninput=()=>{customized=true;draw();};
  if(typeof slug==='function')form.addEventListener('input',e=>{
   if(e.target===base||e.target===accent)return;
   if(!customized){const c=GSPlatformTags.colors(currentSlug(),payload);base.value=c.base;accent.value=c.accent;}
   draw();
  });
  draw();return read;
 }
 async function tagsPage(c){
  const [consoles,settings]=await Promise.all([fetchRecords('console'),fetchRecords('settings')]);
  c.append(node('p','As cores de plataforma são configuradas por empresa e compartilhadas por todos os consoles vinculados. Tags editoriais mantêm suas próprias cores.'));
  if(['admin','publisher'].includes(role))c.append(button('Cadastrar plataforma',()=>consoleForm()),button('Nova tag editorial',()=>tagForm()));
  const companies=new Map();
  for(const r of consoles.filter(r=>r.state!=='archived')){
   const id=GSPlatformTags.companyKey(r.payload);if(!id)continue;
   const current=companies.get(id);
   if(!current||r.payload.maker)companies.set(id,{id,title:r.payload.maker||r.payload.makerId,console:r});
  }
  c.append(node('h3','Cores das empresas'));
  if(['admin','publisher'].includes(role))c.append(button('Migrar cores atuais para o CMS',async()=>{
   if(!await GSDialog.confirm('Copiar as paletas atuais para as configurações do CMS? Cores de empresa já salvas serão preservadas.'))return;
   const result=await request('console-import',{});await show('Tags');
   status((result.companyColorsCreated??0)+' cores de empresa migradas para o CMS; '+(result.genericTagsCreated??0)+' tags genéricas migradas.');
  }));
  const companyList=node('div',null,{class:'nr-grid'});c.append(companyList);
  for(const company of [...companies.values()].sort((a,b)=>a.title.localeCompare(b.title,'pt-BR'))){
   const record=settings.find(r=>r.slug===GSPlatformTags.companyPrefix+company.id);
   const row=node('div',null,{class:'nr-item'});
   row.append(tagPreview(company.title,company.console.slug,company.console.payload,settings),
    node('small',record?.state==='published'?'Cor compartilhada salva no CMS':record?'Configuração arquivada':'Cor ainda não configurada no CMS'));
   if(['admin','publisher'].includes(role))row.append(button('Editar cor da empresa',()=>companyTagForm(company,record)));
   companyList.append(row);
  }
  c.append(node('h3','Tags de plataformas e editoriais'));
  const list=node('div',null,{class:'nr-grid'});c.append(list);
  for(const r of consoles.filter(r=>r.state!=='archived').sort((a,b)=>a.payload.title.localeCompare(b.payload.title,'pt-BR'))){
   const row=node('div',null,{class:'nr-item'});row.append(tagPreview(r.payload.title,r.slug,r.payload,settings),node('small','Plataforma · '+stateText(r.state)));if(['admin','publisher'].includes(role))row.append(button('Editar plataforma',()=>consoleForm(r)));list.append(row);
  }
  for(const r of settings.filter(GSPlatformTags.tagRecord)){
   const row=node('div',null,{class:'nr-item'});row.append(tagPreview(r.payload.title,'',r.payload,settings),node('small','Tag editorial · '+stateText(r.state)));if(['admin','publisher'].includes(role))row.append(button('Editar tag',()=>tagForm(r)));list.append(row);
  }
 }
 function companyTagForm(company,record=null){
  const c=content(record?'Editar cor da empresa':'Configurar cor da empresa'),f=node('form',null),p=record?.payload??{};
  const colors=tagColors(f,()=>company.id,{...p,title:company.title});
  f.append(node('button','Salvar cor da empresa',{type:'submit'}));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'settings',slug:GSPlatformTags.companyPrefix+company.id,
    payload:{title:company.title,tagStyle:colors()},state:'published',revision:record?.revision??0});
   await show('Tags');status('Cor da empresa salva no CMS e aplicada aos consoles vinculados.');
  });};c.append(f,button('Voltar',()=>show('Tags')));
 }
 function tagForm(record=null){
  const c=content(record?'Editar tag':'Nova tag'),f=node('form',null),p=record?.payload??{};
  const title=field(f,'Nome','title',p.title??'');
  const key=field(f,'Identificador','slug',record?.slug.slice(GSPlatformTags.prefix.length)??'');if(record)key.readOnly=true;
  const colors=tagColors(f,()=>key.value,p);
  const state=field(f,'Estado','state',record?.state??'published','select',[['published','Ativa'],['draft','Rascunho'],['archived','Arquivada']]);
  f.append(node('button','Salvar tag',{type:'submit'}));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'settings',slug:GSPlatformTags.prefix+key.value,payload:{...p,title:title.value,tagStyle:colors()},state:state.value,revision:record?.revision??0});
   await show('Tags');status('Tag salva.');
  });};c.append(f,button('Voltar',()=>show('Tags')));
 }
 async function articleTags(form,previous){
  const [consoles,settings]=await Promise.all([fetchRecords('console'),fetchRecords('settings')]);
  const groups=[['Plataformas',consoles.filter(r=>r.state==='published'),'platformSlugs'],['Tags editoriais',settings.filter(GSPlatformTags.tagRecord),'tagSlugs']];
  const readers={};
  for(const [label,records,key] of groups){
   const box=node('fieldset',null),grid=node('div',null,{class:'nr-tag-options'});box.append(node('legend',label),grid);form.append(box);
   const options=[];
   for(const r of records.sort((a,b)=>a.payload.title.localeCompare(b.payload.title,'pt-BR'))){
    const id=key==='tagSlugs'?r.slug.slice(GSPlatformTags.prefix.length):r.slug;
    const item=node('label',null),input=node('input',null,{type:'checkbox'});
    input.checked=(previous[key]??[]).includes(id)||(key==='platformSlugs'&&(previous.platforms??[]).some(v=>GSPlatformTags.matchesPlatform(r,v)));
    const label=r.payload.title;
    item.append(input,tagPreview(label,key==='platformSlugs'?id:'',r.payload,settings));grid.append(item);options.push({id,input,name:label});
   }
   if(['admin','publisher'].includes(role))box.append(button(key==='platformSlugs'?'Cadastrar plataforma':'Cadastrar tag editorial',()=>key==='platformSlugs'?consoleForm():tagForm()));
   const preserved=(previous[key]??[]).filter(id=>!options.some(o=>o.id===id));
   readers[key]=()=>[...options.filter(o=>o.input.checked).map(o=>o.id),...preserved];
   if(preserved.length)box.append(node('p','Vínculos arquivados preservados: '+preserved.join(', ')));
   if(key==='platformSlugs')readers.names=()=>options.filter(o=>o.input.checked).map(o=>o.name);
  }
  return ()=>({platformSlugs:readers.platformSlugs(),tagSlugs:readers.tagSlugs(),platforms:[...new Set([...readers.names(),...GSPlatformTags.expandPlatforms(previous.platforms??[]).filter(v=>!consoles.some(r=>r.state==='published'&&GSPlatformTags.matchesPlatform(r,v)))])]});
 }
 async function consoleForm(record=null) {
  const c=content(record?'Editar console':'Novo console'),form=node('form',null),p=record?.payload??{};
  const key=field(form,'Identificador','slug',record?.slug??'');if(record)key.readOnly=true;
  const fields={};
  for(const [k,label,type] of [['title','Nome completo','text'],['description','Resumo','textarea'],['maker','Fabricante','text'],
   ['makerId','Identificador do fabricante','text'],['year','Ano de estreia (se não houver datas regionais)','number'],['generation','Geração','number'],['sales','Vendas e remessas','textarea']])
   fields[k]=field(form,label,k,p[k]??'',type);
  fields.kind=field(form,'Tipo','kind',p.kind??'home','select',[['home','Doméstico'],['handheld','Portátil'],['hybrid','Híbrido'],['microconsole','Microconsole'],['special','Especial']]);
  const datesBox=node('fieldset',null),dateRows=[];
  datesBox.append(node('legend','Lançamentos por região'));form.append(datesBox);
  function addDate(value={}){
   const row=node('div',null,{class:'nr-item'}),region=field(row,'Região','region',value.region??''),
    date=field(row,'Data (AAAA, AAAA-MM ou AAAA-MM-DD)','date',value.date??''),
    price=field(row,'Preço de lançamento e moeda (opcional)','launchPrice',value.launchPrice??''),
    source=field(row,'Fonte HTTPS','sourceUrl',value.sourceUrl??'','url');
   const entry={row,region,date,price,source};dateRows.push(entry);
   row.append(button('Remover data',()=>{row.remove();dateRows.splice(dateRows.indexOf(entry),1);}));datesBox.append(row);
  }
  for(const date of p.releaseDates??[])addDate(date);
  datesBox.append(button('Adicionar região',()=>addDate()));
  form.append(node('p','A cor das tags deste console é controlada por empresa na seção Tags.',{class:'nr-field-hint'}));
  const mark=field(form,'Logo da plataforma','logoKey',p.logoKey??'','select',
   [['','Sem logo'],...([record?.slug].filter(s=>['sega-saturn','nintendo-64','playstation'].includes(s))).map(s=>[s,'Marca colorida da plataforma'])]);
  const history=field(form,'História (um parágrafo por linha)','history',(p.history??[]).join('\n'),'textarea');
  const specs=repeatFields(form,'Ficha técnica',(p.specs??[]).map(([name,value])=>({name,value})),[['name','Componente'],['value','Especificação']]);
  const games=repeatFields(form,'Jogos marcantes',p.games??[],[['name','Jogo'],['reason','Importância','textarea']]);
  const accessories=repeatFields(form,'Acessórios',(p.accessories??[]).map(([name,value])=>({name,value})),[['name','Acessório'],['value','Descrição']]);
  const revisions=repeatFields(form,'Modelos anteriores',(p.revisions??[]).map(([name,value])=>({name,value})),[['name','Modelo'],['value','Descrição']]);
  const media=await fetchMedia();
  const variants=repeatFields(form,'Variações',p.variants??[],[['name','Modelo / cor'],['description','Descrição','textarea'],
   ['imageMedia','Imagem da edição','select',[['','Sem imagem'],...media.filter(r=>r.state==='published'&&r.payload.verified&&(!r.payload.consoleSlug||r.payload.consoleSlug===record?.slug)).map(r=>[r.slug,imageName(r)])]],['sourceUrl','Fonte HTTPS','url']]);
  const sources=repeatFields(form,'Fontes da ficha',(p.sources??[]).map(([name,url])=>({name,url})),[['name','Título'],['url','URL HTTPS','url']]);
  const image=picker(form,media,p.imageMedia??'');
  const galleryBox=node('fieldset',null),galleryList=node('div',null,{class:'nr-console-gallery'});
  galleryBox.append(node('legend','Galeria do console'),node('p','Cadastre quantas fotos precisar em Mídia, vinculando cada uma a este console. Marque as imagens adicionais para a galeria.'),galleryList);form.append(galleryBox);
  const gallerySelected=new Set(p.galleryMedia??[]);
  function drawConsoleGallery(){
   galleryList.replaceChildren();
   const choices=media.filter(r=>r.state==='published'&&r.payload.verified&&r.payload.proof&&r.payload.license&&
    ['console-photo','console-edition'].includes(r.payload.assetType)&&
    (r.payload.consoleSlug===key.value||gallerySelected.has(r.slug)));
   if(!choices.length)galleryList.append(node('p','Nenhuma foto vinculada. Em Mídia, escolha Foto de console ou Edição de console e informe este console.'));
   for(const r of choices){
    const label=node('label',null,{class:'nr-console-gallery-item'}),check=node('input',null,{type:'checkbox'});
    check.checked=gallerySelected.has(r.slug);check.onchange=()=>check.checked?gallerySelected.add(r.slug):gallerySelected.delete(r.slug);
    label.append(check);thumb(label,r.payload.assetPath,r.payload.alt||'');label.append(node('span',imageName(r)));galleryList.append(label);
   }
  }
  key.addEventListener('input',drawConsoleGallery);drawConsoleGallery();
  const logo=field(form,'Logo autorizado do console','logoMedia',p.logoMedia??'','select',
   [['','Usar logo do catálogo, se disponível'],...media.filter(r=>r.state==='published'&&r.payload.verified&&r.payload.proof&&r.payload.license&&r.payload.assetType==='console-logo'&&(!r.payload.consoleSlug||r.payload.consoleSlug===record?.slug)).map(r=>[r.slug,imageName(r)])]);
  const localeDetails=node('details',null);localeDetails.append(node('summary','Traduções da ficha'));
  form.append(localeDetails);
  const localeFields={};
  for(const lang of ['en','es']){
   const group=node('details',null);group.append(node('summary',lang==='en'?'English':'Español'));localeDetails.append(group);
   const l=p.localizations?.[lang]??{};
   const description=field(group,'Descrição','description',l.description??'','textarea');
   const history=field(group,'História (um parágrafo por linha)','history',(l.history??[]).join('\n'),'textarea');
   const extra=Object.fromEntries(Object.entries(l).filter(([k])=>!['description','history'].includes(k)));
   const advanced=node('details',null);advanced.append(node('summary','Campos adicionais em JSON'));group.append(advanced);
   const json=field(advanced,'Ficha, jogos, vendas e fontes','extra',Object.keys(extra).length?JSON.stringify(extra,null,2):'','textarea');
   localeFields[lang]=()=>({...((json.value.trim())?JSON.parse(json.value):{}),
    ...(description.value.trim()?{description:description.value}:{}),
    ...(history.value.trim()?{history:history.value.split('\n').map(v=>v.trim()).filter(Boolean)}:{})});
  }
  const state=field(form,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Publicado'],['archived','Arquivado']]);
  form.append(node('button','Salvar console',{type:'submit'}));
  form.onsubmit=e=>{e.preventDefault();run(async()=>{
   const payload={...p};for(const [k,f] of Object.entries(fields))payload[k]=['year','generation'].includes(k)?(k==='year'?Number(f.value):f.value):f.value;
   const localizations={};
   for(const [lang,read] of Object.entries(localeFields)){const value=read();if(Object.keys(value).length)localizations[lang]=value;}
   payload.localizations=localizations;
   payload.history=history.value.split('\n').map(v=>v.trim()).filter(Boolean);
   const pairs=read=>read().filter(r=>r.name||r.value).map(r=>[r.name,r.value]);
   payload.specs=pairs(specs);payload.accessories=pairs(accessories);payload.revisions=pairs(revisions);
   payload.games=games().filter(r=>r.name);payload.variants=variants().filter(r=>r.name);
   payload.sources=sources().filter(r=>r.name||r.url).map(r=>[r.name,r.url]);
   payload.releaseDates=dateRows.map(r=>({region:r.region.value.trim(),date:r.date.value.trim(),sourceUrl:r.source.value.trim(),launchPrice:r.price.value.trim()}));
   payload.logoKey=mark.value||null;payload.logoMedia=logo.value||null;
   payload.imageMedia=image.value||null;payload.galleryMedia=[...gallerySelected].filter(id=>id!==image.value);
   await request('record',{kind:'console',slug:key.value,payload,state:state.value,revision:record?.revision??0});
   await show('Consoles');status('Console salvo.');
  });};
  c.append(form,button('Voltar',()=>show('Consoles')));
 }
 async function pressPage(c) {
  const data=await request('press');
  c.append(node('p',data.enabled?'Integração de e-mail habilitada.':'Envio e recebimento desativados até configurar o provedor e o remetente.'));
  c.append(button('Cadastrar assessoria',()=>pressContact()));
  c.append(button('Preparar contato Capcom',()=>pressContact(true)));
  const contacts=data.contacts.filter(r=>r.payload.verified);
  if(contacts.length)c.append(button('Preparar solicitação',async()=>{
   const articles=await request('articles'),box=content('Preparar solicitação'),f=node('form',null);
   const contact=field(f,'Assessoria','contact','','select',contacts.map(r=>[r.slug,r.payload.name]));
   const article=field(f,'Matéria','article','','select',articles.map(a=>[a.slug,a.title]));
   f.append(node('button','Criar rascunho',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
    await request('press-draft',{contact:contact.value,article:article.value});await show('Assessorias');status('Pedido preparado.');
   });};box.append(f,button('Voltar',()=>show('Assessorias')));
  }));
  for(const r of data.contacts){
   const box=node('div',null,{class:'nr-item'});box.append(node('b',r.payload.name+' · '+r.payload.email),
    node('p',r.payload.verified?(r.payload.autoSend?'Envio automático autorizado':'Revisão antes do envio'):'Desativada'));
   if(r.payload.verified)box.append(button('Desativar contato',async()=>{
    if(!await GSDialog.confirm('Desativar este contato?'))return;await request('press-disable',{key:r.slug});await show('Assessorias');
   }));c.append(box);
  }
  for(const r of data.requests){
   const p=r.payload,box=node('section',null,{class:'nr-item'});
   box.append(node('h2',p.subject),node('p',p.recipient+' · '+p.status),node('pre',p.text));
   if(p.reply)box.append(node('h3','Resposta recebida · revisar autenticidade e condições'),node('pre',p.reply.from+' · '+(p.reply.classification??'unclear')+'\n'+p.reply.text));
   if(p.status==='draft')for(const [label,decision] of [['Aprovar envio','approve'],['Cancelar','cancel']])
    box.append(button(label,async()=>{if(!await GSDialog.confirm(label+'?'))return;await request('press-decision',{key:r.slug,decision});await show('Assessorias');}));
   c.append(box);
  }
 }
 function pressContact(capcom=false) {
  const c=content('Cadastrar assessoria'),f=node('form',null);
  const key=field(f,'Identificador','key',capcom?'capcom':''),
   name=field(f,'Nome da assessoria','name',capcom?'Capcom Brasil':''),
   address=field(f,'E-mail oficial','email',capcom?'imprensa-brasil@capcom.com':'','email'),
   scope=field(f,'URL de origem coberta para descoberta','scope',capcom?'https://captown.capcom.com/':'','url'),
   source=field(f,'Página oficial que confirma o contato','source',capcom?'https://press.capcom.com/AboutCapcom':'','url'),
   language=field(f,'Idioma','language','pt','select',[['pt','Português'],['en','Inglês']]),
   verified=field(f,'Conferi o contato oficial','verified','','checkbox'),
   auto=field(f,'Autorizo envio automático deste modelo a este contato','auto','','checkbox');
  f.append(node('button','Salvar contato',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   if(!verified.checked)throw Error('Confirme a origem do contato.');
   await request('press-contact',{key:key.value,payload:{name:name.value,email:address.value,scopeUrl:scope.value,
    contactSource:source.value,language:language.value,verified:true,autoSend:auto.checked}});
   await show('Assessorias');status('Contato cadastrado.');
  });};c.append(f,button('Voltar',()=>show('Assessorias')));
 }
 async function rightsPage(c) {
  c.append(node('p','Registre somente permissões comprovadas para publicação editorial na web, inclusive com anúncios. O escopo limita a origem e o caminho dos arquivos.'));
  if(['admin','publisher'].includes(role))c.append(button('Nova autorização',()=>rightsForm()));
  for(const r of (await request('records?kind=settings')).filter(r=>r.slug.startsWith('rights-'))){
   const row=node('div',null,{class:'nr-item'});row.append(node('span',r.slug.slice(7)),recordInfo(r.state,r.revision));if(['admin','publisher'].includes(role))row.append(button('Editar',()=>rightsForm(r)));c.append(row);
  }
 }
 function rightsForm(record=null) {
  const p=record?.payload??{},c=content('Autorização de mídia'),f=node('form',null);
  const id=field(f,'Identificador','id',record?.slug.slice(7)??'');if(record)id.readOnly=true;
  const holder=field(f,'Titular dos direitos','holder',p.holder);
  const scope=field(f,'URL de origem e pasta coberta','scope',p.scopeUrl,'url');
  const evidence=field(f,'URL da autorização ou comprovante arquivado','evidence',p.evidenceUrl,'url');
  const terms=field(f,'Condições e restrições documentadas','terms',p.terms,'textarea');
  const expiry=field(f,'Validade até (opcional, ISO 8601)','expiry',p.expiresAt);
  const web=field(f,'Autoriza publicação editorial na web','web','','checkbox');web.checked=!!p.webEditorial;
  const ads=field(f,'Autoriza páginas com anúncios','ads','','checkbox');ads.checked=!!p.adsAllowed;
  const verify=field(f,'Conferi a autorização e seu escopo','verify','','checkbox');verify.checked=!!p.humanVerified;
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativa'],['archived','Revogada / arquivada']]);
  f.append(node('button','Salvar autorização',{type:'submit'}));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   const payload={holder:holder.value,scopeUrl:scope.value,evidenceUrl:evidence.value,terms:terms.value,
    expiresAt:expiry.value,webEditorial:web.checked,adsAllowed:ads.checked,humanVerified:verify.checked,checkedAt:p.checkedAt??new Date().toISOString()};
   await request('record',{kind:'settings',slug:'rights-'+id.value,payload,state:state.value,revision:record?.revision??0});
   await show('Autorizações de mídia');status('Autorização salva.');
  });};c.append(f,button('Voltar',()=>show('Autorizações de mídia')));
 }
 function sourceForm(record=null,seed={}){
  const p=record?.payload??seed,c=content(record?'Editar fonte':'Nova fonte'),f=node('form',null);

  const key=field(f,'Identificador (letras minúsculas e hífens)','slug',record?.slug??seed.suggestedSlug??'');if(record)key.readOnly=true;
  const name=field(f,'Nome da organização ou publicação','name',p.name??'');
  const url=field(f,'Página oficial HTTPS','url',p.url??'','url');
  const feed=field(f,'Feed RSS/Atom opcional','feed',p.feedUrl??'','url');
  const kind=field(f,'Tipo de fonte','kind',p.kind??'primary','select',[['primary','Primária · fabricante ou autor'],['secondary','Secundária · cobertura editorial'],['discovery','Descoberta · pistas para apuração'],['licensed','Licenciada']]);
  const region=field(f,'Região da edição (ex. ja-JP, en-US, pt-BR)','region',p.region??'');
  const archive=field(f,'URLs de matérias do arquivo (uma por linha, mesma origem)','archiveUrls',(p.archiveUrls??[]).join('\n'),'textarea');
  const indexes=field(f,'Páginas de índice do arquivo (uma por linha, mesma origem)','archiveIndexUrls',(p.archiveIndexUrls??[]).join('\n'),'textarea');
  const group=field(f,'Grupo editorial independente (fontes secundárias)','independenceGroup',p.independenceGroup??'');
  const independent=field(f,'Conferi a independência deste grupo editorial','independenceVerified','','checkbox');independent.checked=!!p.independenceVerified;
  const enabled=field(f,'Permitir consultas automáticas','enabled','','checkbox');enabled.checked=!!p.enabled;
  let readGuidance=()=>undefined,newsChannels=null;
  if(current==='Empresas'||p.category==='company'){
   newsChannels=field(f,'Canais de notícias do DOT (uma URL HTTPS por linha)','newsChannels',(p.newsChannels??[]).join('\n'),'textarea');
   f.append(node('small','Inclua páginas de notícias, imprensa, jogos e regiões oficiais. Estes canais não ativam nem alteram o worker.'));
   if(record?.newsChannelAudit?.length){
    const details=node('details',null);details.append(node('summary','Canais identificados e situação da última consulta'));
    for(const item of record.newsChannelAudit){
     const description={readable:'Página legível no levantamento',limited:'Acesso ou conteúdo limitado',blocked:'Leitura bloqueada',unchecked:'Ainda não conferido'}[item.access]??'Não conferido';
     const row=node('div',null,{class:'nr-item'});row.append(node('a',item.title||item.url,{href:item.url,target:'_blank',rel:'noopener noreferrer'}),node('small',description+(item.checkedOn?' · '+item.checkedOn:'')));details.append(row);
    }
    f.append(details);
   }
   const g=p.mediaGuidance??{};
   f.append(node('p','Condições para o DOT. A licença de cada imagem continua sendo verificada no acervo.'));
   const decision=field(f,'Uso de imagens','mediaDecision',g.decision??'review','select',
    [['review','Revisar escopo antes de usar'],['conditional','Permitido nas condições registradas'],['restricted','Licença incompatível']]);
   const origin=field(f,'Origem permitida','mediaOrigin',g.origin??'press-material','select',
    [['press-material','Material oficial para imprensa'],['own-gameplay','Captura própria de gameplay'],['any-verified','Qualquer mídia individualmente verificada']]);
   const access=field(f,'Acesso à licença','mediaAccess',g.access??'unknown','select',
    [['unknown','Não confirmado'],['public','Público'],['press','Elegibilidade como imprensa'],['registered','Cadastro obrigatório'],['invited','Convite ou aprovação']]);
   const accessConfirmed=field(f,'Confirmei acesso ou elegibilidade exigidos','mediaAccessConfirmed','','checkbox');accessConfirmed.checked=!!g.accessConfirmed;
   const scope=field(f,'Materiais e território cobertos','mediaScope',g.scope??'','textarea');
   const evidence=field(f,'URL da licença ou evidência','mediaEvidence',g.evidenceUrl??'','url');
   const checked=field(f,'Data da verificação (AAAA-MM-DD)','mediaChecked',g.checkedAt??'','text');
   const instructions=field(f,'Instruções para o DOT','mediaInstructions',g.instructions??'','textarea');
   f.append(button('Carregar condições do levantamento',async()=>{
    const seed=await request('company-guidance-seed?name='+encodeURIComponent(name.value));
    if(!seed)throw Error('Empresa sem correspondência no levantamento.');
    const v=seed.guidance;decision.value=v.decision;scope.value=v.scope;evidence.value=v.evidenceUrl;
    checked.value=v.checkedAt;instructions.value=v.instructions;origin.value=v.origin;access.value=v.access;accessConfirmed.checked=!!v.accessConfirmed;status('Condições carregadas. Salve para registrar.');
   }));
   readGuidance=()=>!scope.value.trim()&&!evidence.value.trim()&&!instructions.value.trim()?null:({decision:decision.value,scope:scope.value.trim(),evidenceUrl:evidence.value.trim(),
    checkedAt:checked.value.trim(),instructions:instructions.value.trim(),origin:origin.value,access:access.value,accessConfirmed:accessConfirmed.checked});
  }
  const state=field(f,'Estado do cadastro','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativo no cadastro'],['archived','Arquivado']]);
  f.append(node('button','Salvar fonte',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'source',slug:key.value,payload:{...p,name:name.value,url:url.value,feedUrl:feed.value,kind:kind.value,
    ...(readGuidance()!==undefined?{mediaGuidance:readGuidance()}:{}),...(newsChannels?{newsChannels:[...new Set(newsChannels.value.split(/\s+/).filter(Boolean))]}:{}),region:region.value.trim(),archiveUrls:archive.value.split(/\s+/).filter(Boolean),archiveIndexUrls:indexes.value.split(/\s+/).filter(Boolean),independenceGroup:group.value.trim(),independenceVerified:independent.checked,enabled:enabled.checked,category:current==='Empresas'?'company':p.category??'source'},state:state.value,revision:record?.revision??0});
   await show(current);status('Fonte salva.');
  });};c.append(f,button('Voltar',()=>show(current)));
 }
 async function translationForm(record=null){
  const p=record?.payload??{},c=content(record?'Editar tradução':'Nova tradução'),f=node('form',null);
  const articles=await request('articles');
  const article=field(f,'Matéria original','article',p.articleSlug??'','select',[['','Selecione'],...articles.filter(a=>a.state==='published').map(a=>[a.slug,a.title])]);
  const locale=field(f,'Idioma de destino','locale',p.locale??'en','select',[['en','English'],['es','Español']]);
  if(record){article.disabled=true;locale.disabled=true;}
  const title=field(f,'Título traduzido','title',p.title??'');
  const summary=field(f,'Resumo traduzido','summary',p.summary??'','textarea');
  const body=field(f,'Texto traduzido','body',p.body??'','textarea');body.className='nr-body';
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Publicado'],['archived','Arquivado']]);
  f.append(node('button','Salvar tradução',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   if(!article.value)throw Error('Selecione a matéria original.');
   await request('record',{kind:'translation',slug:locale.value+'-'+article.value,payload:{articleSlug:article.value,locale:locale.value,title:title.value,summary:summary.value,body:body.value},state:state.value,revision:record?.revision??0});
   await show('Traduções');status('Tradução salva.');
  });};c.append(f,button('Voltar',()=>show('Traduções')));
 }
 async function mediaForm(record=null,seed={}) {
  const p=record?.payload??seed,c=content('Imagem editorial'),f=node('form',null,{class:'nr-media-form'});
  const id=field(f,'Identificador','id',record?.slug??'');if(record)id.readOnly=true;
  const title=field(f,'Nome da imagem','title',p.title??p.alt??'');
  thumb(c,p.assetPath,p.alt??'Prévia da imagem');
  let imageWidth=Number(p.imageWidth)||0,imageHeight=Number(p.imageHeight)||0,sizeBytes=Number(p.sizeBytes)||0;
  const technical=node('small','Resolução · '+(imageWidth&&imageHeight?imageWidth+' × '+imageHeight+' px':'lendo arquivo…')+' · Tamanho · '+formatBytes(sizeBytes),{class:'nr-media-technical'});c.append(technical);
  const preview=c.querySelector('.nr-thumb'),updateTechnical=()=>{if(preview?.naturalWidth&&preview?.naturalHeight){imageWidth=imageWidth||preview.naturalWidth;imageHeight=imageHeight||preview.naturalHeight;technical.textContent='Resolução · '+imageWidth+' × '+imageHeight+' px · Tamanho · '+formatBytes(sizeBytes);}};
  if(preview){preview.addEventListener('load',updateTechnical,{once:true});preview.addEventListener('error',()=>{technical.textContent='Resolução · indisponível · Tamanho · '+formatBytes(sizeBytes);},{once:true});if(preview.complete)updateTechnical();
   if(!sizeBytes&&String(p.assetPath||'').startsWith('/'))fetch(p.assetPath,{method:'HEAD',credentials:'same-origin'}).then(response=>{const bytes=Number(response.headers.get('content-length'));if(response.ok&&bytes>0){sizeBytes=bytes;updateTechnical();}}).catch(()=>{});}
  const [gameRecords,org]=await Promise.all([fetchGames(),fetchOrganization()]);
  const selectedGame=p.gameSlug??(record?.gameSlugs??[])[0]??'';
  const assetType=field(f,'Tipo de mídia','assetType',p.assetType??'game-art','select',
   [['game-art','Arte ou captura de jogo'],['console-photo','Foto de console'],['console-logo','Logo de console'],['console-edition','Edição de console'],['profile-portrait','Retrato editorial'],['other','Outra mídia']]);
  const originKind=field(f,'Origem comprovada da imagem','originKind',p.originKind??'unknown','select',
   [['unknown','Não informada'],['press-material','Material oficial para imprensa'],['own-gameplay','Captura própria de gameplay'],['other','Outra origem']]);
  const consoleRecord=field(f,'Console da imagem','consoleSlug',p.consoleSlug??'','select',
   [['','Sem console'],...org.platforms.filter(r=>r.state!=='archived').map(r=>[r.slug,r.payload.title])]);
  const edition=field(f,'Identificador da edição (opcional)','editionSlug',p.editionSlug??'');
  const game=field(f,'Jogo da imagem','gameSlug',selectedGame,'select',
    [['','Sem jogo associado'],...imageGameOptions(gameRecords,selectedGame)]);
  f.append(node('p','Jogos em rascunho podem receber imagens sem serem publicados no portal.',{class:'nr-field-help'}));
  const company=field(f,'Empresa da imagem','companySlug',p.companySlug||gameCatalog.get(game.value)?.payload?.companySlug||'','select',
    [['','Sem empresa vinculada'],...[...companyNames].map(([id,name])=>[id,name])]);
  game.onchange=()=>{const linked=gameCatalog.get(game.value)?.payload?.companySlug;company.value=linked||'';};
  const platform=field(f,'Plataforma da imagem','platformSlug',p.platformSlug??'','select',
   [['','Plataforma não informada'],...org.platforms.filter(r=>r.state==='published').map(r=>[r.slug,r.payload.title])]);
  f.append(node('p','A empresa pode ser vinculada aqui ou no cadastro do jogo. Use uma imagem por plataforma quando as versões forem diferentes.'));
  const path=field(f,'Arquivo no CMS','path',p.assetPath??'');path.readOnly=true;
  const url=field(f,'URL original da imagem','url',p.sourceUrl??'','url');
  const credit=field(f,'Crédito','credit',p.credit??'');
  const alt=field(f,'Texto alternativo','alt',p.alt??'');
  const policies=(await request('records?kind=settings')).filter(r=>r.slug.startsWith('rights-')&&r.state==='published');
  const policy=field(f,'Autorização registrada','policy',p.policyId??'','select',
    [['','Autorização individual'],...policies.map(r=>[r.slug.slice(7),r.payload.holder+' · '+r.slug.slice(7)])]);
  const holder=field(f,'Titular da imagem','holder',p.holder??'');
  const promotional=field(f,'Material promocional','promotional','','checkbox');promotional.checked=!!p.promotional;
  const usagePolicy=field(f,'Política de uso do material promocional','usagePolicy',p.usagePolicy??'','textarea');
  const license=field(f,'Licença individual / condições','license',p.license??'');
  const proof=field(f,'Comprovante individual','proof',p.proof??'');
  const verified=field(f,'Conferi a autorização e as restrições desta imagem','verified','','checkbox');verified.checked=!!p.verified;
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativa'],['archived','Arquivada']]);
  const actions=node('div',null,{class:'nr-actions nr-media-actions'});f.append(actions);
  actions.append(node('button','Salvar imagem',{type:'submit'}));
  if(record&&['admin','publisher'].includes(role))actions.append(button('Excluir definitivamente',async()=>{
   if(await GSDialog.input('A imagem será excluída se não estiver vinculada. Digite '+record.slug+' para confirmar.')!==record.slug)return;
   await request('delete-media',{slug:record.slug,revision:record.revision,confirm:record.slug});
   await show('Mídia');status('Imagem excluída definitivamente.');
  }));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   const slugify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90).replace(/-$/,'');
   const identifier=id.value.trim()||[game.value,slugify(title.value)||'imagem',crypto.randomUUID().slice(0,8)].filter(Boolean).join('-').slice(0,120).replace(/-$/,'');
   await request('record',{kind:'media',slug:identifier,payload:{...p,title:title.value.trim(),assetType:assetType.value,originKind:originKind.value,consoleSlug:consoleRecord.value,editionSlug:edition.value.trim(),gameSlug:game.value,gameSlugs:[...new Set([game.value,...(record?.gameSlugs??[]).filter(g=>g!==selectedGame)].filter(Boolean))],companySlug:company.value,platformSlug:platform.value,assetPath:path.value,sourceUrl:url.value,credit:credit.value,alt:alt.value,
     holder:holder.value||undefined,promotional:promotional.checked,usagePolicy:usagePolicy.value,policyId:policy.value,license:license.value,proof:proof.value,verified:verified.checked,
     ...(imageWidth&&imageHeight?{imageWidth,imageHeight}:{}),...(sizeBytes?{sizeBytes}:{})},state:state.value,revision:record?.revision??0});
   await show('Mídia');status('Imagem salva.');
  });};actions.append(button('Voltar',()=>show('Mídia')));c.append(f);
 }
 async function profileForm(record=null) {
  const c=content(record?'Editar integrante':'Novo integrante'),f=node('form',null),p=record?.payload??{};
  const key=field(f,'Identificador','slug',record?.slug??'');if(record)key.readOnly=true;
  const title=field(f,'Nome editorial','title',p.title??'');
  const specialty=field(f,'Especialidade','specialty',p.specialty??'');
  const description=field(f,'Descrição','description',p.description??'','textarea');
  const uploadedPortraits=(await fetchMedia()).filter(r=>r.state==='published'&&r.payload?.assetType==='profile-portrait'&&r.imageRightsVerified);
  const portraitChoices=[['','Sem retrato'],...['maya-apex','caio-punho','luna-rune','nico-pixel','iris-quest','theo-tatico','racing','fighting','rpg','retro','adventure','strategy'].map(k=>['/assets/next-level/media/critic-'+k+'.webp',k]),...uploadedPortraits.map(r=>[r.payload.assetPath,r.payload.title||r.slug])];
  if(p.portrait&&!portraitChoices.some(([value])=>value===p.portrait))portraitChoices.push([p.portrait,'Retrato atual']);
  const portrait=field(f,'Retrato','portrait',p.portrait??'','select',portraitChoices);
  const portraitPreview=node('div',null,{class:'nr-profile-portrait-preview'}),updatePortraitPreview=()=>{portraitPreview.replaceChildren();thumb(portraitPreview,portrait.value,'Prévia do retrato selecionado');};
  updatePortraitPreview();portrait.addEventListener('change',updatePortraitPreview);f.append(portraitPreview);
  f.append(node('p','Para usar outra arte, envie-a em Outras mídias como “Retrato editorial”, registre crédito e comprovação, e publique o cadastro. Ela aparecerá aqui para seleção.',{class:'nr-field-help'}));
  const readLocales=recordTranslations(f,p.localizations??{},['title','specialty','description']);
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Publicado'],['archived','Arquivado']]);
  f.append(node('button','Salvar integrante',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'profile',slug:key.value,revision:record?.revision??0,state:state.value,
    payload:{...p,title:title.value,specialty:specialty.value,description:description.value,portrait:portrait.value,specialties:[specialty.value],localizations:readLocales()}});
   await show('Equipe');status('Integrante salvo.');
  });};c.append(f,button('Voltar',()=>show('Equipe')));
 }
 async function structuredForm(kind,record=null,seed={}){
  const p=record?.payload??seed,c=content(record?'Editar registro':'Novo registro'),f=node('form',null);

  const key=field(f,'Identificador','slug',record?.slug??(kind==='settings'?'editorial':kind==='curation'?'home':''));if(record)key.readOnly=true;
  const fields={};
  const schemas={
   event:[['title','Nome'],['startsAt','Início com fuso ISO, ex. 2027-01-10T12:00:00-03:00'],['url','Página oficial','url'],['description','Descrição','textarea']],
   release:[['title','Jogo'],['date','Data','date'],['gameSlug','Identificador do jogo'],['articleSlug','Matéria relacionada'],['imageMedia','Identificador da imagem'],['status','Estado','select',[['confirmed','Confirmado'],['rumor','Rumor']]]],
   game:[['title','Nome'],['description','Descrição','textarea']],
   curation:[['slugs','Identificadores das matérias na ordem desejada']],
   settings:[['paused','Pausar worker','checkbox'],['autoDraft','Gerar rascunhos automaticamente','checkbox'],['maxDailyTopics','Limite diário de pautas','number'],['priorities','Prioridades'],['allowedSources','Fontes permitidas'],['blockedSources','Fontes bloqueadas']],
   institutional:[['title','Título'],['summary','Resumo','textarea']]
  };
  const arrays=new Set(['slugs','priorities','allowedSources','blockedSources']);
  for(const [k,label,type='text',options=[]] of schemas[kind]??[]){
   const value=arrays.has(k)?(p[k]??[]).join(', '):p[k]??'';
   fields[k]=field(f,label+(arrays.has(k)?' (separados por vírgula)':''),k,value,type,options);
   if(type==='checkbox')fields[k].checked=!!p[k];
  }
  let sectionsJson=null,localizationsJson=null;
  if(kind==='institutional'){
   sectionsJson=field(f,'Seções em português (JSON)','sectionsJson',JSON.stringify(p.sections??[],null,2),'textarea');
   sectionsJson.className='nr-json';sectionsJson.parentElement.append(node('small','Cada seção usa heading, paragraphs e items. O conteúdo é texto, sem HTML.'));
   localizationsJson=field(f,'Traduções em inglês e espanhol (JSON)','localizationsJson',JSON.stringify(p.localizations??{},null,2),'textarea');
   localizationsJson.className='nr-json';localizationsJson.parentElement.append(node('small','Para publicar, inclua localizations.en e localizations.es com title, summary e sections equivalentes.'));
  }
  const sectionTitleFields={};
  if(kind==='curation'){
   const sectionTitles=p.sectionTitles??{};
   for(const [key,label,fallback] of [['news','Últimas notícias','Últimas Notícias'],['launches','Lançamentos','Lançamentos'],['reviews','Reviews em destaque','Reviews em Destaque'],['analysis','Análises','Análises'],['retro','Retro','Retro'],['hardware','Hardware','Hardware'],['guides','Guias','Guias'],['platforms','Plataformas','Plataformas'],['events','Eventos','Próximos eventos']]){
    let value=sectionTitles[key]??fallback;
    if(key==='analysis'&&value.trim().toLocaleLowerCase('pt-BR')==='análises em destaque')value='Análises';
    if(key==='guides'&&value.trim().toLocaleLowerCase('pt-BR')==='guias em destaque')value='Guias';
    sectionTitleFields[key]=field(f,'Título da seção · '+label,'sectionTitle-'+key,value);
   }
  }
  let cover=null,company=null;
  if(kind==='game'){
   const org=await fetchOrganization();
   company=field(f,'Empresa responsável pelo jogo','companySlug',p.companySlug??'','select',
    [['','Empresa não informada'],...org.companies.filter(r=>r.state==='published'&&r.payload.category==='company').map(r=>[r.slug,r.payload.name])]);
   const [media]=await Promise.all([fetchMedia(),fetchGames(),fetchOrganization()]);
   f.append(node('p','Escolha uma capa já autorizada na biblioteca de mídia.'),node('p','Capa do jogo · disponível também nas matérias vinculadas a este jogo.'));
   cover=picker(f,media,p.imageMedia??'');
   const syncGame=()=>cover.setGame(key.value.trim());
   syncGame();if(!record)key.addEventListener('input',syncGame);
  }
  let logo=null;
  if(kind==='console'){
   const media=await fetchMedia();
   logo=field(f,'Logo do console','logoMedia',p.logoMedia??'','select',
    [['','Logo do catálogo, quando disponível'],...media.filter(r=>r.state==='published'&&r.payload.verified&&r.payload.proof&&r.payload.license&&r.payload.assetType==='console-logo'&&(!r.payload.consoleSlug||r.payload.consoleSlug===record?.slug)).map(r=>[r.slug,imageName(r)])]);
  }
  const platforms=kind==='release'?field(f,'Plataformas (separadas por vírgula)','platforms',(p.platforms??[]).join(', ')):null;
  let readPlatforms=null;
  if(kind==='game'){
   const group=node('details',null,{class:'nr-platform-links'}),grid=node('div',null,{class:'nr-platform-grid'}),summary=node('summary','Plataformas do jogo');
   group.append(summary,node('p','Selecione as plataformas confirmadas para este jogo.'),grid);
   const choices=[];
   const names=new Set((p.platforms??[]).map(v=>String(v).toLowerCase()));
   for(const [id,name] of [...platformNames].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'))){
    const label=node('label',null),input=node('input',null,{type:'checkbox'});
    input.checked=(p.platformSlugs??[]).includes(id)||names.has(name.toLowerCase())||names.has(id.toLowerCase());
    label.append(input,node('span',name));grid.append(label);choices.push({id,name,input});
   }
   const legacy=(p.platforms??[]).filter(v=>!choices.some(c=>c.name.toLowerCase()===String(v).toLowerCase()||c.id.toLowerCase()===String(v).toLowerCase()));
   if(legacy.length)group.append(node('p','Nomes anteriores preservados: '+legacy.join(', ')));
   const update=()=>{summary.textContent='Plataformas do jogo · '+choices.filter(v=>v.input.checked).length+' selecionadas';};
   grid.addEventListener('change',update);update();f.append(group);
   readPlatforms=()=>({platformSlugs:choices.filter(v=>v.input.checked).map(v=>v.id),
    platforms:[...choices.filter(v=>v.input.checked).map(v=>v.name),...legacy]});
  }
  const readLocales=['event','release','game'].includes(kind)?recordTranslations(f,p.localizations??{},kind==='release'?['title']:['title','description']):null;
  const state=field(f,'Estado do cadastro','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativo / publicado'],['archived','Arquivado']]);
  f.append(node('button','Salvar registro',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   const payload={...p};
   for(const [k,v] of Object.entries(fields))payload[k]=arrays.has(k)?v.value.split(',').map(x=>x.trim()).filter(Boolean):v.type==='checkbox'?v.checked:v.type==='number'?Number(v.value):v.value;
   if(kind==='curation')payload.sectionTitles=Object.fromEntries(Object.entries(sectionTitleFields).map(([key,input])=>[key,input.value.trim()]));
   if(kind==='institutional'){
    try{payload.sections=JSON.parse(sectionsJson.value);payload.localizations=JSON.parse(localizationsJson.value);}
    catch{throw Error('Confira o JSON das seções e das traduções.');}
   }
   if(platforms)payload.platforms=platforms.value.split(',').map(x=>x.trim()).filter(Boolean);
   if(readPlatforms)Object.assign(payload,readPlatforms());
   if(cover)payload.imageMedia=cover.value;
   if(company)payload.companySlug=company.value;
   if(readLocales)payload.localizations=readLocales();
   await request('record',{kind,slug:key.value,payload,state:state.value,revision:record?.revision??0});await show(current);status('Registro salvo.');
  });};c.append(f,button('Voltar',()=>show(current)));
 }
 function recordForm(kind,record=null,seed={}) {
  if(['event','release','game','curation','settings','institutional'].includes(kind))return structuredForm(kind,record,seed);
  if(kind==='source')return sourceForm(record,seed);
  if(kind==='translation')return translationForm(record);
  if(kind==='media')return mediaForm(record,seed);
  if(kind==='console')return consoleForm(record);
  if(kind==='profile')return profileForm(record);
  const c=content('Registro · '+kind),form=node('form',null);
  const key=field(form,'Identificador','slug',record?.slug??'');if(record)key.readOnly=true;
  if(kind==='media')form.append(node('p','Informe sourceUrl e policyId para vincular uma autorização ativa. Para autorização individual, registre a prova e o crédito no JSON e marque verified somente após conferir.'));
  const data=field(form,'Dados do registro (JSON)','payload',JSON.stringify(record?.payload??{...examples[kind],...(current==='Empresas'?{category:'company',kind:'primary',enabled:false}:{}),...seed},null,2),'textarea');data.className='nr-json';
  const state=field(form,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativo / publicado'],['archived','Arquivado']]);
  form.append(node('button','Salvar',{type:'submit'}));form.onsubmit=e=>{e.preventDefault();run(async()=>{await request('record',{kind,slug:key.value,payload:JSON.parse(data.value),state:state.value,revision:record?.revision??0});await show(current);status('Registro salvo.');});};
  c.append(form,button('Voltar',()=>show(current)));
 }
 async function commercePage(c){
  const records=(await fetchRecords('settings')).filter(r=>/^(offer-|video-rights-)/.test(r.slug));
  const report=await request('commerce-report?days=30');
  c.append(node('p','Cadastre ofertas e permissões de vídeo antes de inserir blocos. A publicação exige registros verificados.'));
  const stats=node('section',null);stats.append(node('h2','Cliques e receitas atribuídas · 30 dias'));
  for(const r of report.totals)stats.append(node('p',r.offer_slug+' · '+r.clicks+' cliques · '+r.conversions+' conversões · '+r.revenue+' '+(r.currency||'')));
  if(!report.totals.length)stats.append(node('p','Nenhum clique registrado no período.'));
  if(!report.enabled)stats.append(node('p','Coleta de cliques desativada no servidor.'));
  if(['admin','publisher'].includes(role)){
   const recent=node('details',null);recent.append(node('summary','Últimos cliques e IDs para conciliação'));
   for(const r of report.recent)recent.append(node('p',r.click_id+' · '+r.offer_slug+' · '+(r.converted_at?'Conciliado':'Pendente')));
   stats.append(recent);
  }
  c.append(stats);
  if(['admin','publisher'].includes(role)){
   const conversion=node('form',null);conversion.append(node('h2','Registrar conversão comprovada'));
   const id=field(conversion,'ID do clique','clickId',''),amount=field(conversion,'Comissão','amount','','number'),
    currency=field(conversion,'Moeda','currency','BRL','select',[['BRL','BRL'],['USD','USD'],['EUR','EUR']]),
    proof=field(conversion,'Referência do comprovante','evidence','','textarea');
   conversion.append(node('button','Registrar',{type:'submit'}));
   conversion.onsubmit=e=>{e.preventDefault();run(async()=>{await request('commerce-conversion',{clickId:id.value,amount:Number(amount.value),currency:currency.value,evidence:proof.value});await show('Comércio editorial');});};
   c.append(conversion);
  }
  function formFor(kind,record=null){
   const f=node('form',null,{class:'nr-item'}),p=record?.payload??{};
   f.append(node('h3',kind==='offer'?'Oferta':'Permissão de vídeo'));
   const key=field(f,'Identificador','key',record?.slug.replace(/^(offer-|video-rights-)/,'')??'');key.readOnly=!!record;
   const spec=kind==='offer'?[['title','Edição / produto'],['store','Loja'],['url','URL de compra'],['price','Preço','number'],
    ['currency','Moeda','select',[['BRL','BRL'],['USD','USD'],['EUR','EUR']]],['checkedAt','Data da consulta ISO'],['expiresAt','Validade ISO (opcional)'],
    ['evidence','Fonte do preço e condições','textarea'],['clickParam','Parâmetro de atribuição (opcional)']]:
    [['url','URL original'],['channel','Canal'],['holder','Titular'],['evidence','Prova de autorização','textarea'],['conditions','Condições de incorporação','textarea']];
   const fields={};
   for(const [k,label,type,opts] of spec)fields[k]=field(f,label,k,p[k]??(k==='currency'?'BRL':''),type||'text',opts);
   const state=field(f,'Estado do cadastro','state',record?.state??'draft','select',
    [['draft','Rascunho'],['published','Ativo'],['archived','Arquivado']]);
   const flags={};
   for(const k of kind==='offer'?['enabled','affiliate']:['humanVerified','embedAllowed']){
    const label=node('label',k),v=node('input',null,{type:'checkbox'});v.checked=p[k]===true;label.append(v);f.append(label);flags[k]=v;
   }
   f.append(node('button','Salvar cadastro',{type:'submit'}));
   f.onsubmit=e=>{e.preventDefault();run(async()=>{
    const slug=(kind==='offer'?'offer-':'video-rights-')+key.value.trim();
    const payload=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,k==='price'?Number(v.value):v.value.trim()]));
    for(const [k,v] of Object.entries(flags))payload[k]=v.checked;
    await request('record',{kind:'settings',slug,payload,revision:record?.revision??0,state:state.value});await show('Comércio editorial');
   });};c.append(f);
  }
  if(!['admin','publisher'].includes(role))return;
  for(const r of records){const details=node('details',null);details.append(node('summary',r.payload.title||r.payload.channel||r.slug));c.append(details);
   const before=c.lastChild;formFor(r.slug.startsWith('offer-')?'offer':'video',r);details.append(c.lastChild);}
  if(['admin','publisher','editor'].includes(role)){formFor('offer');formFor('video');}
 }
 async function articleForm(key=null) {
  const previousView=el('nr-content').firstElementChild;
  const a=key?await request('article?key='+encodeURIComponent(key)):null;
  if(previousView!==el('nr-content').firstElementChild)return;
  const c=content(a?'Editar matéria':'Nova matéria'),form=node('form',null);
  if(a)form.append(node('p','Criada em '+formatCreated(a.created_at)));
  const slug=field(form,'Slug','slug',a?.slug??'');if(a)slug.readOnly=true;
  const title=field(form,'Título','title',a?.title??'');
  const summary=field(form,'Resumo','summary',a?.summary??'','textarea');
  const body=field(form,'Texto (parágrafos separados por linha)','body',a?.body??'','textarea');body.className='nr-body';
  const translationBox=node('fieldset',null);
  translationBox.append(node('legend','Versões em inglês e espanhol'),
   node('p','Escreva as versões manualmente. Marque como pronta para incluí-la na revisão e publicação da matéria. Se o original mudar, confirme novamente a tradução.'));
  form.append(translationBox);
  const existing=a?await request('article-localizations?key='+encodeURIComponent(a.slug)):{};
  const translations={};
  for(const [lang,label] of [['en','English'],['es','Español']]){
   const t=existing[lang]??{},group=node('details',null);group.append(node('summary',label));translationBox.append(group);
   const translatedTitle=field(group,'Título traduzido','title',t.title??'');
   const translatedSummary=field(group,'Resumo traduzido','summary',t.summary??'','textarea');
   const translatedBody=field(group,'Texto traduzido','body',t.body??'','textarea');translatedBody.className='nr-body';
   const ready=field(group,'Pronta para revisão e publicação','ready','','checkbox');ready.checked=t.state==='ready'&&!t.stale;
   if(t.stale)group.append(node('p','O original mudou. Confira a tradução antes de marcá-la como pronta.'));
   const confirmSource=field(group,'Conferi a tradução com o original atual','confirmSource','','checkbox');
   translations[lang]=()=>({title:translatedTitle.value,summary:translatedSummary.value,body:translatedBody.value,
    state:ready.checked?'ready':'draft',...(t.sourceHash?{sourceHash:t.sourceHash}:{}),confirmSource:confirmSource.checked});
  }
  function readTranslations(){
   return Object.fromEntries(Object.entries(translations).map(([lang,read])=>[lang,read()]).filter(([,t])=>t.title||t.summary||t.body||t.state==='ready'));
  }
  const type=field(form,'Tipo','type',a?.type??'news','select',types);
  const fact=field(form,'Estado da informação','fact',a?.factState??'investigating','select',facts);
  const [games,consoleRecords]=await Promise.all([fetchGames(),fetchRecords('console')]);
  let selectedGame=games.find(r=>r.slug===a?.metadata?.game||r.payload.title===a?.metadata?.game)?.slug??'';
  const gameLink=field(form,'Jogo relacionado','gameLink',selectedGame,'select',
   [['','Sem jogo'],...games.filter(r=>r.state!=='archived').map(r=>[r.slug,r.payload.title+(r.state==='draft'?' · rascunho':'')])]);
  const consoleLink=field(form,'Console relacionado','consoleLink',a?.metadata?.console??'','select',
   [['','Nenhum'],...consoleRecords.filter(r=>r.state==='published').map(r=>[r.slug,r.payload.title])]);
  const coverBox=node('fieldset',null,{class:'nr-article-cover'});
  if(a?.imageRightsPending)coverBox.append(node('p','Atenção: autorização da imagem pendente. A publicação permanece bloqueada.'));
  coverBox.append(node('legend','Capa da matéria'),
   node('p','Usada nos cards e como imagem de abertura. Sem capa definida, a primeira imagem vinculada será usada nos cards.'));form.append(coverBox);
  const mediaBox=node('fieldset',null), mediaList=node('div',null);
  mediaBox.append(node('legend','Imagens da matéria'));
  const layout=field(mediaBox,'Exibição','mediaLayout',(a?.slug==='factorio-automacao'&&a?.metadata?.mediaLayout==='inline'&&(a?.metadata?.mediaItems??[]).map(v=>v.media).join(',')==='collection-factorio-14,collection-factorio-19,collection-factorio-21'?'gallery':a?.metadata?.mediaLayout??'auto'),'select',
   [['auto','Automática por tipo'],['cover','Somente capa'],['gallery','Carrossel'],['inline','Ao longo do texto']]);
  mediaBox.append(mediaList);form.append(mediaBox);
  if(a?.metadata?.mediaCandidates?.length){
   const candidates=node('div',null,{class:'nr-refresh-candidates'});candidates.append(node('p','Imagens candidatas encontradas. Links externos podem não ter sido salvos na biblioteca. Direitos pendentes precisam ser conferidos antes da publicação.'));
   for(const item of a.metadata.mediaCandidates){const resolution=item.width&&item.height?' · '+item.width+' × '+item.height+' px':' · resolução não informada';
    const row=node('div',null,{class:'nr-refresh-candidate'});
    if(item.assetPath){const preview=node('img',null,{src:item.assetPath,alt:item.alt||'',loading:'lazy'});row.append(preview);}
    const link=node('a',(item.alt||item.url)+resolution+' · '+(item.rights==='verified'?'autorização verificada':'direitos pendentes'),{href:item.url,target:'_blank',rel:'noopener noreferrer'});row.append(link);candidates.append(row);}
   mediaBox.append(candidates);
  }
  const rows=[];let studio=null,readTags=()=>({platformSlugs:[]}),articlePlatformIds=()=>{const ids=readTags().platformSlugs;return ids.length?ids:(consoleLink.value?[consoleLink.value]:[]);};
  const [available,,settings,articleList]=await Promise.all([fetchMedia(),fetchOrganization(),fetchRecords('settings'),request('articles')]);

  const cover=picker(coverBox,available,a?.metadata?.media??'');cover.setGame(selectedGame);

  function addImage(item={}) {
   if(rows.length>=12)return;
   const box=node('div',null,{class:'nr-item'});mediaList.append(box);
   const select=picker(box,available,item.media??'');select.setGame(selectedGame,games.find(g=>g.slug===selectedGame)?.payload.imageMedia);select.setPlatformFilter(articlePlatformIds);select.enforcePlatformFilter(true);
   const after=field(box,'Posição no texto','after',item.after==null?'':item.after+1,'select',
    [['','Distribuição automática'],...(body.value.split('\n').filter(Boolean).map((p,i)=>[String(i+1),(i+1)+' · '+p.slice(0,65)]))]);
   const caption=field(box,'Legenda nesta matéria (opcional)','caption',item.caption??'');
   const alt=field(box,'Texto alternativo nesta matéria (opcional)','imageAlt',item.alt??'');
   caption.maxLength=500;alt.maxLength=220;
   const credit=node('small','Crédito e licença são mantidos no cadastro da mídia.');box.append(credit);
   const row={box,select,after,caption,alt};rows.push(row);
   box.append(button('Remover',async()=>{rows.splice(rows.indexOf(row),1);box.remove();studio?.refresh();}));
   studio?.refresh();
  }
  const initial=a?.metadata?.mediaItems??[];
  if(initial.length)initial.forEach(addImage);
  if(a?.metadata?.media&&!initial.some(v=>v.media===a.metadata.media))addImage({media:a.metadata.media});
  const addMedia=button('Adicionar imagem',async()=>addImage());mediaBox.append(addMedia);
  if(window.GSRichEditor)studio=window.GSRichEditor.mount({body,title,summary,layout,rows,available,mediaBox,game:selectedGame,
   initial:a?.metadata?.document??null,type,cover,games,
   offers:settings.filter(r=>r.state==='published'&&r.slug.startsWith('offer-')).map(r=>({...r,slug:r.slug.slice(6)})),
   videos:settings.filter(r=>r.state==='published'&&r.slug.startsWith('video-rights-')).map(r=>({...r,slug:r.slug.slice(13)})),
   articles:articleList.filter(r=>r.state==='published'&&r.slug!==key),consoleId:consoleLink.value,canLink:['admin','publisher'].includes(role),
   linkMedia:async(record,game)=>{
    const p=record.payload,links=[...new Set([...imageGames(record),game])];
    await request('record',{kind:'media',slug:record.slug,payload:{...p,gameSlugs:links},revision:record.revision,state:record.state});
    record.payload={...p,gameSlugs:links};record.gameSlugs=links;record.revision++;
   }});
  else body.parentElement.hidden=false;
  if(studio){
   mediaList.hidden=true;addMedia.hidden=true;
   const settings=node('details',null,{class:'nr-editor-section'});
   settings.append(node('summary','Exibição das imagens'));mediaBox.replaceWith(settings);settings.append(mediaBox);
  }

  const calendarBox=node('fieldset',null),calendarList=node('div',null,{class:'nr-repeat-list'}),releaseRows=[];
  calendarBox.append(node('legend','Calendário de lançamentos'),node('p','Os lançamentos aparecem no calendário após a publicação da matéria.'),calendarList);
  form.append(calendarBox);
  function addRelease(item={}){
   if(releaseRows.length>=20)return;
   const box=node('section',null,{class:'nr-release-card'}),head=node('div',null,{class:'nr-repeat-heading'}),
    grid=node('div',null,{class:'nr-field-grid'});
   head.append(node('h3',item.title||'Novo lançamento'));box.append(head,grid);calendarList.append(box);
   const key=field(grid,'Identificador do jogo / edição','releaseKey',item.key??'');
   const title=field(grid,'Nome do lançamento','releaseTitle',item.title??'');
   const date=field(grid,'Data de lançamento','releaseDate',item.date??'','date');
    const region=field(grid,'Região (opcional)','releaseRegion',item.region??'');
   const state=field(grid,'Estado','releaseStatus',item.status??'confirmed','select',[['confirmed','Confirmado'],['rumor','Rumor']]);
   const platforms=field(grid,'Plataformas (separadas por vírgula)','releasePlatforms',(item.platforms??[]).join(', '));
   const source=field(grid,'Fonte oficial ou evidência (HTTPS)','releaseSource',item.sourceUrl??'','url');
   const gameSlug=field(grid,'Identificador do jogo no catálogo (opcional)','releaseGame',item.gameSlug??'');
   const row={key,title,date,region,state,platforms,source,gameSlug};releaseRows.push(row);
   title.addEventListener('input',()=>{head.querySelector('h3').textContent=title.value||'Novo lançamento';});
   head.append(button('Remover lançamento',async()=>{releaseRows.splice(releaseRows.indexOf(row),1);box.remove();}));
  }
  const savedReleases=a?.metadata?.releaseEvents??[];
  if(!savedReleases.length&&a?.recoveredReleaseEvents?.length)calendarBox.append(node('p','Datas recuperadas da matéria publicada e suas fontes. Confira os vínculos antes de propor uma correção.'));
  for(const item of savedReleases.length?savedReleases:a?.recoveredReleaseEvents??[])addRelease(item);
  calendarBox.append(button('Vincular lançamento',async()=>addRelease()));
  const profiles=await request('records?kind=profile');
  const profileLink=field(form,'Integrante da equipe','profileLink',a?.metadata?.profile??'','select',
   [['','Sem integrante'],...profiles.filter(r=>r.state==='published'&&r.payload.active!==false).map(r=>[r.slug,r.payload.title])]);
  gameLink.onchange=()=>{selectedGame=gameLink.value;cover.setGame(selectedGame);rows.forEach(r=>r.select.setGame(selectedGame));studio?.setGame(selectedGame);};
  consoleLink.onchange=()=>{studio?.setConsole(consoleLink.value);cover.refreshPlatform();rows.forEach(row=>row.select.refreshPlatform());};
  const previous=a?.metadata??{};
  const metaBox=node('fieldset',null);metaBox.append(node('legend','Fontes e publicação'),
    node('p','Informe a origem e a evidência de cada afirmação. Fontes primárias ajudam a validar a publicação.'));
  form.append(metaBox);
  const sourceRows=repeatFields(metaBox,'Fontes',previous.sources,[
   ['name','Nome da fonte'],['url','URL HTTPS','url'],
   ['kind','Tipo','select',[['primary','Primária'],['secondary','Secundária'],['discovery','Descoberta'],['licensed','Licenciada']]],
   ['evidence','Evidência / trecho de referência','textarea'],['author','Autor'],['publishedOn','Data da fonte'],['checkedAt','Data da consulta']
  ]);
  const library=(await request('records?kind=source')).filter(r=>r.state==='published');
  const sourcePicker=node('div',null,{class:'nr-source-picker'});metaBox.append(sourcePicker);
  const sourceChoice=field(sourcePicker,'Adicionar fonte do cadastro','sourceChoice','','select',[['','Selecione'],...library.map(r=>[r.slug,r.payload.name])]);
  sourcePicker.append(button('Adicionar fonte cadastrada',async()=>{
   const entry=library.find(r=>r.slug===sourceChoice.value);if(!entry)throw Error('Selecione uma fonte.');
   sourceRows.add({name:entry.payload.name,url:entry.payload.url,kind:entry.payload.kind,evidence:''});
   sourceChoice.value='';
  }));
  readTags=await articleTags(metaBox,previous);
  cover.setPlatformFilter(articlePlatformIds);cover.enforcePlatformFilter(true);
  rows.forEach(row=>{row.select.setPlatformFilter(articlePlatformIds);row.select.enforcePlatformFilter(true);});
  metaBox.querySelectorAll('input[type="checkbox"]').forEach(check=>check.addEventListener('change',()=>{cover.refreshPlatform();rows.forEach(row=>row.select.refreshPlatform());}));
  const tags=field(metaBox,'Marcadores antigos (compatibilidade)','tags',(previous.tags??[]).join(', '));
  const related=field(metaBox,'Matérias relacionadas (identificadores separados por vírgula)','related',(previous.related??[]).join(', '));
  const score=field(metaBox,'Nota de review (0 a 10, opcional)','score',previous.score??'','number');score.min='0';score.max='10';score.step='0.1';
  const evaluation=field(metaBox,'Justificativa da nota','evaluation',previous.evaluation??'','textarea');
  const seoTitle=field(metaBox,'Título para busca (opcional)','seoTitle',previous.seoTitle??'');
  const seoDescription=field(metaBox,'Descrição para busca (opcional)','seoDescription',previous.seoDescription??'','textarea');
  const editorialDate=field(metaBox,'Data editorial original da fonte (opcional)','editorialDate',previous.editorialDate??'','date');
  const originUrl=field(metaBox,'URL da matéria original (opcional)','originUrl',previous.originUrl??'','url');
  if(previous.origin?.url){
   const info=node('div',null,{class:'nr-item'});
   info.append(node('a','Abrir origem identificada',{href:previous.origin.url,target:'_blank',rel:'noopener noreferrer'}),node('small',(previous.origin.basis==='declared'?'Origem registrada':previous.origin.basis==='inferred'?'Origem inferida da fonte datada':'Origem candidata · conferir')+(previous.origin.date?' · '+previous.origin.date:'')+' · '+previous.origin.urlHash.slice(0,12)));
   metaBox.append(info);
  }
  const correction=field(metaBox,'Nota de correção (opcional)','correction',previous.correction??'','textarea');
  const headline=field(metaBox,'Título de chamada (opcional)','headline',previous.headline??'');
  headline.maxLength=140;
  const coverFocus=field(metaBox,'Enquadramento da capa','coverFocus',previous.coverFocus??'center','select',[['center','Centro'],['top','Superior'],['bottom','Inferior'],['left','Esquerda'],['right','Direita']]);
  const specialFeature=field(metaBox,'Seção Especiais','specialFeature',String(previous.specialFeature??[...(previous.tags??[]),...(previous.tagSlugs??[])].some(t=>['especial','especiais','special'].includes(String(t).trim().toLowerCase()))),'select',[['true','Sim'],['false','Não']]);
  function readMetadata(){
   const split=f=>f.value.split(',').map(v=>v.trim()).filter(Boolean);
   return {...previous,headline:headline.value,coverFocus:coverFocus.value,specialFeature:specialFeature.value==='true',editorialDate:editorialDate.value,originUrl:originUrl.value.trim(),translations:readTranslations(),sources:sourceRows().filter(r=>r.name||r.url),...readTags(),tags:split(tags),related:split(related),
    score:score.value===''?null:Number(score.value),evaluation:evaluation.value,seoTitle:seoTitle.value,seoDescription:seoDescription.value,
    correction:correction.value,releaseRecoveryDismissed:previous.releaseRecoveryDismissed===true||(!releaseRows.length&&!!a?.recoveredReleaseEvents?.length),releaseEvents:releaseRows.map(r=>({key:r.key.value.trim(),title:r.title.value.trim(),date:r.date.value,region:r.region.value.trim(),status:r.state.value,
     platforms:r.platforms.value.split(',').map(v=>v.trim()).filter(Boolean),sourceUrl:r.source.value.trim(),gameSlug:r.gameSlug.value.trim()})),
    console:consoleLink.value,profile:profileLink.value,game:gameLink.value,media:cover.value||null,mediaLayout:layout.value,
    ...(studio?{document:studio.read().document}:{}),
    mediaItems:studio?.read().images.length?studio.read().items:rows.filter(r=>r.select.value).map(r=>({media:r.select.value,after:r.after.value===''?null:Number(r.after.value)-1,caption:r.caption.value,alt:r.alt.value}))};
  }
  function collapse(section,label){
   const details=node('details',null,{class:'nr-editor-section'});details.append(node('summary',label));
   section.replaceWith(details);details.append(section);
  }
  collapse(translationBox,'Traduções em inglês e espanhol');
  collapse(calendarBox,'Vincular lançamentos ao calendário');
  collapse(metaBox,'Fontes, SEO e informações editoriais');
  const save=node('button','Salvar rascunho',{type:'submit',form:'nr-article-form'});form.id='nr-article-form';save.dataset.variant='accent';
  const workflowActions=a?.workflow?.actions??[];
  const canSave=!a||workflowActions.includes('save')||workflowActions.includes('propose');
  if(!canSave){
   for(const field of form.querySelectorAll('input,textarea,select,button')){
    if(field.matches('textarea,input:not([type="checkbox"]):not([type="radio"])'))field.readOnly=true;
    else field.disabled=true;
   }
   for(const editor of form.querySelectorAll('[contenteditable="true"]'))editor.setAttribute('contenteditable','false');
  }
  if(a?.state==='published')save.querySelector('.ds-action__content').textContent='Propor correção';
  form.onsubmit=e=>{e.preventDefault();if(!canSave)return;run(async()=>{studio?.validate();const article={slug:slug.value,title:title.value,summary:summary.value,body:body.value,type:type.value,factState:fact.value,metadata:readMetadata()};
   if(a?.state==='published'){
    const reason=await GSDialog.input('Motivo da correção');if(!reason)return;
    await request('propose',{article,slug:slug.value,revision:a.revision,reason});status('Correção enviada para decisão.');return;
   }
   const result=await request(a?'edit':'create',{article,slug:slug.value,revision:a?.revision});await articleForm(result.slug);status('Rascunho salvo.');});};
  const previewBar=node('div',null,{class:'nr-page-preview-bar'});
  if(a){
   previewBar.append(node('a','Visualizar página completa',{class:'nr-page-preview-link',
    href:'/redacao/admin/preview/?slug='+encodeURIComponent(a.slug),target:'_blank',rel:'noopener'}),
    node('small','Abre em nova aba a última versão salva, com o layout do portal.'));
  } else previewBar.append(node('small','Salve o rascunho para visualizar a página completa.'));
  const footer=node('section',null,{class:'nr-form-footer'}),buttons=node('div',null,{class:'nr-actions'});
  footer.append(previewBar);
  if(a){
   footer.append(recordInfo(a.state,a.revision));
   if(a.workflow?.guidance)footer.append(node('p',a.workflow.guidance,{class:'nr-review-guidance'}));
   if(a.fastPublication&&!a.fastPublication.allowed)footer.append(node('p','Publicação direta pendente: '+a.fastPublication.reason,{class:'nr-review-guidance'}));
   if(a.review?.notes)footer.append(node('p','Parecer registrado: '+a.review.notes,{class:'nr-review-guidance'}));
   buttons.append(button('Histórico',async()=>{const hist=await request('history?key='+encodeURIComponent(a.slug));for(const v of hist){const row=node('div',null,{class:'nr-item'});row.append(recordInfo(v.snapshot?.state,v.revision));technical(row,v);c.append(row);}}));
   const actions=node('div',null,{class:'nr-actions'});
   const labels={submit:'Enviar à revisão',review:'Registrar parecer',return:'Devolver',approve:'Aprovar',publish:'Publicar',
    schedule:a.scheduled_at?'Reagendar':'Agendar',archive:'Despublicar',restore:'Restaurar como rascunho'};
   for(const action of workflowActions.filter(action=>labels[action])){
    const label=labels[action];
    actions.append(button(label,async()=>{
    let detail={};
    if(action==='review'){const notes=await GSDialog.input('Parecer editorial');if(!notes)return;detail={passed:await GSDialog.confirm('O conteúdo passou na revisão?'),notes};}
    if(action==='return'||action==='archive'){const reason=await GSDialog.input('Motivo');if(!reason)return;detail={reason};}
    if(action==='schedule'){const at=await GSDialog.input('Data e hora ISO com fuso, ex. 2027-01-10T12:00:00-03:00');if(!at)return;detail={at};}
    if((action==='approve'||action==='publish'||action==='restore')&&!await GSDialog.confirm(label+'?'))return;
    const payload={slug:a.slug,action,revision:a.revision,detail};
    try{await request('action',payload);}catch(e){
     if(e.code!=='SEPARATION'||role!=='admin')throw e;
     if(!await GSDialog.confirm('Autorizar exceção de responsável único? A justificativa ficará na auditoria.'))return;
     const reason=await GSDialog.input('Justificativa da exceção (mínimo 12 caracteres)');
     if(!reason||reason.trim().length<12)return;
     await request('action',{...payload,detail:{...detail,overrideReason:reason.trim()}});
    }
    await articleForm(a.slug);status('Ação registrada.');
    }));
   }
   buttons.append(...actions.children);
   if(a.fastPublication?.allowed)buttons.append(button('Publicar versão salva',async()=>{
    if(!await GSDialog.confirm('Publicar a última versão salva desta matéria?'))return;
    await request('action',{slug:a.slug,action:'fast-publish',revision:a.revision,detail:{}});await articleForm(a.slug);status('Matéria publicada.');
   }));
  }
  if(a&&workflowActions.includes('delete'))buttons.append(button('Excluir definitivamente',async()=>{
   if(await GSDialog.input('Exclusão permanente da matéria e do histórico. Digite o identificador '+a.slug+' para confirmar.')!==a.slug)return;
   await request('delete-article',{slug:a.slug,revision:a.revision,confirm:a.slug});await show('Matérias');status('Matéria excluída definitivamente.');
  }));
  if(canSave)buttons.prepend(save);buttons.append(button('Voltar',()=>show('Matérias')));footer.append(buttons);c.append(form,footer);
 }
 async function session(){const r=await fetch('/api/cms/auth/session');if(!r.ok)return;const data=await r.json();csrf=data.csrf;role=data.role;
  el('nr-login').hidden=true;el('nr-workspace').hidden=false;await show('Painel');}
 el('nr-login-form').onsubmit=e=>{e.preventDefault();run(async()=>{
  const f=new FormData(e.target),r=await fetch('/api/cms/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(f))});
  if(!r.ok)throw Error('Acesso negado ou temporariamente limitado.');e.target.reset();await session();
 });};
 run(session);
})();


