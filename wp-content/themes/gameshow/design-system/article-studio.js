'use strict';
// The text field and media positions remain the editorial API's source of truth.
window.GSArticleStudio=({body,title,summary,layout,rows,available,addImage,mediaBox,node,button})=>{
 const make=node,root=make('section',null,{class:'nr-studio'}),blocks=make('div',null,{class:'nr-blocks'});
 const preview=make('details',null,{class:'nr-live-preview'}),screen=make('div',null,{class:'nr-preview-page'});
 const mode=make('select',null,{'aria-label':'Largura da prévia'});
 for(const [v,t] of [['desktop','Desktop'],['mobile','Celular']])mode.append(make('option',t,{value:v}));
 preview.append(make('summary','Prévia da matéria'),mode,screen);
 root.append(make('h2','Editor visual'),make('p','Edite os parágrafos e insira imagens nos pontos desejados. A prévia acompanha as alterações.'),blocks,preview);
 body.parentElement.after(root);body.parentElement.hidden=true;
 let parts=body.value.split('\n').filter(Boolean);
 if(!parts.length)parts=[''];
 let drag=null;
 const sync=()=>{body.value=parts.join('\n');positions();drawPreview();};
 const recordFor=row=>available.find(r=>r.slug===row.select.value)?.payload;
 const idx=row=>row.after.value===''?null:Number(row.after.value)-1;
 function positions(){
  for(const row of rows){
   const old=row.after.value;
   row.after.replaceChildren(make('option','Distribuição automática',{value:''}));
   parts.forEach((p,i)=>row.after.append(make('option',(i+1)+' · '+(p.trim().slice(0,65)||'Parágrafo vazio'),{value:String(i+1)})));
   row.after.value=old&&Number(old)<=parts.length?old:'';
  }
 }
 function move(from,to){
  if(from===to||to<0||to>=parts.length)return;
  const order=parts.map((_,i)=>i);order.splice(to,0,order.splice(from,1)[0]);
  const old=[...parts];parts=order.map(i=>old[i]);
  for(const row of rows){const n=idx(row);if(n!==null&&order.includes(n))row.after.value=String(order.indexOf(n)+1);}
  sync();draw();
 }
 function imageHere(i){
  layout.value='inline';addImage({after:i});positions();draw();drawPreview();
  mediaBox.scrollIntoView({block:'nearest'});
 }
 function draw(){
  blocks.replaceChildren();
  parts.forEach((p,i)=>{
   const card=make('div',null,{class:'nr-block'}),head=make('div',null,{class:'nr-block-head'});
   const up=button('↑',()=>move(i,i-1)),down=button('↓',()=>move(i,i+1));
   up.setAttribute('aria-label','Mover parágrafo para cima');down.setAttribute('aria-label','Mover parágrafo para baixo');
   up.disabled=i===0;down.disabled=i===parts.length-1;
   const remove=button('Excluir',async()=>{
    if(parts[i].trim()&&!await GSDialog.confirm('Excluir este parágrafo?'))return;
    parts.splice(i,1);if(!parts.length)parts=[''];
    for(const row of rows){const n=idx(row);if(n!==null)row.after.value=String(Math.max(1,n>=i?n:n+1));}
    sync();draw();
   });
   head.append(make('strong','Parágrafo '+(i+1)),up,down,remove);
   const text=make('textarea',null,{'aria-label':'Parágrafo '+(i+1)});text.value=p;
   text.oninput=()=>{parts[i]=text.value.replace(/[\r\n]+/g,' ');if(text.value!==parts[i])text.value=parts[i];sync();};
   card.append(head,text,button('Inserir imagem depois',()=>imageHere(i)));
   card.addEventListener('dragover',e=>{if(drag){e.preventDefault();card.classList.add('nr-drop');}});
   card.addEventListener('dragleave',()=>card.classList.remove('nr-drop'));
   card.addEventListener('drop',e=>{e.preventDefault();card.classList.remove('nr-drop');if(!drag)return;
    if(drag.kind==='paragraph')move(drag.index,i);
    else if(rows[drag.index]){layout.value='inline';rows[drag.index].after.value=String(i+1);draw();drawPreview();}
    drag=null;
   });
   const handle=make('span','⠿',{draggable:'true',title:'Arraste para mover o parágrafo',class:'nr-drag'});
   handle.addEventListener('dragstart',e=>{drag={kind:'paragraph',index:i};e.dataTransfer.setData('text/plain','parágrafo');});
   handle.addEventListener('dragend',()=>{drag=null;});head.prepend(handle);
   rows.forEach((row,j)=>{
    if(idx(row)!==i||!row.select.value)return;
    const img=make('div',null,{class:'nr-block-image',draggable:'true'}),r=recordFor(row);
    if(r?.assetPath&&/^\/(?:cms-media\/[a-f0-9]{64}\.(?:png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(r.assetPath))
     img.append(make('img',null,{src:r.assetPath,alt:r.alt??''}));
    img.append(make('span',r?.alt||row.select.value),button('Mover imagem',()=>{row.after.focus();mediaBox.scrollIntoView({block:'nearest'});}));
    img.ondragstart=e=>{e.stopPropagation();drag={kind:'image',index:j};e.dataTransfer.setData('text/plain','imagem');};
    img.ondragend=()=>{drag=null;};card.append(img);
   });
   blocks.append(card);
  });
  blocks.append(button('Adicionar parágrafo',()=>{parts.push('');sync();draw();blocks.querySelector('.nr-block:last-of-type textarea')?.focus();}));
 }
 function drawPreview(){
  if(!preview.open)return;
  screen.replaceChildren(make('h2',title.value||'Título'),make('p',summary.value||''));
  screen.dataset.width=mode.value;
  const appendImage=row=>{
   const r=recordFor(row);
   if(!r||!/^\/(?:cms-media\/[a-f0-9]{64}\.(?:png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(r.assetPath??''))return;
   const f=make('figure',null);f.append(make('img',null,{src:r.assetPath,alt:row.alt?.value||r.alt||''}),make('figcaption',[row.caption?.value,r.credit].filter(Boolean).join(' · ')));screen.append(f);
  };
  const selected=rows.filter(r=>r.select.value),inline=layout.value==='inline'||layout.value==='auto'&&selected.length>1&&
   ['review','analysis','guide','retro'].includes(title.closest('form')?.querySelector('[name="type"]')?.value);
  if(!inline) (layout.value==='cover'?selected.slice(0,1):selected).forEach(appendImage);
  const placement=r=>idx(r)??Math.max(0,Math.floor((selected.indexOf(r)+1)*parts.length/(selected.length+1))-1);
  parts.forEach((p,i)=>{screen.append(make('p',p));if(inline)selected.filter(r=>placement(r)===i).forEach(appendImage);});
 }
 const refresh=()=>{positions();draw();drawPreview();};
 preview.ontoggle=drawPreview;mode.onchange=drawPreview;
 title.addEventListener('input',drawPreview);summary.addEventListener('input',drawPreview);
 layout.onchange=refresh;
 mediaBox.addEventListener('change',refresh);
 mediaBox.addEventListener('input',drawPreview);
 refresh();
 return {refresh,validate(){
  if(parts.some(p=>!p.trim()))throw Error('Preencha ou remova os parágrafos vazios antes de salvar.');
  body.value=parts.map(p=>p.trim()).join('\n');
 }};
};
