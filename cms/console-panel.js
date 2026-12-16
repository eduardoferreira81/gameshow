import { articleBlocks, formatMarker, parseVisualRows, serializeVisualRows, editorialTableLimits } from './article-format.mjs';
'use strict';
const byId=id=>document.getElementById(id);
const status=byId('panel-status'), login=byId('login'), editor=byId('editor'), record=byId('record');
const lookup=byId('lookup'), newEntry=byId('new-entry'), save=byId('save');
const sources=byId('sources'), sourceList=byId('source-list'), addSource=byId('add-source');
const media=byId('media'), addImage=byId('add-image'), technical=byId('technical'), addSpec=byId('add-spec');
let mediaOptions=[],article=null;
const confidenceLabels={official:'Oficial',estimate:'Estimativa','reverse-engineered':'Engenharia reversa',unconfirmed:'Não confirmado'};
const endpoint='/api/cms/auth/';
const types={home:'Mesa',handheld:'Portátil',hybrid:'Híbrido',microconsole:'Microconsole',special:'Especial'};
const states={draft:'Rascunho',in_review:'Em revisão',published:'Publicado',archived:'Arquivado'};
const faults={unauthenticated:'Sessão encerrada. Entre novamente.',invalid_credentials:'Usuário ou senha inválidos.',
  invalid_input:'Confira os campos obrigatórios.',not_found:'Ficha não encontrada.',
  forbidden:'Esta conta não tem permissão para esta ação.',conflict:'Revise a ficha: pode haver uma revisão mais recente, fonte duplicada ou limite atingido.',
  try_later:'Muitas tentativas. Aguarde um minuto.',temporarily_unavailable:'Painel temporariamente indisponível.'};
let identity=null, current=null, busy=false, sourceKey=null;
const sourceKinds={manufacturer:'Fabricante',archive:'Acervo',specialist:'Publicação especializada',community:'Comunidade'};
const sourceEvents={added:'Adicionada',replaced:'Corrigida',unlinked:'Desvinculada'};
function sourceForm(value=null){
 sourceKey=value?.slug??null;
 addSource.reset();
 if(value)for(const key of ['title','publisher','url','consultedOn','kind','locator']){
  addSource.elements.namedItem(key).value=value[key]??'';
 }
 byId('source-save').textContent=value?'Salvar correção':'Adicionar fonte';
 byId('source-form-title').textContent=value?'Corrigir fonte consultada':'Adicionar fonte consultada';
 byId('source-cancel').hidden=!value;
}
function recordAction(label,variant,run){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.className='ds-button ds-button--'+variant;
 b.addEventListener('click',run);return b;
}
function sourceCard(source,editable){
 const li=document.createElement('li'),title=document.createElement('strong'),meta=document.createElement('p');
 li.className='ve-record-card';title.textContent=source.title;
 meta.textContent=[sourceKinds[source.kind],source.publisher,source.locator,source.consultedOn.split('-').reverse().join('/')].filter(Boolean).join(' · ');
 li.append(title,meta);
 if(/^https:\/\//i.test(source.url)){
  const link=document.createElement('a');link.textContent=source.url;link.href=source.url;li.append(link);
 }
 if(editable){
  const actions=document.createElement('div');actions.className='ve-editor-actions';
  actions.append(recordAction('Editar fonte','secondary',()=>{
   if(!busy){sourceForm(source);addSource.elements.namedItem('title').focus();}
  }),recordAction('Desvincular fonte','danger',()=>{
   if(busy||!window.confirm('Desvincular esta fonte da ficha? O histórico será preservado.'))return;
   handle(async()=>{
    show(await consoleAction({action:'remove-citation',slug:current.slug,revision:current.revision,source:source.slug}));
    status.textContent='Fonte desvinculada. Histórico preservado.';
    addSource.elements.namedItem('title').focus();
   });
  }));
  li.append(actions);
 }
 return li;
}
const writable=()=>['editor','admin'].includes(identity?.role);
const reviewable=()=>['publisher','admin'].includes(identity?.role);
function option(select,value,label){
 const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);
}
function renderExtras(value,editable){
 media.hidden=!value;technical.hidden=!value;
 addImage.reset();addSpec.reset();specMode();
 const options=mediaOptions.filter(item=>item.maker===value?.manufacturerSlug);
 const images=addImage.elements.namedItem('asset');
 images.replaceChildren();option(images,'','Selecione uma imagem');
 for(const item of options)option(images,item.id,item.title+' · '+item.license);
 const image=value?.mainImage;
 addImage.hidden=!editable||Boolean(image)||!options.length;
 const card=byId('media-card');card.replaceChildren();card.hidden=!image;
 byId('media-empty').hidden=Boolean(image);
 if(image&&/^\/assets\/next-level\/media\/[a-z0-9-]+\.webp$/.test(image.path)){
  const img=document.createElement('img');img.src=image.path;img.alt=image.alt;
  img.width=image.width;img.height=image.height;img.className='ve-record-media';
  const caption=document.createElement('p');caption.textContent=image.credit+' · '+image.license;
  card.append(img,caption);
  if(/^https:\/\//i.test(image.source)){
   const credit=document.createElement('a');credit.href=image.source;credit.textContent='Consultar origem da imagem';card.append(credit);
  }
 }
 const specs=value?.technicalSpecs??[];
 byId('technical-empty').hidden=specs.length!==0;
 byId('technical-list').replaceChildren(...specs.map(row=>{
  const li=document.createElement('li');li.className='ve-record-card';
  const title=document.createElement('strong');title.textContent=row.label;
  const detail=document.createElement('p');detail.textContent=[row.model,row.text??Number(row.number).toLocaleString('pt-BR')+' '+row.unit,
   confidenceLabels[row.confidence],row.source].join(' · ');li.append(title,detail);return li;
 }));
 const refs=value?.citations??[];
 const select=addSpec.elements.namedItem('source');select.replaceChildren();option(select,'','Selecione uma fonte');
 for(const ref of refs)option(select,ref.slug,ref.title);
 byId('technical-need-source').hidden=!editable||Boolean(refs.length);
 addSpec.hidden=!editable||!refs.length;
}
function specMode(){
 const isNumber=addSpec.elements.namedItem('type').value==='number';
 const group=byId('numeric-spec');group.disabled=!isNumber;group.hidden=!isNumber;
 const text=addSpec.elements.namedItem('text');text.disabled=isNumber;text.closest('label').hidden=isNumber;
}
function loadOptions(config){
 mediaOptions=config.media??[];
 byId('desk-navigation').hidden=!config.articleDesk;
 const f=record.elements;
 for(const name of ['manufacturerSlug','generationSlug','kind'])f.namedItem(name).replaceChildren();
 option(f.namedItem('manufacturerSlug'),'','Selecione');
 option(f.namedItem('generationSlug'),'','Não definida');
 for(const row of config.manufacturers)option(f.namedItem('manufacturerSlug'),row.slug,row.label);
 for(const row of config.generations)option(f.namedItem('generationSlug'),row.slug,row.label);
 for(const kind of config.kinds)option(f.namedItem('kind'),kind,types[kind]??kind);
}
function show(value){
 const citations=value?.citations??(current?.slug===value?.slug?current?.citations:[])??[];
 const citationHistory=value?.citationHistory??(current?.slug===value?.slug?current?.citationHistory:[])??[];
 const isSame=current?.slug===value?.slug;
 const mainImage=value?.mainImage??(isSame?current?.mainImage:null)??null;
 const technicalSpecs=value?.technicalSpecs??(isSame?current?.technicalSpecs:[])??[];
 current=value?{...value,citations,citationHistory,mainImage,technicalSpecs}:null;record.hidden=false;
 sources.hidden=!value;
 const editSources=writable()&&value?.state==='draft';
 renderExtras(current,editSources);
 addSource.hidden=!editSources;
 sourceForm();
 sourceList.replaceChildren(...citations.map(c=>sourceCard(c,editSources)));
 byId('source-history').hidden=!citationHistory.length;
 byId('source-changes').replaceChildren(...citationHistory.map(change=>{
  const li=document.createElement('li');li.textContent='Revisão '+change.revision+' · '+sourceEvents[change.action]+
    ' · '+[change.previousTitle,change.nextTitle].filter(Boolean).join(' → ');return li;
 }));
 if(value&&!citations.length){
  const li=document.createElement('li');li.textContent='Nenhuma fonte cadastrada.';sourceList.append(li);
 }
 const f=record.elements;
 f.namedItem('slug').value=value?.slug??'';
 f.namedItem('slug').readOnly=Boolean(value);
 for(const key of ['name','manufacturerSlug','generationSlug','firstReleaseYear','summary','history'])f.namedItem(key).value=value?.[key]??'';
 f.namedItem('kind').value=value?.kind??'home';
 byId('record-state').textContent=value?states[value.state]+' · revisão '+value.revision:'Nova ficha, ainda não salva.';
 const editable=writable()&&(!value||value.state==='draft');
 byId('record-fields').disabled=!editable;
 save.hidden=!editable;
 for(const b of record.querySelectorAll('[data-intent]')){
  const action=b.dataset.intent;
  b.hidden=!(writable()&&action==='submit'&&value?.state==='draft' ||
    reviewable()&&(action==='publish'||action==='return')&&value?.state==='in_review' ||
    reviewable()&&action==='archive'&&value?.state==='published');
 }
}
let navigationRevision=null;
function clearNavigation(){
 navigationRevision=null;
 byId('navigation-form').hidden=true;
 byId('navigation-fields').replaceChildren();
 byId('navigation-history').hidden=true;
 byId('navigation-source').replaceChildren();
}
function signedOut(){
 clearNavigation();
 byId('navigation-desk').hidden=true;
 identity=null;current=null;article=null;articleListQuery={};articleListAfter=null;
 mediaRows=[];mediaNext=null;byId('article-media-upload').reset();byId('article-media-list').replaceChildren();byId('article-filter').reset();byId('article-category-create').reset();byId('article-tag-create').reset();byId('article-list').replaceChildren();showArticle(null);byId('article-form').hidden=true;editor.hidden=true;record.hidden=true;record.reset();lookup.reset();sources.hidden=true;renderExtras(null,false);addSource.reset();sourceList.replaceChildren();
 byId('record-state').textContent='';login.hidden=false;
}
async function request(url,body,withCsrf=false){
 const method=body===undefined?'GET':'POST';
 const headers=method==='GET'?{}:{'Content-Type':'application/json'};
 if(withCsrf)headers['X-CSRF-Token']=identity.csrf;
 const response=await fetch(url,{method,headers,credentials:'same-origin',cache:'no-store',
  ...(body===undefined?{}:{body:JSON.stringify(body)})});
 let data;
 try{data=await response.json();}catch{throw new Error(faults.temporarily_unavailable);}
 if(!response.ok){
  if(data.error==='unauthenticated')signedOut();
  throw new Error(faults[data.error]??'Ação não concluída.');
 }
 return data;
}
const mediaAction=data=>request('/api/cms/media',data,true);
let mediaRows=[],mediaNext=null;
const mediaState={private:'Privada',approved:'Aprovada',retired:'Retirada'};
function articleImageOptions(current){
 const select=byId('article-form').elements.namedItem('image');
 const rows=mediaRows.filter(row=>row.state!=='retired'||row.id===current);
 const missing=current&&!rows.some(row=>row.id===current);
 select.replaceChildren(new Option('Sem imagem',''),...rows.map(row=>new Option(row.alt+' · '+mediaState[row.state],row.id)));
 if(missing)select.add(new Option('Imagem vinculada',current));
 select.value=current??'';
}
async function refreshMedia(append=false){
 if(!identity?.media)return;
 const result=await mediaAction({action:'list',...(append?{after:mediaNext}:{})});
 mediaRows=append?[...mediaRows,...result.rows]:result.rows;
 mediaNext=result.next;
 const list=byId('article-media-list');
 list.replaceChildren(...mediaRows.map(row=>{
  const li=document.createElement('li');li.className='ve-record-card';
  const title=document.createElement('p');title.textContent=row.alt+' · '+mediaState[row.state];
  const link=document.createElement('a');link.href='/api/cms/media/'+row.id+'/full.webp';link.textContent='Visualizar imagem privada';
  li.append(title,link);
  if(reviewable()&&row.state==='private')li.append(recordAction('Aprovar imagem','secondary',
    ()=>handle(async()=>{await mediaAction({action:'approve',id:row.id});await refreshMedia();status.textContent='Imagem aprovada.';})));
  if(reviewable()&&row.state!=='retired')li.append(recordAction('Retirar imagem','danger',
    ()=>{if(!busy&&window.confirm('Retirar a imagem das matérias que a usam?'))handle(async()=>{
      await mediaAction({action:'retire',id:row.id});await refreshMedia();status.textContent='Imagem retirada.';
    });}));
  return li;
 }));
 byId('article-media-more').hidden=!mediaNext;
 articleImageOptions(byId('article-form').elements.namedItem('image').value);
}
byId('article-media-more').addEventListener('click',()=>{if(mediaNext&&!busy)handle(()=>refreshMedia(true));});
byId('article-media-upload').addEventListener('submit',event=>{
 event.preventDefault();
 if(busy||!identity?.media||!writable())return;
 const form=event.currentTarget;
 const {file,focalX,focalY,...metadata}=Object.fromEntries(new FormData(form));
 handle(async()=>{
  if(!(file instanceof File)||!file.size||file.size>4*1024*1024)throw new Error('Selecione uma imagem de até 4 MiB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const image=await request('/api/cms/media/upload',{...metadata,focalX:Number(focalX),focalY:Number(focalY),encoded:btoa(binary)},true);
  form.reset();
  await refreshMedia();
  if(byId('article-media-list').childElementCount)byId('article-media-list').scrollIntoView({block:'nearest'});
  status.textContent='Imagem privada enviada: '+image.alt;
 });
});
const consoleAction=data=>request('/api/cms/consoles',data,true);
async function establish(){
 identity=await request(endpoint+'session');
 loadOptions(await consoleAction({action:'options'}));
 login.hidden=true;editor.hidden=false;newEntry.hidden=!writable();
 byId('article-media').hidden=!identity?.media;byId('article-image-field').hidden=!identity?.media;byId('article-media-upload').hidden=!writable();
 byId('new-article').hidden=!writable();
 byId('navigation-desk').hidden=!identity.navigation;
 status.textContent='Sessão ativa. Abra uma ficha pelo identificador.';
}
async function handle(work){
 if(busy)return;
 busy=true;editor.setAttribute('aria-busy','true');status.textContent='Processando…';
 try{await work();}catch(e){status.textContent=e.message||'Ação não concluída.';}
 finally{busy=false;editor.setAttribute('aria-busy','false');}
}
login.addEventListener('submit',event=>{
 event.preventDefault();
 const data=Object.fromEntries(new FormData(login));login.elements.namedItem('password').value='';
 handle(async()=>{await request(endpoint+'login',data);await establish();lookup.elements.namedItem('slug').focus();});
});
lookup.addEventListener('submit',event=>{
 event.preventDefault();
 handle(async()=>{
  const slug=lookup.elements.namedItem('slug').value;
  record.hidden=true;sources.hidden=true;current=null;renderExtras(null,false);byId('record-state').textContent='';
  show(await consoleAction({action:'get',slug}));status.textContent='Ficha carregada.';
 });
});
newEntry.addEventListener('click',()=>{if(!busy){show(null);status.textContent='Preencha os dados da nova ficha.';record.elements.namedItem('slug').focus();}});
record.addEventListener('submit',event=>{
 event.preventDefault();
 handle(async()=>{
  const {slug,...fields}=Object.fromEntries(new FormData(record));
  const year=fields.firstReleaseYear;
  const payload={...fields,generationSlug:fields.generationSlug||null,firstReleaseYear:year===''?null:Number(year),history:fields.history||null};
  show(await consoleAction(current?{action:'update',slug:current.slug,revision:current.revision,payload}:{action:'create',slug,payload}));
  lookup.elements.namedItem('slug').value=current.slug;
  status.textContent='Rascunho salvo.';
 });
});
addSpec.elements.namedItem('type').addEventListener('change',specMode);
function submitExtra(form,action,message,transform){
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!current||current.state!=='draft'||!writable())return;
  const payload=transform(Object.fromEntries(new FormData(form)));
  handle(async()=>{
   show(await consoleAction({action,slug:current.slug,revision:current.revision,payload}));
   status.textContent=message;
  });
 });
}
submitExtra(addImage,'attach-image','Imagem vinculada ao rascunho.',x=>x);
submitExtra(addSpec,'add-specification','Dado técnico salvo no rascunho.',x=>{
 const {type,...fields}=x;
 const numeric=type==='number';
 return {...fields,text:numeric?null:fields.text,number:numeric?fields.number.replace(',','.'):null,
  unit:numeric?fields.unit:null,referenceOn:numeric?fields.referenceOn:null};
});
byId('source-cancel').addEventListener('click',()=>{sourceForm();addSource.elements.namedItem('title').focus();});
addSource.addEventListener('submit',event=>{
 event.preventDefault();
 if(!current||current.state!=='draft'||!writable())return;
 const payload=Object.fromEntries(new FormData(addSource));
 payload.locator=payload.locator.trim()||null;
 handle(async()=>{
  const editing=Boolean(sourceKey);
  show(await consoleAction({action:editing?'update-citation':'add-citation',slug:current.slug,revision:current.revision,
   ...(editing?{source:sourceKey}:{}),payload}));
  status.textContent=editing?'Fonte corrigida no rascunho.':'Fonte adicionada ao rascunho.';
  addSource.elements.namedItem('title').focus();
 });
});
for(const b of record.querySelectorAll('[data-intent]'))b.addEventListener('click',()=>{
 if(!current||busy)return;
 if((b.dataset.intent==='publish'||b.dataset.intent==='archive')&&!window.confirm(b.textContent+'?'))return;
 handle(async()=>{
  show(await consoleAction({action:b.dataset.intent,slug:current.slug,revision:current.revision}));
  status.textContent='Situação atualizada.';
 });
});
byId('logout').addEventListener('click',()=>handle(async()=>{await request(endpoint+'logout',{},true);signedOut();status.textContent='Sessão encerrada.';login.elements.namedItem('username').focus();}));
const articleAction=data=>request('/api/cms/articles',data,true);
const articleState={draft:'Rascunho',review:'Em revisão',approved:'Aprovada',published:'Publicada',archived:'Arquivada'};
const articleEvents={created:'Criação',edited:'Edição',submitted:'Envio para revisão',returned:'Devolução',
 approved:'Aprovação',published:'Publicação',archived:'Arquivamento',reopened:'Reabertura',restored:'Restauração'};
const blockTypes={p:'Parágrafo',h2:'Intertítulo',blockquote:'Citação',ul:'Lista',table:'Tabela'};
let visualRows=null;
const articleSource=()=>byId('article-form').elements.namedItem('body');
function inlinePreview(nodes){
 return nodes.map(node=>{
  if(node.kind==='text')return document.createTextNode(node.text);
  const e=document.createElement(node.kind==='link'?'a':'strong');e.textContent=node.text;
  if(node.kind==='link')e.href=node.href;
  return e;
 });
}
function blockPreview(block,headingTag='p'){
 if(block.kind==='table'){
  const region=document.createElement('div');region.className='ds-table-region';region.tabIndex=0;
  region.setAttribute('role','region');region.setAttribute('aria-label',block.caption);
  const table=document.createElement('table');table.className='ds-table';
  table.createCaption().textContent=block.caption;
  const header=table.createTHead().insertRow(),body=table.createTBody();
  block.cells.forEach((cells,i)=>{
   const target=i===0?header:body.insertRow();
   cells.forEach(value=>{
    const cell=document.createElement(i===0?'th':'td');
    if(i===0)cell.scope='col';cell.textContent=value;target.append(cell);
   });
  });
  region.append(table);return region;
 }
 const e=document.createElement(block.kind==='h2'?headingTag:block.kind);
 if(block.kind==='ul')for(const nodes of block.items){
  const li=document.createElement('li');li.append(...inlinePreview(nodes));e.append(li);
 }else e.append(...inlinePreview(block.nodes));
 return e;
}
function tableEditor(row,paint,redraw){
 const wrap=document.createElement('div');wrap.className='ds-stack ds-gap-sm';
 const label=document.createElement('label');label.textContent='Legenda da tabela';
 const caption=document.createElement('input');caption.className='ds-control';caption.maxLength=editorialTableLimits.caption;caption.value=row.caption;caption.required=true;
 caption.addEventListener('input',()=>{row.caption=caption.value;paint();});label.append(caption);wrap.append(label);
 row.cells.forEach((cells,i)=>{
  const group=document.createElement('fieldset');group.className='ve-editor-table-row';const legend=document.createElement('legend');
  legend.textContent=i===0?'Cabeçalhos da tabela':'Linha '+i;group.append(legend);
  cells.forEach((value,j)=>{
   const cellLabel=document.createElement('label');cellLabel.textContent='Coluna '+(j+1);
   const input=document.createElement('input');input.className='ds-control';input.maxLength=editorialTableLimits.cell;input.value=value;input.required=i===0;
   input.addEventListener('input',()=>{cells[j]=input.value;paint();});cellLabel.append(input);group.append(cellLabel);
  });
  wrap.append(group);
 });
 const actions=document.createElement('div');actions.className='ve-editor-actions';
 const controls=[
  ['Adicionar linha',row.cells.length>=editorialTableLimits.rows,()=>row.cells.push(row.cells[0].map(()=>''))],
  ['Adicionar coluna',row.cells[0].length>=editorialTableLimits.columns,()=>row.cells.forEach(cells=>cells.push(''))],
  ['Remover última linha',row.cells.length<=2,()=>row.cells.pop(),()=>row.cells.at(-1).some(Boolean)],
  ['Remover última coluna',row.cells[0].length<=2,()=>row.cells.forEach(cells=>cells.pop()),()=>row.cells.some(cells=>cells.at(-1))],
 ];
 for(const [label,disabled,action,confirmDelete] of controls){
  const button=recordAction(label,'secondary',()=>{
   if(confirmDelete?.()&&!window.confirm('Remover as células preenchidas?'))return;
   action();redraw();
  });button.disabled=disabled;actions.append(button);
 }
 wrap.append(actions);return wrap;
}
function drawVisual(focusIndex=null){
 const target=byId('visual-blocks');
 const source=articleSource(),enabled=visualRows!==null;
 byId('article-source-editor').hidden=enabled;
 source.required=!enabled;
 byId('visual-import').hidden=enabled;
 byId('visual-add').hidden=!enabled;
 target.replaceChildren(...(visualRows??[]).map((row,i)=>{
  const li=document.createElement('li');li.className='ve-record-card';
  const typeLabel=document.createElement('label');typeLabel.textContent='Tipo do bloco '+(i+1);
  const type=document.createElement('select');type.className='ds-control';
  type.replaceChildren(...Object.entries(blockTypes).map(([key,label])=>new Option(label,key)));
  type.value=row.kind;typeLabel.append(type);
  const textLabel=document.createElement('label');textLabel.textContent='Conteúdo do bloco '+(i+1);
  const text=document.createElement('textarea');text.className='ds-control';text.rows=3;text.maxLength=10000;text.value=row.text??'';textLabel.append(text);
  const preview=document.createElement('div');preview.className='ds-stack ds-gap-sm';
  const paint=()=>{
   const result=serializeVisualRows([row]);
   preview.replaceChildren(...(result?articleBlocks(result).map(block=>blockPreview(block)):[]));
  };
  const normalize=()=>row.kind==='ul'?text.value:text.value.replace(/[\r\n]+/gu,' ');
  type.addEventListener('change',()=>{
   if(row.kind==='table'||type.value==='table'){
    if((row.kind==='table'?row.caption||row.cells.some(cells=>cells.some(Boolean)):row.text.trim())&&!window.confirm('Trocar o tipo e descartar o conteúdo deste bloco?')){
     type.value=row.kind;return;
    }
    visualRows[i]=type.value==='table'?{kind:'table',caption:'',cells:[['',''],['','']]}:{kind:type.value,text:''};
    drawVisual(i);return;
   }
   row.kind=type.value;row.text=normalize();text.value=row.text;paint();
  });
  text.addEventListener('input',()=>{row.text=normalize();paint();});
  text.addEventListener('blur',()=>{text.value=row.text;});
  const actions=document.createElement('div');actions.className='ve-editor-actions';
  for(const [dir,label] of [[-1,'Subir'],[1,'Descer']]){
   const button=recordAction(label+' bloco '+(i+1),'secondary',()=>{
    const j=i+dir;if(j<0||j>=visualRows.length)return;
    [visualRows[i],visualRows[j]]=[visualRows[j],visualRows[i]];drawVisual(j);
   });
   button.disabled=i+dir<0||i+dir>=visualRows.length;actions.append(button);
  }
  actions.append(recordAction('Remover bloco '+(i+1),'danger',()=>{
   if((row.kind==='table'?row.caption||row.cells.some(cells=>cells.some(Boolean)):row.text.trim())&&!window.confirm('Remover este bloco do rascunho?'))return;
   visualRows.splice(i,1);drawVisual(Math.min(i,visualRows.length-1));
  }));
  paint();li.append(typeLabel,row.kind==='table'?tableEditor(row,paint,()=>drawVisual(i)):textLabel,preview,actions);return li;
 }));
 if(focusIndex!==null)(target.children[focusIndex]?.querySelector('textarea,input')??byId('visual-add')).focus();
}
byId('visual-import').addEventListener('click',()=>{
 const content=articleSource().value;
 const blocks=articleBlocks(content);
 const toText=nodes=>nodes.map(node=>node.kind==='strong'?'**'+node.text+'**':
  node.kind==='link'?'['+node.text+']('+node.href+')':node.text).join('');
 const rows=blocks.map(block=>({kind:block.kind,text:block.kind==='ul'
  ?block.items.map(toText).join('\n'):toText(block.nodes)}));
 if(rows.length>100||rows.some(row=>row.text.length>10000)){
  status.textContent='Texto longo demais para importar automaticamente. Continue no editor de texto.';return;
 }
 visualRows=rows.length?rows:[{kind:'p',text:''}];
 drawVisual(0);
 status.textContent='Modo por blocos ativado.';
});
byId('visual-add').addEventListener('click',()=>{
 if(!visualRows)return;
 if(visualRows.length>=100){status.textContent='Limite de 100 blocos no rascunho.';return;}
 visualRows.push({kind:'p',text:''});drawVisual(visualRows.length-1);
});
function showArticle(value){
 article=value;activeSchedule=null;
 const form=byId('article-form'),f=form.elements;
 form.hidden=false;
 f.namedItem('slug').readOnly=Boolean(value);
 for(const key of ['slug','title','summary','body','category'])f.namedItem(key).value=value?.[key]??'';
 for(const option of f.namedItem('tags').options)option.selected=value?.tags?.includes(option.value)??false;
 visualRows=parseVisualRows(value?.body??'');
 byId('article-visual').open=visualRows!==null;
 drawVisual();
 articleImageOptions(value?.image);
 byId('article-state').textContent=value?articleState[value.state]+' · revisão '+value.revision+(value.publicRevision?' · edição pública '+value.publicRevision+' preservada':''):'Nova matéria';
 const edit=writable()&&(!value||value.state==='draft');
 byId('article-fields').disabled=!edit;
 byId('save-article').hidden=!edit;
 byId('article-history').hidden=!value;
 byId('article-preview-toggle').hidden=!value;
 byId('article-preview-toggle').setAttribute('aria-expanded','false');
 byId('article-preview').hidden=true;
 byId('article-preview-title').textContent='';
 byId('article-preview-summary').textContent='';
 byId('article-preview-body').replaceChildren();
 for(const button of form.querySelectorAll('[data-article-action]')){
  const a=button.dataset.articleAction,s=value?.state;
  button.hidden=!(writable()&&(a==='submit'&&s==='draft'||a==='correct'&&s==='published')||reviewable()&&(
    a==='discard-correction'&&Boolean(value?.publicRevision)||
    ['return','approve'].includes(a)&&s==='review'||a==='publish'&&s==='approved'||a==='archive'&&s==='published'||a==='reopen'&&s==='archived'));
 }
 byId('article-schedule-history').hidden=true;
 byId('article-schedule-events').replaceChildren();
 renderSchedule();
}
let activeSchedule=null;
const scheduleStates={pending:'Agendada',cancelled:'Cancelada',published:'Publicada pelo agendamento',blocked:'Agendamento não executado'};
const scheduleEvents={scheduled:'Agendada',rescheduled:'Reagendada',cancelled:'Cancelada',published:'Publicada',
 article_changed:'Revisão alterada',publisher_ineligible:'Revisor indisponível',media_unavailable:'Mídia indisponível'};
const scheduleTime=iso=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(iso))+' (Brasília)';
function renderSchedule(){
 const section=byId('article-schedule'),form=byId('article-schedule-form');
 section.hidden=!(identity?.schedule&&article);
 form.hidden=!(article?.state==='approved'&&reviewable());
 byId('article-schedule-cancel').hidden=activeSchedule?.status!=='pending';
 form.elements.namedItem('at').value=activeSchedule?.status==='pending'?activeSchedule.at.replace('.000Z','Z'):'';
 byId('article-schedule-state').textContent=activeSchedule
  ?scheduleStates[activeSchedule.status]+' · '+scheduleTime(activeSchedule.at)
  :'Nenhum agendamento registrado.';
 if(activeSchedule?.status==='pending')byId('article-form').querySelector('[data-article-action="publish"]').hidden=true;
}
async function refreshSchedule(){
 if(!article||!identity?.schedule)return;
 const slug=article.slug;
 const result=await articleAction({action:'get-schedule',slug});
 activeSchedule=result.schedule;
 renderSchedule();
 const events=await articleAction({action:'schedule-history',slug});
 byId('article-schedule-history').hidden=!events.length;
 byId('article-schedule-events').replaceChildren(...events.map(row=>{
  const li=document.createElement('li');li.className='ve-record-card';
  li.textContent=scheduleEvents[row.event]+' · '+scheduleTime(row.at);return li;
 }));
}
byId('article-schedule-form').addEventListener('submit',event=>{
 event.preventDefault();
 if(!article||busy||!reviewable())return;
 const at=event.currentTarget.elements.namedItem('at').value.trim();
 handle(async()=>{
  await articleAction({action:'schedule',slug:article.slug,revision:article.revision,at,version:activeSchedule?.version??0});
  await refreshSchedule();status.textContent='Agendamento salvo.';
 });
});
byId('article-schedule-cancel').addEventListener('click',()=>{
 if(!article||busy||!activeSchedule||!window.confirm('Cancelar o agendamento desta matéria?'))return;
 handle(async()=>{
  await articleAction({action:'cancel-schedule',slug:article.slug,version:activeSchedule.version});
  showArticle(article);await refreshSchedule();status.textContent='Agendamento cancelado.';
 });
});
let articleListQuery={},articleListAfter=null;
async function articleCategories(){
 const rows=await articleAction({action:'categories'});
 for(const [id,empty] of [['article-filter','Todas as categorias'],['article-form','Sem categoria']]){
  const select=byId(id).elements.namedItem('category');
  const old=select.value;
  select.replaceChildren(new Option(empty,''),...rows.map(row=>new Option(row.label,row.slug)));
  if(rows.some(row=>row.slug===old))select.value=old;
 }
 byId('article-category-create').hidden=identity?.role!=='admin';
}
byId('article-category-create').addEventListener('submit',event=>{
 event.preventDefault();
 if(busy||identity?.role!=='admin')return;
 const form=event.currentTarget;
 const {slug,label}=Object.fromEntries(new FormData(form));
 handle(async()=>{
  const category=await articleAction({action:'create-category',slug,label});
  await articleCategories();
  form.reset();
  status.textContent='Categoria criada: '+category.label;
 });
});
async function articleTags(){
 const rows=await articleAction({action:'tags'});
 const filter=byId('article-filter').elements.namedItem('tag'),select=byId('article-form').elements.namedItem('tags');
 const old=filter.value,selected=new Set([...select.selectedOptions].map(option=>option.value));
 filter.replaceChildren(new Option('Todas as etiquetas',''),...rows.map(row=>new Option(row.label,row.slug)));
 if(rows.some(row=>row.slug===old))filter.value=old;
 select.replaceChildren(...rows.map(row=>new Option(row.label,row.slug,false,selected.has(row.slug))));
 byId('article-tag-create').hidden=identity?.role!=='admin';
}
byId('article-tag-create').addEventListener('submit',event=>{
 event.preventDefault();
 if(busy||identity?.role!=='admin')return;
 const form=event.currentTarget,{slug,label}=Object.fromEntries(new FormData(form));
 handle(async()=>{
  const tag=await articleAction({action:'create-tag',slug,label});
  await articleTags();form.reset();status.textContent='Etiqueta criada: '+tag.label;
 });
});
async function articleList(append=false){
 const result=await articleAction({action:'list',...articleListQuery,...(append?{after:articleListAfter}:{})});
 const list=byId('article-list');
 const cards=result.rows.map(row=>{
  const li=document.createElement('li');li.className='ve-record-card';
  const meta=document.createElement('p');meta.textContent=articleState[row.state]+' · revisão '+row.revision;
  li.append(recordAction(row.title,'secondary',()=>handle(async()=>{
   await loadArticle(row.slug);byId('article-state').scrollIntoView({block:'nearest'});
  })),meta);return li;
 });
 if(append)list.append(...cards);else list.replaceChildren(...cards);
 articleListAfter=result.next;
 byId('article-list-empty').hidden=list.childElementCount>0;
 byId('article-list-more').hidden=!articleListAfter;
 if(append)cards[0]?.querySelector('button')?.focus();
}
byId('article-filter').addEventListener('submit',event=>{
 event.preventDefault();
 if(busy)return;
 articleListQuery=Object.fromEntries(new FormData(event.currentTarget));
 handle(async()=>{await articleList();status.textContent='Lista de matérias atualizada.';});
});
byId('article-list-more').addEventListener('click',()=>{
 if(!busy&&articleListAfter)handle(async()=>{await articleList(true);status.textContent='Mais matérias carregadas.';});
});
async function articleHistory(){
 const list=byId('article-revisions');list.replaceChildren();
 if(!article)return;
 const rows=await articleAction({action:'history',slug:article.slug});
 for(const row of rows){
  const li=document.createElement('li');li.className='ve-record-card';
  li.textContent='Revisão '+row.revision+' · '+articleEvents[row.event]+' · '+row.title;
  if(writable()&&article.state==='draft'&&row.revision<article.revision){
   const actions=document.createElement('div');actions.className='ve-editor-actions';
   actions.append(recordAction('Restaurar revisão '+row.revision,'secondary',()=>{
    if(busy||!window.confirm('Restaurar o conteúdo desta revisão como um novo rascunho?'))return;
    handle(async()=>{
     showArticle(await articleAction({action:'restore',slug:article.slug,revision:article.revision,from:row.revision}));
     await articleHistory();await refreshSchedule();await articleList();status.textContent='Revisão restaurada como um novo rascunho.';
    });
   }));li.append(actions);
  }
  list.append(li);
 }
}
async function loadArticle(slug){
 const result=await articleAction({action:'get',slug});
 showArticle(result);await articleHistory();await refreshSchedule();status.textContent='Matéria carregada.';
}
for(const button of byId('desk-navigation').querySelectorAll('button'))button.addEventListener('click',()=>{
 if(busy)return;
 const showArticles=button.dataset.desk==='articles';
 byId('console-desk').hidden=showArticles;byId('article-desk').hidden=!showArticles;
 for(const control of byId('desk-navigation').querySelectorAll('button'))control.setAttribute('aria-pressed',String(control===button));
 if(showArticles)handle(async()=>{await articleCategories();await articleTags();await articleList();await refreshMedia();status.textContent='Mesa de matérias aberta.';byId('article-title').focus();});
});
byId('article-preview-toggle').addEventListener('click',({currentTarget:button})=>{
 if(!article||busy)return;
 const preview=byId('article-preview');
 preview.hidden=!preview.hidden;
 button.setAttribute('aria-expanded',String(!preview.hidden));
 if(preview.hidden)return;
 byId('article-preview-title').textContent=article.title;
 byId('article-preview-summary').textContent=article.summary;
 const blocks=articleBlocks(article.body).map(block=>blockPreview(block,'h5'));
 if(identity?.media&&article.image){
  const row=mediaRows.find(row=>row.id===article.image);
  const img=document.createElement('img');
  img.src='/api/cms/media/'+article.image+'/thumb.webp';
  img.alt=row?.alt??'Imagem da revisão';
  if(row){img.width=row.thumbWidth;img.height=row.thumbHeight;}
  blocks.unshift(img);
 }
 byId('article-preview-body').replaceChildren(...blocks);
 byId('article-preview-heading').focus();
});
for(const button of document.querySelectorAll('[data-article-format]'))button.addEventListener('click',()=>{
 const body=byId('article-form').elements.namedItem('body');
 const [start,end]=[body.selectionStart,body.selectionEnd];
 const styles={heading:['## ','','Intertítulo'],strong:['**','**','Texto em negrito'],list:['- ','','Item'],quote:['> ','','Citação']};
 const [before,after,example]=styles[button.dataset.articleFormat];
 const line=button.dataset.articleFormat!=='strong';
 const left=line&&start>0&&body.value[start-1]!=='\n'?'\n':'';
 const right=line&&end<body.value.length&&body.value[end]!=='\n'?'\n':'';
 const marker=body.value.startsWith(formatMarker+'\n')?'':formatMarker+'\n';
 if(!marker&&start<formatMarker.length+1)return;
 const value=(body.value.slice(start,end)||example);
 const next=marker+body.value.slice(0,start)+left+before+value+after+right+body.value.slice(end);
 if(next.length>body.maxLength)return;
 body.value=next;
 body.focus();
 body.setSelectionRange(marker.length+start+left.length+before.length,marker.length+start+left.length+before.length+value.length);
});
byId('new-article').addEventListener('click',()=>{
 if(!busy){showArticle(null);byId('article-form').elements.namedItem('slug').focus();}
});
byId('article-lookup').addEventListener('submit',e=>{
 e.preventDefault();handle(()=>loadArticle(e.target.elements.namedItem('slug').value));
});
byId('article-form').addEventListener('submit',e=>{
 e.preventDefault();const fields=new FormData(e.target),{slug,...payload}=Object.fromEntries(fields);
 payload.tags=fields.getAll('tags');
 if(payload.tags.length>8){status.textContent='Selecione até oito etiquetas.';return;}
 if(!identity?.media)delete payload.image;
 if(visualRows!==null){
  payload.body=serializeVisualRows(visualRows);
  if(!payload.body){status.textContent='Confira o conteúdo e o limite de 24.000 caracteres. Tabelas precisam de legenda e cabeçalhos.';return;}
 }
 handle(async()=>{
  showArticle(await articleAction(article?{action:'update',slug:article.slug,revision:article.revision,payload}:{action:'create',slug,payload}));
  await articleHistory();await refreshSchedule();await articleList();status.textContent='Matéria salva.';
 });
});
for(const button of byId('article-form').querySelectorAll('[data-article-action]'))button.addEventListener('click',()=>{
 if(!article||busy)return;
 if(['publish','archive','discard-correction'].includes(button.dataset.articleAction)&&!window.confirm(button.textContent+'?'))return;
 handle(async()=>{
  showArticle(await articleAction({action:button.dataset.articleAction,slug:article.slug,revision:article.revision}));
  await articleHistory();await refreshSchedule();await articleList();status.textContent='Situação da matéria atualizada.';
 });
});
const navigationAction=data=>request('/api/cms/navigation',data,true);
function showNavigation(value){
 navigationRevision=value.revision;
 const options=Object.entries(value.options);
 byId('navigation-fields').replaceChildren(...options.map((_,index)=>{
  const label=document.createElement('label'),select=document.createElement('select');
  label.append('Posição '+(index+1)+' ');
  select.className='ds-control';select.name='section';
  select.append(new Option('Sem seção',''),...options.map(([key,text])=>new Option(text,key)));
  select.value=value.sections[index]??'';
  label.append(select);
  return label;
 }));
 byId('navigation-form').hidden=false;
 const history=value.history??[];
 byId('navigation-source').replaceChildren(new Option('Selecione uma revisão',''),...history.map(row=>new Option(
  (row.revision===0?'Menu original':'Revisão '+row.revision)+' · '+row.sections.map(key=>value.options[key]).join(' / '),String(row.revision))));
 byId('navigation-history').hidden=!history.length;
}
byId('load-navigation').addEventListener('click',()=>{
 if(busy||!identity?.navigation)return;
 handle(async()=>{
  showNavigation(await navigationAction({action:'get'}));
  status.textContent='Menu carregado.';
  byId('navigation-fields').querySelector('select').focus();
 });
});
byId('navigation-form').addEventListener('submit',event=>{
 event.preventDefault();
 if(busy||!identity?.navigation||navigationRevision===null)return;
 const sections=new FormData(event.currentTarget).getAll('section').filter(Boolean);
 if(sections.length<2||new Set(sections).size!==sections.length){
  status.textContent='Selecione pelo menos duas seções distintas.';return;
 }
 handle(async()=>{
  try{showNavigation(await navigationAction({action:'save',revision:navigationRevision,sections}));}
  catch(error){if(error.message===faults.conflict)throw Error('O menu mudou em outra sessão. Clique em Carregar menu.');throw error;}
  status.textContent='Menu salvo.';
  byId('navigation-fields').querySelector('select').focus();
 });
});
byId('navigation-history').addEventListener('submit',event=>{
 event.preventDefault();
 const input=byId('navigation-source');
 if(busy||!identity?.navigation||navigationRevision===null||input.value==='')return;
 if(!window.confirm('Restaurar este menu como uma nova revisão?'))return;
 const source=Number(input.value);
 handle(async()=>{
  try{showNavigation(await navigationAction({action:'restore',revision:navigationRevision,source}));}
  catch(error){if(error.message===faults.conflict)throw Error('O menu mudou em outra sessão. Clique em Carregar menu.');throw error;}
  status.textContent='Menu restaurado.';
  byId('navigation-fields').querySelector('select').focus();
 });
});
handle(establish);
