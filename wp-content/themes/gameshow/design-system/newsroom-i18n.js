'use strict';
(() => {
 const entries=[
 ['Idioma','Language','Idioma'],['Idioma da interface','Interface language','Idioma de la interfaz'],
 ['Estatísticas','Analytics','Estadísticas'],['Período','Period','Período'],['Versões em inglês e espanhol','English and Spanish versions','Versiones en inglés y español'],
 ['Pronta para revisão e publicação','Ready for review and publication','Lista para revisión y publicación'],['Conferi a tradução com o original atual','Checked against the current original','Verifiqué la traducción con el original actual'],
 ['Painel','Dashboard','Panel'],['Operação','Operations','Operación'],['Matérias','Articles','Artículos'],['Correções','Corrections','Correcciones'],
 ['Radar','Radar','Radar'],['Tarefas','Tasks','Tareas'],['Fontes','Sources','Fuentes'],['Mídia','Media','Medios'],
 ['Autorizações de mídia','Media permissions','Permisos de medios'],['Assessorias','Press contacts','Prensa'],
 ['Eventos','Events','Eventos'],['Lançamentos','Releases','Lanzamientos'],['Consoles','Consoles','Consolas'],
 ['Jogos','Games','Juegos'],['Equipe','Team','Equipo'],['Empresas','Companies','Empresas'],
 ['Curadoria','Curation','Curaduría'],['Traduções','Translations','Traducciones'],['Aparência','Appearance','Apariencia'],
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
   if(n.parentElement?.closest('script,style,textarea,option[data-value-original]'))continue;
   const original=originals.get(n)??n.nodeValue;
   originals.set(n,original);n.nodeValue=translate(original);
  }
  document.documentElement.lang=lang;
 }
 function make(s){const n=document.createTextNode(s);originals.set(n,s);n.nodeValue=translate(s);return n;}
 document.addEventListener('DOMContentLoaded',()=>{
  const header=document.querySelector('.nr-header');if(!header)return;
  const select=document.createElement('select');select.className='nr-language';select.setAttribute('aria-label','Idioma da interface');
  for(const [value,label] of [['pt-BR','Português'],['en','English'],['es','Español']]){
   const option=document.createElement('option');option.value=value;option.textContent=label;option.dataset.valueOriginal=value;select.append(option);
  }
  const control=document.createElement('div');control.className='nr-language-control';
  const label=document.createElement('span');label.className='nr-language-label';label.append(make('Idioma'));
  control.append(label,select);select.value=lang;header.append(control);
  select.onchange=()=>{lang=select.value;try{localStorage.setItem('gs-admin-language',lang)}catch{}refresh();};
  refresh();
 });
 window.GSAdminI18n={make,translate,refresh};
})();
