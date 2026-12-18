'use strict';
(() => {
 const el=id=>document.getElementById(id);
 const node=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!==null)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
 const button=(label,fn)=>{const b=node('button',label,{type:'button'});b.onclick=()=>run(fn);return b;};
 const status=message=>{el('nr-status').textContent=message;};
 let csrf='',role='',current='Matérias';
 async function request(path,body) {
  const r=await fetch('/api/cms/workspace/'+path,{method:body?'POST':'GET',credentials:'same-origin',
   headers:body?{'Content-Type':'application/json','X-CSRF-Token':csrf}:{},body:body?JSON.stringify(body):undefined});
  const data=await r.json();if(!r.ok){const e=Error(data.message||data.error||'Falha na operação');e.code=data.error;throw e;}return data;
 }
 async function run(fn){try{status('');await fn();}catch(e){status('Erro: '+e.message);}}
 function field(form,label,name,value='',type='text',choices=[]) {
  const wrap=node('label',label),input=node(type==='textarea'?'textarea':type==='select'?'select':'input',null,{name});
  if(type==='select')for(const [v,t] of choices)input.append(node('option',t,{value:v}));
  else if(type!=='textarea')input.type=type;
  input.value=value??'';wrap.append(input);form.append(wrap);return input;
 }
 const types=[['news','Notícia'],['review','Review'],['analysis','Análise'],['guide','Guia'],['release','Lançamento'],['hardware','Hardware'],['retro','Retro Lab']];
 const facts=[['rumor','Rumor'],['confirmed','Confirmado'],['official','Anúncio oficial'],['leak','Vazamento'],['denied','Desmentido'],['updated','Atualizado'],['investigating','Em apuração']];
 const modules=['Operação','Matérias','Correções','Radar','Tarefas','Fontes','Mídia','Autorizações de mídia','Assessorias','Eventos','Lançamentos','Consoles','Jogos','Equipe','Empresas','Curadoria','Configurações','Usuários','Auditoria'];
 const kinds={'Fontes':'source','Mídia':'media','Eventos':'event','Lançamentos':'release','Consoles':'console','Jogos':'game','Equipe':'profile','Empresas':'source','Curadoria':'curation','Configurações':'settings'};
 const examples={
  source:{name:'',url:'https://',kind:'primary',feedUrl:'',enabled:false},
  media:{assetPath:'',sourceUrl:'',policyId:'',credit:'',license:'',proof:'',alt:'',verified:false},
  event:{title:'',startsAt:'',url:'',description:'',announcements:[]},
  release:{title:'',date:'',platforms:[],gameSlug:'',imageMedia:'',event:'',url:''},
  console:{title:'',description:'',history:'',specifications:{},sales:[],games:[],sources:[]},
  game:{title:'',description:'',platforms:[],sources:[]},
  profile:{title:'',description:'',specialties:[]},
  curation:{slugs:[]},
  settings:{autoDraft:false,priorities:[],allowedSources:[],blockedSources:[],maxDailyTopics:10}
 };
 function content(title){const c=el('nr-content');c.replaceChildren(node('h1',title));return c;}
 function nav(){const n=el('nr-nav');n.replaceChildren();
  for(const m of modules){if(m==='Usuários'&&role!=='admin')continue;const b=button(m,()=>show(m));if(m===current)b.setAttribute('aria-current','true');n.append(b);}
  n.append(button('Alterar senha',()=>passwordForm()));
  n.append(button('Sair',async()=>{const r=await fetch('/api/cms/auth/logout',{method:'POST',headers:{'X-CSRF-Token':csrf}});if(!r.ok)throw Error('Logout falhou');location.reload();}));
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
 async function show(m) {
  current=m;nav();const c=content(m);
  if(m==='Matérias'){
   if(role==='admin')c.append(button('Publicar curadoria inicial',async()=>{
    if(!confirm('Publicar a curadoria documental, equipe, jogos e empresas? Registros existentes serão preservados.'))return;
    const result=await request('collection-import',{});await show(m);status(JSON.stringify(result));
   }));
   c.append(button('Nova matéria',()=>articleForm()));
   const list=node('div',null,{class:'nr-list'});c.append(list);
   for(const a of await request('articles')){const row=node('div',null,{class:'nr-item'});row.append(node('span',a.title+' · '+a.state+' · r'+a.revision),button('Abrir',()=>articleForm(a.slug)));list.append(row);}return;
  }
  if(m==='Operação'){
   const op=await request('operations');c.append(node('pre',JSON.stringify({tarefas:op.tasks,reservasMicroUSD:op.budgets},null,2)));
   c.append(button(op.settings.paused?'Retomar worker':'Pausar worker',async()=>{
    await request('record',{kind:'settings',slug:'editorial',payload:{...op.settings,paused:!op.settings.paused},state:'published',revision:op.revision});
    await show(m);
   }));return;
  }
  if(m==='Usuários'){
   c.append(button('Criar usuário',()=>accountForm()));
   for(const a of await request('accounts')){const row=node('div',null,{class:'nr-item'});row.append(node('span',a.login_name+' · '+a.role+(a.disabled_at?' · desativado':'')),button('Alterar acesso',()=>accountForm(a)));c.append(row);}return;
  }
  if(m==='Correções'){
   for(const p of await request('proposals')){const box=node('section',null,{class:'nr-item'});
    box.append(node('pre',JSON.stringify(p,null,2)));
    for(const accept of [true,false])box.append(button(accept?'Aceitar e publicar':'Rejeitar',async()=>{
      const notes=prompt('Justificativa da decisão');if(!notes)return;
      const payload={id:Number(p.id),accept,notes};
      try{await request('decide',payload);}catch(e){
       if(e.code!=='SEPARATION'||role!=='admin')throw e;
       if(!confirm('Autorizar exceção de responsável único?'))return;
       const reason=prompt('Justificativa da exceção (mínimo 12 caracteres)');
       if(!reason||reason.trim().length<12)return;
       await request('decide',{...payload,overrideReason:reason.trim()});
      }
      await show(m);
    }));c.append(box);
   }return;
  }
  if(m==='Radar'||m==='Tarefas'||m==='Auditoria'){
   if(m==='Tarefas')c.append(button('Consultar fontes agora',async()=>{await request('enqueue',{kind:'scan',key:'scan:'+Date.now(),payload:{}});await show(m);}));
   const rows=await request(m==='Radar'?'discoveries':m==='Tarefas'?'tasks':'audit');
   const list=node('div',null,{class:'nr-list'});c.append(list);
   for(const row of rows){const box=node('div',null,{class:'nr-item'});box.append(node('pre',JSON.stringify(row,null,2)));
    if(m==='Tarefas'&&row.state==='failed')box.append(button('Tentar novamente',async()=>{await request('task-retry',{id:String(row.id)});await show(m);}));
    if(m==='Radar'&&row.payload?.relatedPublished)for(const key of row.payload.relatedPublished)
      box.append(button('Conferir matéria: '+key,()=>articleForm(key)));
    if(m==='Radar'&&row.state==='new')box.append(button('Preparar matéria',async()=>{await request('enqueue',{kind:'draft',key:'draft:'+row.fingerprint,payload:{fingerprint:row.fingerprint}});status('Tarefa incluída na fila.');}));
    list.append(box);}return;
  }
  if(m==='Assessorias')return pressPage(c);
  if(m==='Autorizações de mídia')return rightsPage(c);
  const kind=kinds[m];if(!kind)return;
  if(kind==='console'&&['admin','publisher'].includes(role))
   c.append(button('Importar e publicar catálogo inicial',async()=>{
    if(!confirm('Importar consoles ausentes e complementar datas e logos ainda não cadastrados? Os demais dados serão preservados.'))return;
    const result=await request('console-import',{});await show(m);status(result.created+' consoles publicados; '+(result.updated??0)+' fichas complementadas.');
   }));
  if(kind==='media') {
   const upload=node('input',null,{type:'file',accept:'image/png,image/jpeg,image/webp'});
   c.append(upload,button('Enviar imagem',async()=>{const f=upload.files[0];if(!f||f.size>3*1024*1024)throw Error('Selecione imagem até 3 MB.');
    const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(f);});
    const v=await request('upload',{base64:data});await recordForm(kind,null,v);}));
  }
  c.append(button('Novo registro',()=>recordForm(kind)));
  const list=node('div',null,{class:'nr-list'});c.append(list);
  for(const r of (await request('records?kind='+kind)).filter(r=>kind!=='source'||(m==='Empresas'?r.payload.category==='company':r.payload.category!=='company'))){const row=node('div',null,{class:'nr-item'});row.append(node('span',r.slug+' · '+r.state+' · r'+r.revision),button('Editar',()=>recordForm(kind,r)));list.append(row);}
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
 async function consoleForm(record=null) {
  const c=content(record?'Editar console':'Novo console'),form=node('form',null),p=record?.payload??{};
  const key=field(form,'Identificador','slug',record?.slug??'');if(record)key.readOnly=true;
  const fields={};
  for(const [k,label,type] of [['title','Nome','text'],['description','Resumo','textarea'],['maker','Fabricante','text'],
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
  const mark=field(form,'Logo da plataforma','logoKey',p.logoKey??'','select',
   [['','Sem logo'],...([record?.slug].filter(s=>['sega-saturn','nintendo-64','playstation'].includes(s))).map(s=>[s,'Marca colorida da plataforma'])]);
  const lists={};
  for(const [k,label] of [['history','História (lista de parágrafos JSON)'],['specs','Ficha técnica (pares nome e valor JSON)'],
   ['games','Jogos (objetos com name e reason JSON)'],['accessories','Acessórios (pares JSON)'],
   ['revisions','Modelos e revisões (pares JSON)'],['variants','Variações (JSON com name, description e imageMedia opcional)'],['sources','Fontes (pares título e URL JSON)']])
   lists[k]=field(form,label,k,JSON.stringify(p[k]??[],null,2),'textarea');
  const media=await request('records?kind=media');
  const image=field(form,'Imagem autorizada do CMS','imageMedia',p.imageMedia??'','select',[['','Manter imagem do catálogo'],...media.filter(r=>r.state==='published'&&r.payload.verified).map(r=>[r.slug,r.slug])]);
  const state=field(form,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Publicado'],['archived','Arquivado']]);
  form.append(node('button','Salvar console',{type:'submit'}));
  form.onsubmit=e=>{e.preventDefault();run(async()=>{
   const payload={...p};for(const [k,f] of Object.entries(fields))payload[k]=['year','generation'].includes(k)?(k==='year'?Number(f.value):f.value):f.value;
   for(const [k,f] of Object.entries(lists))payload[k]=JSON.parse(f.value);
   payload.releaseDates=dateRows.map(r=>({region:r.region.value.trim(),date:r.date.value.trim(),sourceUrl:r.source.value.trim(),launchPrice:r.price.value.trim()}));
   payload.logoKey=mark.value||null;
   payload.imageMedia=image.value||null;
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
    if(!confirm('Desativar este contato?'))return;await request('press-disable',{key:r.slug});await show('Assessorias');
   }));c.append(box);
  }
  for(const r of data.requests){
   const p=r.payload,box=node('section',null,{class:'nr-item'});
   box.append(node('h2',p.subject),node('p',p.recipient+' · '+p.status),node('pre',p.text));
   if(p.reply)box.append(node('h3','Resposta recebida · revisar autenticidade e condições'),node('pre',p.reply.from+' · '+(p.reply.classification??'unclear')+'\n'+p.reply.text));
   if(p.status==='draft')for(const [label,decision] of [['Aprovar envio','approve'],['Cancelar','cancel']])
    box.append(button(label,async()=>{if(!confirm(label+'?'))return;await request('press-decision',{key:r.slug,decision});await show('Assessorias');}));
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
  c.append(button('Nova autorização',()=>rightsForm()));
  for(const r of (await request('records?kind=settings')).filter(r=>r.slug.startsWith('rights-'))){
   const row=node('div',null,{class:'nr-item'});row.append(node('span',r.slug.slice(7)+' · '+r.state),button('Editar',()=>rightsForm(r)));c.append(row);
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
 async function mediaForm(record=null,seed={}) {
  const p=record?.payload??seed,c=content('Imagem editorial'),f=node('form',null);
  const id=field(f,'Identificador','id',record?.slug??'');if(record)id.readOnly=true;
  const path=field(f,'Arquivo no CMS','path',p.assetPath??'');path.readOnly=true;
  const url=field(f,'URL original da imagem','url',p.sourceUrl??'','url');
  const credit=field(f,'Crédito','credit',p.credit??'');
  const alt=field(f,'Texto alternativo','alt',p.alt??'');
  const policies=(await request('records?kind=settings')).filter(r=>r.slug.startsWith('rights-')&&r.state==='published');
  const policy=field(f,'Autorização registrada','policy',p.policyId??'','select',
    [['','Autorização individual'],...policies.map(r=>[r.slug.slice(7),r.payload.holder+' · '+r.slug.slice(7)])]);
  const license=field(f,'Licença individual / condições','license',p.license??'');
  const proof=field(f,'Comprovante individual','proof',p.proof??'');
  const verified=field(f,'Conferi a autorização e as restrições desta imagem','verified','','checkbox');verified.checked=!!p.verified;
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Ativa'],['archived','Arquivada']]);
  f.append(node('button','Salvar imagem',{type:'submit'}));
  f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'media',slug:id.value,payload:{assetPath:path.value,sourceUrl:url.value,credit:credit.value,alt:alt.value,
     policyId:policy.value,license:license.value,proof:proof.value,verified:verified.checked},state:state.value,revision:record?.revision??0});
   await show('Mídia');status('Imagem salva.');
  });};c.append(f,button('Voltar',()=>show('Mídia')));
 }
 function profileForm(record=null) {
  const c=content(record?'Editar integrante':'Novo integrante'),f=node('form',null),p=record?.payload??{};
  const key=field(f,'Identificador','slug',record?.slug??'');if(record)key.readOnly=true;
  const title=field(f,'Nome editorial','title',p.title??'');
  const specialty=field(f,'Especialidade','specialty',p.specialty??'');
  const description=field(f,'Descrição','description',p.description??'','textarea');
  const portrait=field(f,'Retrato','portrait',p.portrait??'','select',[['','Sem retrato'],...['racing','fighting','rpg','retro','adventure','strategy'].map(k=>['/assets/next-level/media/critic-'+k+'.webp',k])]);
  const state=field(f,'Estado','state',record?.state??'draft','select',[['draft','Rascunho'],['published','Publicado'],['archived','Arquivado']]);
  f.append(node('button','Salvar integrante',{type:'submit'}));f.onsubmit=e=>{e.preventDefault();run(async()=>{
   await request('record',{kind:'profile',slug:key.value,revision:record?.revision??0,state:state.value,
    payload:{...p,title:title.value,specialty:specialty.value,description:description.value,portrait:portrait.value,specialties:[specialty.value]}});
   await show('Equipe');status('Integrante salvo.');
  });};c.append(f,button('Voltar',()=>show('Equipe')));
 }
 function recordForm(kind,record=null,seed={}) {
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
 async function articleForm(key=null) {
  const a=key?await request('article?key='+encodeURIComponent(key)):null;
  const c=content(a?'Editar matéria':'Nova matéria'),form=node('form',null);
  const slug=field(form,'Slug','slug',a?.slug??'');if(a)slug.readOnly=true;
  const title=field(form,'Título','title',a?.title??'');
  const summary=field(form,'Resumo','summary',a?.summary??'','textarea');
  const body=field(form,'Texto (parágrafos separados por linha)','body',a?.body??'','textarea');body.className='nr-body';
  const type=field(form,'Tipo','type',a?.type??'news','select',types);
  const fact=field(form,'Estado da informação','fact',a?.factState??'investigating','select',facts);
  const mediaBox=node('fieldset',null), mediaList=node('div',null);
  mediaBox.append(node('legend','Imagens da matéria'));
  const layout=field(mediaBox,'Exibição','mediaLayout',a?.metadata?.mediaLayout??'auto','select',
   [['auto','Automática por tipo'],['cover','Somente capa'],['gallery','Carrossel'],['inline','Ao longo do texto']]);
  mediaBox.append(mediaList);form.append(mediaBox);
  if(a?.metadata?.mediaCandidates?.length){
   const candidates=node('div',null);candidates.append(node('p','Imagens encontradas · direitos pendentes. Cadastre a autorização e envie o arquivo pela biblioteca de mídia.'));
   for(const item of a.metadata.mediaCandidates){const link=node('a',item.alt||item.url,{href:item.url,target:'_blank',rel:'noopener noreferrer'});candidates.append(link);}
   mediaBox.append(candidates);
  }
  const rows=[];
  const available=await request('records?kind=media');
  const choices=available.filter(r=>r.state==='published'&&r.payload.verified&&r.payload.proof&&r.payload.license)
    .map(r=>[r.slug,r.slug+' · '+r.payload.credit]);
  function addImage(item={}) {
   if(rows.length>=12)return;
   const box=node('div',null,{class:'nr-item'});mediaList.append(box);
   const select=field(box,'Imagem autorizada','image',item.media??'','select',[['','Selecionar'],...choices]);
   const after=field(box,'Após parágrafo (opcional, começa em 1)','after',item.after==null?'':item.after+1,'number');
   after.min='1';after.max='500';
   const row={box,select,after};rows.push(row);
   box.append(button('Remover',async()=>{rows.splice(rows.indexOf(row),1);box.remove();}));
  }
  const initial=a?.metadata?.mediaItems??[];
  if(initial.length)initial.forEach(addImage);
  if(a?.metadata?.media&&!initial.some(v=>v.media===a.metadata.media))addImage({media:a.metadata.media});
  mediaBox.append(button('Adicionar imagem',async()=>addImage()));
  const calendarBox=node('fieldset',null),calendarList=node('div',null),releaseRows=[];
  calendarBox.append(node('legend','Calendário de lançamentos'),node('p','Os lançamentos aparecem no calendário após a publicação da matéria.'),calendarList);
  form.append(calendarBox);
  function addRelease(item={}){
   if(releaseRows.length>=20)return;
   const box=node('div',null,{class:'nr-item'});calendarList.append(box);
   const key=field(box,'Identificador do jogo / edição','releaseKey',item.key??'');
   const title=field(box,'Nome do lançamento','releaseTitle',item.title??'');
   const date=field(box,'Data de lançamento','releaseDate',item.date??'','date');
   const state=field(box,'Estado','releaseStatus',item.status??'confirmed','select',[['confirmed','Confirmado'],['rumor','Rumor']]);
   const platforms=field(box,'Plataformas (separadas por vírgula)','releasePlatforms',(item.platforms??[]).join(', '));
   const source=field(box,'Fonte oficial ou evidência (HTTPS)','releaseSource',item.sourceUrl??'','url');
   const gameSlug=field(box,'Identificador do jogo no catálogo (opcional)','releaseGame',item.gameSlug??'');
   const row={key,title,date,state,platforms,source,gameSlug};releaseRows.push(row);
   box.append(button('Remover lançamento',async()=>{releaseRows.splice(releaseRows.indexOf(row),1);box.remove();}));
  }
  for(const item of a?.metadata?.releaseEvents??[])addRelease(item);
  calendarBox.append(button('Vincular lançamento',async()=>addRelease()));
  const consoleRecords=await request('records?kind=console');
  const consoleLink=field(form,'Console relacionado','consoleLink',a?.metadata?.console??'','select',
    [['','Nenhum'],...consoleRecords.filter(r=>r.state==='published').map(r=>[r.slug,r.payload.title])]);
  const profiles=await request('records?kind=profile');
  const profileLink=field(form,'Integrante da equipe','profileLink',a?.metadata?.profile??'','select',
   [['','Sem integrante'],...profiles.filter(r=>r.state==='published').map(r=>[r.slug,r.payload.title])]);
  const games=await request('records?kind=game');
  const gameLink=field(form,'Jogo relacionado','gameLink',a?.metadata?.game??'','select',
   [['','Sem jogo'],...games.filter(r=>r.state==='published').map(r=>[r.payload.title,r.payload.title])]);
  const meta=field(form,'Fontes, relações e SEO (JSON)','metadata',JSON.stringify(a?.metadata??{sources:[],platforms:[],tags:[],related:[],score:null,evaluation:''},null,2),'textarea');meta.className='nr-json';
  function readMetadata(){
   const m=JSON.parse(meta.value);
   m.releaseEvents=releaseRows.map(r=>({key:r.key.value.trim(),title:r.title.value.trim(),date:r.date.value,status:r.state.value,
    platforms:r.platforms.value.split(',').map(v=>v.trim()).filter(Boolean),sourceUrl:r.source.value.trim(),gameSlug:r.gameSlug.value.trim()}));
   m.console=consoleLink.value;m.profile=profileLink.value;m.game=gameLink.value;
   m.media=null;m.mediaLayout=layout.value;
   m.mediaItems=rows.filter(r=>r.select.value).map(r=>({media:r.select.value,after:r.after.value===''?null:Number(r.after.value)-1}));
   return m;
  }
  const save=node('button','Salvar rascunho',{type:'submit'});form.append(save);if(a&&a.state!=='draft'&&a.state!=='published')save.disabled=true;
  if(a?.state==='published')save.textContent='Propor correção';
  form.onsubmit=e=>{e.preventDefault();run(async()=>{const article={slug:slug.value,title:title.value,summary:summary.value,body:body.value,type:type.value,factState:fact.value,metadata:readMetadata()};
   if(a?.state==='published'){
    const reason=prompt('Motivo da correção');if(!reason)return;
    await request('propose',{article,slug:slug.value,revision:a.revision,reason});status('Correção enviada para decisão.');return;
   }
   const result=await request(a?'edit':'create',{article,slug:slug.value,revision:a?.revision});await articleForm(result.slug);status('Rascunho salvo.');});};
  c.append(form);
  if(a){
   c.append(node('p','Estado: '+a.state+' · revisão '+a.revision));
   c.append(button('Histórico',async()=>{const hist=await request('history?key='+encodeURIComponent(a.slug));c.append(node('pre',JSON.stringify(hist,null,2)));}));
   const actions=node('div',null,{class:'nr-actions'});
   const available={draft:[['submit','Enviar à revisão']],review:[['review','Registrar parecer'],['return','Devolver'],['approve','Aprovar']],approved:[['publish','Publicar'],['schedule','Agendar'],['return','Devolver']],published:[['archive','Arquivar']]}[a.state]??[];
   for(const [action,label] of available)actions.append(button(label,async()=>{
    let detail={};
    if(action==='review'){const notes=prompt('Parecer editorial');if(!notes)return;detail={passed:confirm('O conteúdo passou na revisão?'),notes};}
    if(action==='return'||action==='archive'){const reason=prompt('Motivo');if(!reason)return;detail={reason};}
    if(action==='schedule'){const at=prompt('Data e hora ISO com fuso, ex. 2027-01-10T12:00:00-03:00');if(!at)return;detail={at};}
    if((action==='approve'||action==='publish')&&!confirm(label+' esta revisão?'))return;
    const payload={slug:a.slug,action,revision:a.revision,detail};
    try{await request('action',payload);}catch(e){
     if(e.code!=='SEPARATION'||role!=='admin')throw e;
     if(!confirm('Autorizar exceção de responsável único? A justificativa ficará na auditoria.'))return;
     const reason=prompt('Justificativa da exceção (mínimo 12 caracteres)');
     if(!reason||reason.trim().length<12)return;
     await request('action',{...payload,detail:{...detail,overrideReason:reason.trim()}});
    }
    await articleForm(a.slug);status('Ação registrada.');
   }));c.append(actions);
  }
  c.append(button('Voltar',()=>show('Matérias')));
 }
 async function session(){const r=await fetch('/api/cms/auth/session');if(!r.ok)return;const data=await r.json();csrf=data.csrf;role=data.role;
  el('nr-login').hidden=true;el('nr-workspace').hidden=false;await show('Matérias');}
 el('nr-login-form').onsubmit=e=>{e.preventDefault();run(async()=>{
  const f=new FormData(e.target),r=await fetch('/api/cms/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(f))});
  if(!r.ok)throw Error('Acesso negado ou temporariamente limitado.');e.target.reset();await session();
 });};
 run(session);
})();
