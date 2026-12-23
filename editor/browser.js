import {subjectMedia} from '../cms/article-media-scope.mjs';
import {blockLabels,validateBlock,blockReferences} from './blocks.mjs';
import {Editor,Node} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {validateDocument,documentText,safeEditorLink} from './document.mjs';
import {mediaMatchesGame,mediaGames} from '../cms/game-media.mjs';

const el=(tag,text,attrs={})=>{
 const n=document.createElement(tag);if(text!=null)n.textContent=text;
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;
};
const safeAsset=p=>typeof p==='string'&&/^\/(?:cms-media\/[a-f0-9]{64}\.(?:png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(p);
const button=(label,fn)=>{const b=el('button',label,{type:'button'});b.onclick=fn;return b;};
const usable=r=>r.state==='published'&&r.payload?.verified&&r.payload.proof&&r.payload.license&&safeAsset(r.payload.assetPath);

export function mount({body,title,summary,layout,rows,available,mediaBox,initial,type,cover=null,game='',consoleId='',canLink=false,linkMedia=null,offers=[],videos=[],articles=[],games=[]}){
 const library=available.filter(usable),byId=new Map(library.map(r=>[r.slug,r.payload]));
 let selectedGame=game,selectedConsole=consoleId;
 const root=el('section',null,{class:'nr-rich'}),toolbar=el('div',null,{class:'nr-rich-toolbar',role:'toolbar','aria-label':'Formatação do texto'});
 const canvas=el('div',null,{class:'nr-rich-canvas'}),workspace=el('div',null,{class:'nr-rich-workspace'});
 const side=el('aside',null,{class:'nr-rich-library','aria-label':'Biblioteca de imagens'});
 const search=el('input',null,{type:'search',placeholder:'Buscar imagens','aria-label':'Buscar imagens'});
 const tiles=el('div',null,{class:'nr-rich-tiles'});
 side.append(el('h3','Biblioteca de imagens'),el('p','Selecione uma miniatura para inserir no cursor. Para mover uma imagem, use Arrastar, Subir ou Descer.'),search,tiles);
 const scope=el('select',null,{'aria-label':'Escopo da biblioteca'});
 scope.append(el('option','Vinculadas ao assunto',{value:'related'}),el('option','Toda a biblioteca',{value:'all'}));
 const libraryStatus=el('p','',{role:'status','aria-live':'polite'});
 side.insertBefore(scope,tiles);side.append(libraryStatus);
 const browse=button('Explorar biblioteca',()=>window.GSMediaBrowser?.open({records:available,game:selectedGame,subjectIds:subjectMedia(library,{game:selectedGame,consoleId:selectedConsole,title:title.value,games}).map(r=>r.slug),canLink:canLink&&!!linkMedia,onLink:linkMedia,onSelect:id=>insert(id)}));
 side.insertBefore(browse,search);

 const preview=el('section',null,{class:'nr-rich-preview'}),previewBody=el('div',null,{class:'nr-rich-preview-body'});
 const size=el('select',null,{'aria-label':'Dispositivo da prévia'});
 size.append(el('option','Desktop',{value:'desktop'}),el('option','Celular',{value:'mobile'}));
 preview.append(el('h3','Prévia ao vivo'),size,previewBody);
 const view=el('select',null,{'aria-label':'Modo de edição'});
 for(const [v,t] of [['edit','Edição'],['split','Edição e prévia'],['preview','Prévia']])view.append(el('option',t,{value:v}));
 const top=el('div',null,{class:'nr-rich-top'}),count=el('span','',{class:'nr-rich-count'});
 top.append(el('h2','Editor de conteúdo'),view,count);
 const surface=el('div',null,{class:'nr-rich-surface'});surface.append(toolbar,canvas);
 workspace.append(surface,side,preview);root.append(top,workspace);
 body.parentElement.after(root);body.parentElement.hidden=true;
 // The existing media panel remains available for cover and gallery settings.
 let editor,dirty=false;
 const imageNode=Node.create({
  name:'editorialImage',group:'block',atom:true,draggable:false,selectable:true,
  addAttributes(){return {media:{default:''},caption:{default:''},alt:{default:''}};},
  parseHTML(){return [{tag:'figure[data-editorial-media]',getAttrs:e=>({media:e.dataset.editorialMedia})}];},
  renderHTML({node}){return ['figure',{'data-editorial-media':node.attrs.media}];},
  addNodeView(){return ({node,updateAttributes,getPos})=>{
   const dom=el('figure',null,{class:'nr-rich-image',contenteditable:'false','data-media':node.attrs.media});
   const controls=el('div',null,{class:'nr-rich-image-controls'});
   const handle=button('⠿ Arrastar',()=>{});
   handle.className='nr-rich-drag-handle';
   handle.setAttribute('aria-label','Arrastar imagem para outra posição');
   handle.title='Segure e arraste para outra posição';
   handle.onpointerdown=e=>startImageDrag(e,handle,getPos);
   controls.append(handle,button('↑ Subir',()=>moveAdjacent(getPos(),-1)),
    button('↓ Descer',()=>moveAdjacent(getPos(),1)));
   dom.append(controls);
   const p=byId.get(node.attrs.media);
   if(p)dom.append(el('img',null,{src:p.assetPath,alt:node.attrs.alt||p.alt||''}));
   else dom.append(el('p','Imagem indisponível na biblioteca · '+node.attrs.media));
   const caption=el('input',null,{placeholder:'Legenda opcional','aria-label':'Legenda da imagem',maxlength:'500'});
   caption.value=node.attrs.caption||'';caption.oninput=()=>updateAttributes({caption:caption.value});
   const alt=el('input',null,{placeholder:'Texto alternativo','aria-label':'Texto alternativo da imagem',maxlength:'220'});
   alt.value=node.attrs.alt||p?.alt||'';alt.oninput=()=>updateAttributes({alt:alt.value});
   dom.append(caption,alt,el('small',p?.credit||''),button('Remover imagem',()=>{
    const pos=getPos();if(typeof pos==='number')editor.commands.deleteRange({from:pos,to:pos+1});
   }));
   return {dom,stopEvent:e=>!!e.target?.closest?.('button,input,.nr-rich-image-controls'),ignoreMutation:()=>true};
  };}
 });
 function blockSummary(kind,d){
  const box=el('div',null,{class:'nr-block-summary'});
  if(kind==='gallery'){
   for(const id of d.media??[]){const p=byId.get(id);if(p)box.append(el('img',null,{src:p.assetPath,alt:p.alt||'',width:'120'}));}
   if(d.caption)box.append(el('p',d.caption));
  }else if(kind==='callout'){box.append(el('h3',d.title),el('p',d.text));}
  else if(kind==='editions'){for(const r of d.rows??[])box.append(el('p',r.name+' · '+r.features));}
  else if(kind==='video')box.append(el('p',videos.find(r=>r.slug===d.rights)?.payload.channel||d.url));
  else if(kind==='related'){for(const id of d.articles??[])box.append(el('p',articles.find(r=>r.slug===id)?.title||id));}
  else {for(const id of kind==='prices'?(d.offers??[]):[d.offer]){
   const p=offers.find(r=>r.slug===id)?.payload;box.append(el('p',p?p.title+' · '+p.store+' · '+p.price+' '+p.currency:id));
  }}
  return box;
 }
 const blockNode=Node.create({
  name:'editorialBlock',group:'block',atom:true,draggable:false,
  addAttributes(){return {kind:{default:''},data:{default:{}}};},
  renderHTML({node}){return ['section',{'data-editorial-block':node.attrs.kind}];},
  addNodeView(){return ({node,updateAttributes,getPos})=>{
   const dom=el('section',null,{class:'nr-rich-block',contenteditable:'false'});
   function draw(){
    dom.replaceChildren(el('strong',blockLabels[node.attrs.kind]||'Bloco'));
    dom.append(blockSummary(node.attrs.kind,node.attrs.data));
    dom.append(button('Editar bloco',async()=>{
     const data=await editBlock(node.attrs.kind,node.attrs.data);
     if(data)updateAttributes({data});
    }),button('Subir',()=>moveAdjacent(getPos(),-1)),button('Descer',()=>moveAdjacent(getPos(),1)),
    button('Remover',()=>{const pos=getPos();if(typeof pos==='number')editor.commands.deleteRange({from:pos,to:pos+1});}));
   }
   draw();return {dom,update(n){if(n.type!==node.type)return false;node=n;draw();return true;},
    stopEvent:e=>!!e.target?.closest?.('button'),ignoreMutation:()=>true};
  };}
 });
 async function editBlock(kind,initial={}){
  return new Promise(resolve=>{
   const dialog=el('dialog',null,{class:'nr-block-dialog'}),form=el('form',null);
   form.append(el('h2',blockLabels[kind]));
   const fields={};
   function input(key,label,value='',choices=null,multi=false){
    const labelNode=el('label',label),field=choices?el('select',null,{...(multi?{multiple:'multiple'}:{})}):el('textarea',null,{rows:'2'});
    if(choices){if(!multi)field.append(el('option','Selecione',{value:''}));
     for(const [id,name] of choices){const option=el('option',name,{value:id});option.selected=multi?(value??[]).includes(id):value===id;field.append(option);}
    }else field.value=value;
    labelNode.append(field);form.append(labelNode);fields[key]=()=>multi?[...field.selectedOptions].map(o=>o.value):field.value.trim();return field;
   }
   const choices=(list,label)=>list.map(r=>[r.slug,label(r)]);
   if(kind==='gallery'){
    const relevant=subjectMedia(library,{game:selectedGame,consoleId:selectedConsole,title:title.value,games});
    const selected=new Set(initial.media??[]);
    const select=input('media','Imagens vinculadas ao assunto (2 a 12)',initial.media??[],
      choices(library.filter(r=>relevant.includes(r)||selected.has(r.slug)),r=>r.payload.title||r.slug),true);
    const label=el('label','Mostrar toda a biblioteca '),all=el('input',null,{type:'checkbox'});
    label.append(all);form.append(label);
    all.onchange=()=>{
     const current=new Set([...select.selectedOptions].map(o=>o.value));
     select.replaceChildren(...library.filter(r=>all.checked||relevant.includes(r)||current.has(r.slug)).map(r=>{
      const opt=el('option',r.payload.title||r.slug,{value:r.slug});opt.selected=current.has(r.slug);return opt;
     }));
    };
    input('caption','Legenda',initial.caption||'');
   }
   if(kind==='video'){input('url','URL original do YouTube ou Vimeo',initial.url||'');input('rights','Permissão verificada',initial.rights||'',choices(videos,r=>r.payload.channel));}
   if(kind==='prices'||kind==='purchase'){
    const opts=choices(offers,r=>r.payload.title+' · '+r.payload.store);
    if(kind==='prices')input('offers','Ofertas',initial.offers??[],opts,true);
    else input('offer','Oferta',initial.offer||'',opts);
   }
   if(kind==='related')input('articles','Matérias publicadas',initial.articles??[],choices(articles,r=>r.title),true);
   if(kind==='callout'){input('title','Título',initial.title||'');input('text','Texto',initial.text||'');}
   if(kind==='editions')input('rows','Uma edição por linha, no formato Nome | Recursos',(initial.rows??[]).map(r=>r.name+' | '+r.features).join('\n'));
   const error=el('p','',{role:'alert'});
   form.append(error,el('button','Salvar bloco',{type:'submit'}),button('Cancelar',()=>dialog.close()));
   form.onsubmit=e=>{e.preventDefault();try{
    const data=Object.fromEntries(Object.entries(fields).map(([k,fn])=>[k,fn()]));
    if(kind==='editions')data.rows=data.rows.split('\n').filter(Boolean).map(line=>{const [name,...rest]=line.split('|');return {name:name.trim(),features:rest.join('|').trim()};});
    const valid=validateBlock(kind,data);dialog.remove();resolve(valid);
   }catch(err){error.textContent=err.message;}};
   dialog.onclose=()=>{dialog.remove();resolve(null);};dialog.append(form);document.body.append(dialog);dialog.showModal();
  });
 }
 // Move complete top-level blocks, keeping all image attributes intact.
 function blocks(){
  const result=[];
  editor.state.doc.forEach((n,offset)=>result.push({node:n,pos:offset,end:offset+n.nodeSize,dom:editor.view.nodeDOM(offset)}));
  return result;
 }
 function moveImage(from,target){
  if(typeof from!=='number'||typeof target!=='number'||from===target)return;
  const n=editor.state.doc.nodeAt(from);
  if(!n||!['editorialImage','editorialBlock'].includes(n.type.name)||target===from+n.nodeSize)return;
  const tr=editor.state.tr.delete(from,from+n.nodeSize);
  const at=tr.mapping.map(target);
  tr.insert(at,n);editor.view.dispatch(tr);
  count.textContent='Imagem movida.';
 }
 function moveAdjacent(from,direction){
  const list=blocks(),i=list.findIndex(b=>b.pos===from);
  if(i<0||!list[i+direction]){count.textContent='A imagem já está no limite do texto.';return;}
  moveImage(from,direction<0?list[i-1].pos:list[i+1].end);
 }
 function startImageDrag(e,handle,getPos){
  if(e.button!==0||!e.isPrimary)return;
  e.preventDefault();
  const from=getPos();if(typeof from!=='number')return;
  const marker=el('div',null,{class:'nr-rich-drop-marker','aria-hidden':'true'});
  document.body.append(marker);handle.setPointerCapture(e.pointerId);
  let target=null,y=e.clientY,frame=0;
  function locate(){
   const rect=canvas.getBoundingClientRect();
   const list=blocks().filter(b=>b.dom?.nodeType===1&&b.pos!==from);
   if(!list.length){target=null;marker.hidden=true;return;}
   let best=null;
   for(const b of list){
    const r=b.dom.getBoundingClientRect();
    for(const [p,edge] of [[b.pos,r.top],[b.end,r.bottom]]){
     const distance=Math.abs(y-edge);
     if(!best||distance<best.distance)best={p,edge,distance};
    }
   }
   target=best.p;marker.hidden=false;
   marker.style.left=Math.max(0,rect.left+8)+'px';
   marker.style.width=Math.max(0,rect.width-16)+'px';
   marker.style.top=best.edge+'px';
  }
  function tick(){
   const margin=70,delta=y<margin?-12:y>window.innerHeight-margin?12:0;
   if(delta){window.scrollBy(0,delta);locate();}
   frame=requestAnimationFrame(tick);
  }
  function move(ev){if(ev.pointerId!==e.pointerId)return;y=ev.clientY;locate();}
  function finish(ev){
   if(ev.pointerId!==e.pointerId)return;
   cancelAnimationFrame(frame);marker.remove();
   handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);
   handle.removeEventListener('pointercancel',cancel);handle.removeEventListener('lostpointercapture',cancel);
   if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);
   if(target!==null)moveImage(from,target);
  }
  function cancel(ev){target=null;finish(ev);}
  handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);
  handle.addEventListener('pointercancel',cancel);handle.addEventListener('lostpointercapture',cancel);
  locate();frame=requestAnimationFrame(tick);
 }
 function insert(media,pos=null){
  if(!byId.has(media))return;
  const doc=editor.getJSON(),exists=JSON.stringify(doc).includes('"media":"'+media+'"');
  if(exists){count.textContent='Esta imagem já está no texto.';return;}
  const legacyRows=rows.filter(r=>r.select.value);
  if(legacyRows.length){
   const nodes=legacyRows.filter(r=>!JSON.stringify(doc).includes('"media":"'+r.select.value+'"')).map(r=>({type:'editorialImage',attrs:{media:r.select.value,caption:r.caption?.value||'',alt:r.alt?.value||''}}));
   if(nodes.length)editor.commands.insertContentAt(0,nodes);
   for(const r of rows)r.box.remove();rows.splice(0);
  }
  const n={type:'editorialImage',attrs:{media,caption:'',alt:''}};
  if(pos===null)editor.chain().focus().insertContent(n).run();
  else editor.chain().focus().insertContentAt(pos,n).run();
  if(layout)layout.value='inline';
 }
 const legacy=()=>{
  const paragraphs=body.value.split('\n').filter(Boolean).map(text=>({type:'paragraph',content:[{type:'text',text}]}));
  const inline=layout?.value==='inline';
  if(inline){
   const selected=rows.filter(r=>r.select.value);
   for(const [i,row] of selected.entries()){
    const after=row.after.value===''?Math.max(0,Math.floor((i+1)*paragraphs.filter(n=>n.type==='paragraph').length/(selected.length+1))-1):Number(row.after.value)-1;
    const positions=paragraphs.map((p,j)=>p.type==='paragraph'?j:-1).filter(j=>j>=0);
    const at=positions[Math.min(after,positions.length-1)]??-1;
    paragraphs.splice(at+1,0,{type:'editorialImage',attrs:{media:row.select.value,caption:row.caption?.value||'',alt:row.alt?.value||''}});
   }
   if(selected.length){for(const row of rows)row.box.remove();rows.splice(0);layout.value='inline';}
  }
  return {type:'doc',content:paragraphs.length?paragraphs:[{type:'paragraph'}]};
 };
 if(initial&&layout?.value==='inline'){for(const r of rows)r.box.remove();rows.splice(0);}
 const content=initial??legacy();
 editor=new Editor({element:canvas,injectCSS:false,extensions:[StarterKit.configure({
  heading:{levels:[2,3,4]},code:false,codeBlock:false,hardBreak:true,blockquote:true,
  horizontalRule:false,strike:false,link:{openOnClick:false,autolink:false,protocols:['https'],
   isAllowedUri:url=>!!safeEditorLink(url)},underline:true
 }),imageNode,blockNode],content,editorProps:{
  attributes:{class:'nr-rich-content',role:'textbox','aria-label':'Texto da matéria','aria-multiline':'true'},
  handleDrop:(view,event)=>{
   const id=event.dataTransfer?.getData('application/x-gameshow-media');
   if(!id||!byId.has(id))return false;
   event.preventDefault();const pos=view.posAtCoords({left:event.clientX,top:event.clientY});
   insert(id,pos?.pos??null);return true;
  },
  transformPastedHTML:html=>{
   const parsed=new DOMParser().parseFromString(html,'text/html');
   parsed.querySelectorAll('script,style,iframe,object,embed,img,svg,math').forEach(n=>n.remove());
   for(const n of parsed.body.querySelectorAll('*')){
    for(const a of [...n.attributes])if(!(n.tagName==='A'&&a.name==='href'&&safeEditorLink(a.value)))n.removeAttribute(a.name);
   }
   return parsed.body.innerHTML;
  }
 },onUpdate:()=>{dirty=true;update();},onSelectionUpdate:()=>updateToolbar()});
 function updateToolbar(){
  for(const b of toolbar.querySelectorAll('[data-mark]'))b.setAttribute('aria-pressed',String(editor?.isActive(b.dataset.mark)));
 }
 function update(){
  const doc=editor.getJSON(),text=documentText(doc);
  body.value=text;
  count.textContent=text.trim().split(/\s+/).filter(Boolean).length+' palavras · '+Math.max(1,Math.ceil(text.trim().split(/\s+/).filter(Boolean).length/200))+' min de leitura';
  updateToolbar();renderPreview();
 }
 function format(label,mark,command){
  const b=button(label,()=>{command();updateToolbar();});
  b.onmousedown=e=>e.preventDefault();if(mark)b.dataset.mark=mark;toolbar.append(b);
 }
 format('B','bold',()=>editor.chain().focus().toggleBold().run());
 format('I','italic',()=>editor.chain().focus().toggleItalic().run());
 format('S','underline',()=>editor.chain().focus().toggleUnderline().run());
 toolbar.children[0].setAttribute('aria-label','Negrito');toolbar.children[1].setAttribute('aria-label','Itálico');toolbar.children[2].setAttribute('aria-label','Sublinhado');
 format('Link','link',async()=>{
  const url=await GSDialog.input('URL HTTPS ou caminho interno. Deixe vazio para remover.',editor.getAttributes('link').href||'');
  if(url===null)return;if(!url){editor.chain().focus().unsetLink().run();return;}
  const href=safeEditorLink(url);if(!href){count.textContent='Link inválido.';return;}
  editor.chain().focus().extendMarkRange('link').setLink({href}).run();
 });
 format('Parágrafo',null,()=>editor.chain().focus().setParagraph().run());
 for(const level of [2,3,4])format('Título '+level,null,()=>editor.chain().focus().toggleHeading({level}).run());
 format('Lista','bulletList',()=>editor.chain().focus().toggleBulletList().run());
 format('Lista numerada','orderedList',()=>editor.chain().focus().toggleOrderedList().run());
 format('Citação','blockquote',()=>editor.chain().focus().toggleBlockquote().run());
 const blockSelect=el('select',null,{'aria-label':'Tipo de bloco'});
 blockSelect.append(el('option','Inserir bloco',{value:''}));
 for(const [kind,label] of Object.entries(blockLabels))blockSelect.append(el('option',label,{value:kind}));
 blockSelect.onchange=async()=>{const kind=blockSelect.value;blockSelect.value='';if(!kind)return;
  const data=await editBlock(kind);if(data){editor.chain().focus().insertContent({type:'editorialBlock',attrs:{kind,data}}).run();if(layout)layout.value='inline';}
 };
 toolbar.append(blockSelect);
 format('Desfazer',null,()=>editor.chain().focus().undo().run());
 format('Refazer',null,()=>editor.chain().focus().redo().run());
 function drawTiles(){
  tiles.replaceChildren();
  const query=search.value.trim().toLocaleLowerCase();
  const relatedIds=new Set(subjectMedia(library,{game:selectedGame,consoleId:selectedConsole,title:title.value,games}).map(r=>r.slug));
  const related=r=>relatedIds.has(r.slug);
  const scoped=scope.value==='all'?library:library.filter(related);
  const matches=scoped.filter(r=>[r.slug,r.payload.title,r.payload.alt,r.payload.credit].join(' ').toLocaleLowerCase().includes(query));
  for(const r of matches){
   const card=el('div',null,{class:'nr-rich-tile'});
   const b=button('',()=>insert(r.slug));b.draggable=true;
   b.append(el('img',null,{src:r.payload.assetPath,alt:r.payload.alt||''}),el('span',r.payload.title||r.payload.alt||r.slug));
   b.ondragstart=e=>{e.dataTransfer.setData('application/x-gameshow-media',r.slug);e.dataTransfer.effectAllowed='copy';};
   card.append(b);
   if(canLink&&linkMedia&&selectedGame&&!mediaMatchesGame(r,selectedGame)){
    const link=button('Vincular ao jogo',async()=>{
     link.disabled=true;
     try{await linkMedia(r,selectedGame);libraryStatus.textContent='Imagem vinculada ao jogo.';drawTiles();}
     catch(e){libraryStatus.textContent=e.message||'Não foi possível vincular.';link.disabled=false;}
    });card.append(link);
   }
   tiles.append(card);
  }
  if(!matches.length){
   tiles.append(el('p',query?'Nenhuma imagem corresponde à busca.':
    'Nenhuma imagem autorizada vinculada ao assunto ou aos jogos citados no título. Cadastre a mídia ou consulte toda a biblioteca.'));
  }
 }

 function renderPreview(){
  if(view.value==='edit')return;
  previewBody.dataset.width=size.value;
  previewBody.replaceChildren(el('h2',title.value||'Título'),el('p',summary.value||''));
  // ProseMirror renders the same document as the editor. Clone only its content.
  const copy=canvas.querySelector('.nr-rich-content')?.cloneNode(true);
  if(!copy)return;
  copy.querySelectorAll('.nr-rich-image').forEach(figure=>{
   const caption=figure.querySelector('[aria-label="Legenda da imagem"]')?.value;
   const credit=figure.querySelector('small')?.textContent;
   if(caption||credit)figure.append(el('figcaption',[caption,credit].filter(Boolean).join(' · ')));
  });
  const coverId=cover?.value||'',coverImage=byId.get(coverId);
  if(coverId)copy.querySelectorAll('.nr-rich-image').forEach(n=>{if(n.dataset.media===coverId)n.remove();});
  const imageNodes=[...copy.querySelectorAll('.nr-rich-image')];
  if(coverImage){
   const figure=el('figure',null,{class:'nr-rich-image'});
   figure.append(el('img',null,{src:coverImage.assetPath,alt:coverImage.alt||''}));
   if(coverImage.credit)figure.append(el('figcaption',coverImage.credit));
   imageNodes.unshift(figure);copy.prepend(figure);
  }
  const mode=layout?.value||'auto';
  const gallery=mode==='gallery'||mode==='auto'&&imageNodes.length>1;
  const coverOnly=mode==='cover'||mode==='auto'&&imageNodes.length===1;
  if(gallery||coverOnly){
   const figures=imageNodes.map(n=>n.cloneNode(true));
   imageNodes.forEach(n=>n.remove());
   const frame=el('div',null,{class:'nr-preview-gallery'});
   figures.slice(0,coverOnly?1:12).forEach((n,i)=>{n.hidden=i!==0;frame.append(n);});
   if(gallery&&figures.length>1){
    let current=0;const controls=el('div',null,{class:'nr-preview-gallery-controls'});
    const show=i=>{current=(i+figures.length)%figures.length;figures.forEach((n,j)=>n.hidden=j!==current);};
    controls.append(button('←',()=>show(current-1)),button('→',()=>show(current+1)));frame.append(controls);
   }
   copy.prepend(frame);
  }
  copy.querySelectorAll('.nr-rich-block').forEach(n=>n.querySelectorAll('button').forEach(b=>b.remove()));
  copy.querySelectorAll('button,input,small').forEach(n=>n.remove());
  copy.querySelectorAll('[contenteditable],[draggable]').forEach(n=>{n.removeAttribute('contenteditable');n.removeAttribute('draggable');});
  previewBody.append(copy);
 }
 function changeView(){
  root.dataset.view=view.value;renderPreview();
 }
 view.onchange=changeView;size.onchange=renderPreview;search.oninput=drawTiles;scope.onchange=drawTiles;layout?.addEventListener('change',renderPreview);
 title.addEventListener('input',()=>{drawTiles();renderPreview();});summary.addEventListener('input',renderPreview);cover?.addEventListener('change',renderPreview);
 drawTiles();changeView();update();
 return {
  setGame(value){selectedGame=value||'';drawTiles();},
  setConsole(value){selectedConsole=value||'';drawTiles();},
  refresh(){}, // legacy panel remains independently editable for covers and galleries
  validate(){
   const doc=validateDocument(editor.getJSON()).document;
   body.value=documentText(doc);
   if(!body.value.trim())throw Error('Escreva o texto da matéria.');
  },
  read(){
   const {document,images}=validateDocument(editor.getJSON());
   const items=[];let paragraphs=0;
   for(const n of document.content??[]){
    if(n.type==='editorialImage')items.push({...n.attrs,after:Math.max(0,paragraphs-1)});
    else paragraphs+=Math.max(1,documentText({type:'doc',content:[n]}).split('\n').filter(Boolean).length);
   }
   for(const id of blockReferences(document).media){
    if(!items.some(i=>i.media===id))items.push({media:id,caption:'',alt:'',after:0});
   }
   const allImages=[...new Set([...images,...blockReferences(document).media])];
   return {document,items:items.map(({media,caption,alt,after})=>({media,caption,alt,after})),images:allImages};
  },
  destroy(){editor.destroy();}
 };
}
