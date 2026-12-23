/* Shared editorial image browser. All displayed assets must be verified CMS records. */
(function(root){
 'use strict';
 const safe=p=>typeof p==='string'&&(/^\/(?:cms-media\/[a-f0-9]{64}\.(?:png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(p)||/^\/assets\/next-level\/media\/marks\/(nintendo-64\.svg|playstation\.svg|sega-saturn\.png)$/.test(p));
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const games=r=>[...new Set([r?.payload?.gameSlug,...(r?.payload?.gameSlugs??[]),...(r?.gameSlugs??[])].filter(Boolean))];
 const usable=r=>r?.state==='published'&&r.payload?.verified&&r.payload.proof&&r.payload.license&&safe(r.payload.assetPath);
 function filter(records,{game='',scope='game',subjectIds=null,platform='',query=''}={}){
  const words=normalize(query).split(/\s+/).filter(Boolean);
  return records.filter(r=>{
   if(!usable(r)||scope==='subject'&&!subjectIds?.includes(r.slug)||scope==='game'&&game&&!games(r).includes(game)||platform&&(r.payload.platformSlug||'')!==platform)return false;
   const p=r.payload,hay=normalize([r.slug,p.title,p.alt,p.credit,...games(r)].join(' '));
   return words.every(w=>hay.includes(w));
  });
 }
 function open({records,game='',subjectIds=null,selected='',gameNames=new Map(),platformNames=new Map(),canLink=false,onLink=null,onSelect}){
  const el=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;
   for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  const btn=(text,fn)=>{const b=el('button',text,{type:'button'});b.onclick=fn;return b;};
  const dialog=el('dialog',null,{class:'gs-media-dialog','aria-label':'Biblioteca de imagens'});
  const head=el('header'),title=el('h2','Biblioteca de imagens'),close=btn('Fechar',()=>dialog.close());
  head.append(title,close);
  const filters=el('div',null,{class:'gs-media-filters'}),search=el('input',null,{type:'search',placeholder:'Nome, jogo ou crédito','aria-label':'Buscar imagens'}),
   scope=el('select',null,{'aria-label':'Escopo das imagens'}),platform=el('select',null,{'aria-label':'Plataforma'});
  const opt=(label,value)=>el('option',label,{value});
  if(subjectIds!==null)scope.append(opt('Vinculadas ao assunto','subject'));
  scope.append(opt('Toda a biblioteca','all'));
  if(game)scope.append(opt('Vinculadas ao jogo · '+(gameNames.get(game)||game),'game'));
  platform.append(opt('Todas as plataformas',''));
  const platforms=[...new Set(records.filter(usable).map(r=>r.payload.platformSlug).filter(Boolean))].sort();
  platforms.forEach(p=>platform.append(opt(platformNames.get(p)||p,p)));
  filters.append(search,scope,platform);
  const count=el('p','',{role:'status'}),body=el('div',null,{class:'gs-media-body'}),
   grid=el('div',null,{class:'gs-media-grid'}),detail=el('section',null,{class:'gs-media-detail','aria-label':'Prévia da imagem'}),
   foot=el('footer'),prev=btn('Anterior',()=>{page--;draw();}),next=btn('Próxima',()=>{page++;draw();}),pageText=el('span');
  let chosen=selected,page=0;const limit=24;
  function preview(){
   detail.replaceChildren();
   const r=records.find(r=>r.slug===chosen&&usable(r));
   if(!r){detail.append(el('p','Selecione uma imagem para ver a prévia e os créditos.'));return;}
   const p=r.payload;
   detail.append(el('img',null,{src:p.assetPath,alt:p.alt||p.title||''}),el('h3',p.title||p.alt||r.slug),
    el('p','Crédito · '+(p.credit||'Não informado')),el('p','Licença · '+(p.license||'')),
    el('p','Jogo · '+(games(r).map(g=>gameNames.get(g)||g).join(', ')||'Sem vínculo')),
    el('p','Plataforma · '+(platformNames.get(p.platformSlug)||p.platformSlug||'Geral')),
    btn('Usar esta imagem',()=>{dialog.close();onSelect(r.slug);}));
   if(game&&canLink&&onLink&&!games(r).includes(game)){
    const message=el('p','',{role:'status'}),link=btn('Vincular ao jogo',async()=>{
     link.disabled=true;
     try{await onLink(r,game);preview();draw();}
     catch(e){message.textContent=e.message||'Não foi possível vincular.';link.disabled=false;}
    });
    detail.append(link,message);
   }
  }
  function draw(){
   const rows=filter(records,{game,subjectIds,scope:scope.value,platform:platform.value,query:search.value});
   if(game&&scope.value==='all')rows.sort((a,b)=>Number(games(b).includes(game))-Number(games(a).includes(game)));
   const pages=Math.max(1,Math.ceil(rows.length/limit));page=Math.max(0,Math.min(page,pages-1));
   grid.replaceChildren();
   for(const r of rows.slice(page*limit,(page+1)*limit)){
    const p=r.payload,b=btn('',()=>{chosen=r.slug;draw();preview();});
    b.className='gs-media-tile';b.setAttribute('aria-pressed',String(chosen===r.slug));
    b.append(el('img',null,{src:p.assetPath,alt:p.alt||'',loading:'lazy'}),el('strong',p.title||p.alt||r.slug),
     el('small',games(r).map(g=>gameNames.get(g)||g).join(', ')||'Sem jogo vinculado'),
     el('small',platformNames.get(p.platformSlug)||p.platformSlug||'Geral'));
    grid.append(b);
   }
   if(!rows.length)grid.append(el('p','Nenhuma imagem autorizada encontrada. Altere os filtros ou cadastre a mídia.'));
   count.textContent=rows.length+' imagens encontradas';pageText.textContent=(page+1)+' / '+pages;
   prev.disabled=page===0;next.disabled=page===pages-1;
  }
  const reset=()=>{page=0;draw();};search.oninput=reset;scope.onchange=reset;platform.onchange=reset;
  body.append(grid,detail);foot.append(prev,pageText,next);
  dialog.append(head,filters,count,body,foot);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  draw();preview();dialog.showModal();search.focus();
 }
 root.GSMediaBrowser={filter,usable,games,open};
})(window);
