'use strict';
(() => {
 const entries=[
 ['Menus e Navegação','Menus & Navigation','Menús y navegación'],['Cabeçalho','Header','Encabezado'],['Rodapé','Footer','Pie de página'],['Visível','Visible','Visible'],['Editar opção','Edit item','Editar opción'],['Prévia das alterações','Preview changes','Vista previa de cambios'],['Idioma da prévia','Preview language','Idioma de vista previa'],['Publicar menus','Publish menus','Publicar menús'],['Restaurar padrão','Restore defaults','Restaurar valores predeterminados'],['Nome em português','Portuguese label','Nombre en portugués'],['Nome em inglês','English label','Nombre en inglés'],['Nome em espanhol','Spanish label','Nombre en español'],['Destino (URL HTTPS ou caminho /...)','Destination (HTTPS URL or /path)','Destino (URL HTTPS o ruta /...)'],['Submenu de','Submenu of','Submenú de'],['Menu principal','Main menu','Menú principal'],['Grupo do rodapé','Footer group','Grupo del pie de página'],['Nenhuma opção visível.','No visible items.','Ninguna opción visible.'],['Nenhuma opção cadastrada.','No menu items.','Ninguna opción registrada.'],['Edite o cabeçalho e o rodapé separadamente. Ocultar um link não exclui a página.','Edit the header and footer separately. Hiding a link does not delete the page.','Edita el encabezado y el pie de página por separado. Ocultar un enlace no elimina la página.'],
 ['Idioma','Language','Idioma'],['Idioma da interface','Interface language','Idioma de la interfaz'],
 ['Estatísticas','Analytics','Estadísticas'],['Período','Period','Período'],['Versões em inglês e espanhol','English and Spanish versions','Versiones en inglés y español'],
 ['Pronta para revisão e publicação','Ready for review and publication','Lista para revisión y publicación'],['Conferi a tradução com o original atual','Checked against the current original','Verifiqué la traducción con el original actual'],
 ['Painel','Dashboard','Panel'],['Operação','Operations','Operación'],['Matérias','Articles','Artículos'],['Correções','Corrections','Correcciones'],
 ['Radar','Radar','Radar'],['Tarefas','Tasks','Tareas'],['Fontes','Sources','Fuentes'],['Mídia','Media','Medios'],
 ['Autorizações de mídia','Media permissions','Permisos de medios'],['Assessorias','Press contacts','Prensa'],
 ['Eventos','Events','Eventos'],['Lançamentos','Releases','Lanzamientos'],['Consoles','Consoles','Consolas'],
 ['Jogos','Games','Juegos'],['Equipe','Team','Equipo'],['Empresas','Companies','Empresas'],
 ['Curadoria','Curation','Curaduría'],['Traduções','Translations','Traducciones'],['Aparência','Appearance','Apariencia'],['Design system','Design system','Sistema de diseño'],
 ['Configurações','Settings','Configuración'],['Usuários','Users','Usuarios'],['Auditoria','Audit log','Auditoría'],
 ['Redação · Gameshow','Gameshow newsroom','Redacción · Gameshow'],['Gameshow · Estúdio editorial','Gameshow · Editorial studio','Gameshow · Estudio editorial'],
 ['Ver portal','View site','Ver portal'],['Acessar redação','Newsroom sign-in','Acceder a redacción'],['Usuário','Username','Usuario'],
 ['Senha','Password','Contraseña'],['Entrar','Sign in','Entrar'],['Sair','Sign out','Salir'],['Alterar senha','Change password','Cambiar contraseña'],
 ['Nova matéria','New article','Nuevo artículo'],['Editar matéria','Edit article','Editar artículo'],['Título','Title','Título'],
 ['Resumo','Summary','Resumen'],['Tipo','Type','Tipo'],['Fontes e publicação','Sources and publishing','Fuentes y publicación'],
 ['Fontes','Sources','Fuentes'],['Nome da fonte','Source name','Nombre de la fuente'],['URL HTTPS','HTTPS URL','URL HTTPS'],
 ['Evidência / trecho de referência','Evidence / reference excerpt','Evidencia / fragmento'],['Autor','Author','Autor'],
 ['Data da fonte','Source date','Fecha de la fuente'],['Data da consulta','Access date','Fecha de consulta'],
 ['Justificativa da nota','Score rationale','Justificación de la nota'],['Salvar rascunho','Save draft','Guardar borrador'],
 ['Salvar registro','Save record','Guardar registro'],['Salvar tradução','Save translation','Guardar traducción'],
 ['Novo registro','New record','Nuevo registro'],['Editar','Edit','Editar'],['Abrir','Open','Abrir'],['Voltar','Back','Volver'],
 ['Adicionar item','Add item','Añadir elemento'],['Remover','Remove','Eliminar'],['Identificador','Identifier','Identificador'],
 ['Estado do cadastro','Record status','Estado del registro'],['Rascunho','Draft','Borrador'],['Publicado','Published','Publicado'],
 ['Arquivado','Archived','Archivado'],['Imagens da matéria','Article images','Imágenes del artículo'],['Sem imagem','No image','Sin imagen'],
 ['Buscar imagem por nome ou crédito','Search by name or credit','Buscar por nombre o crédito'],
 ['Adicionar imagem','Add image','Añadir imagen'],['Enviar imagem','Upload image','Subir imagen'],
 ['Matéria original','Original article','Artículo original'],['Idioma de destino','Target language','Idioma de destino'],
 ['Título traduzido','Translated title','Título traducido'],['Resumo traduzido','Translated summary','Resumen traducido'],
 ['Texto traduzido','Translated text','Texto traducido'],['Nova tradução','New translation','Nueva traducción'],
 ['Abrir prévia','Open preview','Abrir vista previa'],['Ativar tema','Activate theme','Activar tema'],
 ['Tema ativo','Active theme','Tema activo'],['Novo console','New console','Nueva consola'],
 ['Ficha técnica','Technical specifications','Ficha técnica'],['História','History','Historia'],['Jogos marcantes','Notable games','Juegos destacados'],
 ['Enviar à revisão','Submit for review','Enviar a revisión'],['Publicar','Publish','Publicar'],['Agendar','Schedule','Programar']
 ];
 entries.push(...(window.GSAdminGuide?.translations??[]));
 const dict=new Map(entries.map(([pt,en,es])=>[pt,{en,es}]));
 let lang='pt-BR';try{lang=localStorage.getItem('gs-admin-language')??lang}catch{}
 if(!['pt-BR','en','es'].includes(lang))lang='pt-BR';
 const originals=new WeakMap();
 const translate=s=>dict.get(s)?.[lang]??s;
 function refresh(){
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=walker.nextNode()){
   if(n.parentElement?.closest('script,style,textarea,option[data-value-original],[data-menu-copy]'))continue;
   const original=originals.get(n)??n.nodeValue;
   originals.set(n,original);n.nodeValue=translate(original);
  }
  document.documentElement.lang=lang;
 }
 function make(s){const n=document.createTextNode(s);originals.set(n,s);n.nodeValue=translate(s);return n;}
 document.addEventListener('DOMContentLoaded',()=>{
  const header=document.querySelector('.nr-header');if(!header)return;
  const control=document.createElement('div');control.className='nr-language-control';
  control.setAttribute('role','group');control.setAttribute('aria-label','Idioma da interface');
  const flags={
   'pt-BR':[['rect',{width:24,height:16,fill:'#229443'}],['path',{d:'M12 2 22 8 12 14 2 8Z',fill:'#ffdf35'}],['circle',{cx:12,cy:8,r:4,fill:'#234b9b'}],['path',{d:'M8.3 7.3Q12 6.8 15.7 9',fill:'none',stroke:'#fff','stroke-width':1}]],
   en:[['rect',{width:24,height:16,fill:'#fff'}],...Array.from({length:7},(_,n)=>['rect',{y:n*2.46,width:24,height:1.23,fill:'#b82d3b'}]),['rect',{width:10,height:8.6,fill:'#294479'}],...Array.from({length:6},(_,n)=>['circle',{cx:2+(n%3)*3,cy:2+Math.floor(n/3)*3.5,r:.65,fill:'#fff'}])],
   es:[['rect',{width:24,height:16,fill:'#aa182b'}],['rect',{y:4,width:24,height:8,fill:'#f6c842'}],['path',{d:'M6 6h3v3l-1.5 1.5L6 9Z',fill:'#a93236'}]]
  };
  const buttons=[];
  function update(){
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.language===lang));
   control.setAttribute('aria-label',translate('Idioma da interface'));
  }
  for(const [value,label] of [['pt-BR','Português'],['en','English'],['es','Español']]){
   const button=document.createElement('button');button.type='button';button.className='nr-language-button';
   button.dataset.language=value;button.setAttribute('aria-label',label);button.title=label;
   const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
   svg.setAttribute('viewBox','0 0 24 16');svg.setAttribute('aria-hidden','true');
   for(const [tag,attrs] of flags[value]){
    const shape=document.createElementNS(ns,tag);for(const [key,val] of Object.entries(attrs))shape.setAttribute(key,String(val));svg.append(shape);
   }
   const short=document.createElement('span');short.textContent=value==='pt-BR'?'PT':value.toUpperCase();
   button.append(svg,short);button.addEventListener('click',()=>{
    lang=value;try{localStorage.setItem('gs-admin-language',lang)}catch{}refresh();update();
   });buttons.push(button);control.append(button);
  }
  header.append(control);update();
  const version=header.querySelector('.nr-version-info');
  if(version){
   document.addEventListener('pointerdown',e=>{if(!version.contains(e.target))version.open=false;});
   version.addEventListener('keydown',e=>{if(e.key==='Escape'&&version.open){version.open=false;version.querySelector('summary').focus();}});
  }
  refresh();
 });
 window.GSAdminI18n={make,translate,refresh};
})();
