'use strict';
const byId=id=>document.getElementById(id);
const status=byId('panel-status'), login=byId('login'), editor=byId('editor'), record=byId('record');
const lookup=byId('lookup'), newEntry=byId('new-entry'), save=byId('save');
const sources=byId('sources'), sourceList=byId('source-list'), addSource=byId('add-source');
const endpoint='/api/cms/auth/';
const types={home:'Mesa',handheld:'Portátil',hybrid:'Híbrido',microconsole:'Microconsole',special:'Especial'};
const states={draft:'Rascunho',in_review:'Em revisão',published:'Publicado',archived:'Arquivado'};
const faults={unauthenticated:'Sessão encerrada. Entre novamente.',invalid_credentials:'Usuário ou senha inválidos.',
  invalid_input:'Confira os campos obrigatórios.',not_found:'Ficha não encontrada.',
  forbidden:'Esta conta não tem permissão para esta ação.',conflict:'Revise a ficha: pode haver uma revisão mais recente, fonte duplicada ou limite atingido.',
  try_later:'Muitas tentativas. Aguarde um minuto.',temporarily_unavailable:'Painel temporariamente indisponível.'};
let identity=null, current=null, busy=false;
const writable=()=>['editor','admin'].includes(identity?.role);
const reviewable=()=>['publisher','admin'].includes(identity?.role);
function option(select,value,label){
 const o=document.createElement('option');o.value=value;o.textContent=label;select.append(o);
}
function loadOptions(config){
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
 current=value?{...value,citations}:null;record.hidden=false;
 sources.hidden=!value;
 addSource.hidden=!(writable()&&value?.state==='draft');
 addSource.reset();
 sourceList.replaceChildren();
 for(const source of citations){
  const li=document.createElement('li');
  li.textContent=[source.title,source.publisher,source.locator,source.consultedOn.split('-').reverse().join('/'),source.url].filter(Boolean).join(' · ');
  sourceList.append(li);
 }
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
function signedOut(){
 identity=null;current=null;editor.hidden=true;record.hidden=true;record.reset();lookup.reset();sources.hidden=true;addSource.reset();sourceList.replaceChildren();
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
const consoleAction=data=>request('/api/cms/consoles',data,true);
async function establish(){
 identity=await request(endpoint+'session');
 loadOptions(await consoleAction({action:'options'}));
 login.hidden=true;editor.hidden=false;newEntry.hidden=!writable();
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
  record.hidden=true;sources.hidden=true;current=null;byId('record-state').textContent='';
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
addSource.addEventListener('submit',event=>{
 event.preventDefault();
 if(!current||current.state!=='draft'||!writable())return;
 const payload=Object.fromEntries(new FormData(addSource));
 payload.locator=payload.locator.trim()||null;
 handle(async()=>{
  show(await consoleAction({action:'add-citation',slug:current.slug,revision:current.revision,payload}));
  status.textContent='Fonte adicionada ao rascunho.';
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
handle(establish);
