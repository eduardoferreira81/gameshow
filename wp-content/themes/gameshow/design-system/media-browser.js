/* Shared editorial image browser. All displayed assets must be verified CMS records. */
(function(root){
 'use strict';
 const safe=p=>typeof p==='string'&&(/^\/(?:cms-media\/[a-f0-9]{64}\.(?:png|jpg|webp)|assets\/next-level\/media\/[a-z0-9-]+\.webp)$/.test(p)||/^\/assets\/next-level\/media\/marks\/(nintendo-64\.svg|playstation\.svg|sega-saturn\.png)$/.test(p));
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const games=r=>[...new Set([r?.payload?.gameSlug,...(r?.payload?.gameSlugs??[]),...(r?.gameSlugs??[])].filter(Boolean))];
 const usable=r=>r?.state==='published'&&r.payload?.verified&&r.payload.proof&&r.payload.license&&safe(r.payload.assetPath);
 function filter(records,{game='',scope='game',subjectIds=null,platform='',allowedPlatforms=[],enforcePlatform=false,query=''}={}){
  const words=normalize(query).split(/\s+/).filter(Boolean);
  const compatible=new Set(allowedPlatforms);
  return records.filter(r=>{
   const mediaPlatform=r.payload.platformSlug||'';
   if(!usable(r)||scope==='subject'&&!subjectIds?.includes(r.slug)||scope==='game'&&game&&!games(r).includes(game)||platform&&mediaPlatform!==platform||enforcePlatform&&mediaPlatform&&!compatible.has(mediaPlatform)||compatible.size&&mediaPlatform&&!compatible.has(mediaPlatform))return false;
   const p=r.payload,hay=normalize([r.slug,p.title,p.alt,p.credit,...games(r)].join(' '));
   return words.every(w=>hay.includes(w));
  });
 }
 function open({records,game='',subjectIds=null,selected='',gameNames=new Map(),platformNames=new Map(),allowedPlatforms=[],enforcePlatform=false,canLink=false,onLink=null,onSelect}){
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
  const compatible=new Set(allowedPlatforms),compatibleSet=compatible.size>0;
  const restrictPlatforms=enforcePlatform||compatibleSet;
  const platforms=[...new Set(records.filter(usable).map(r=>r.payload.platformSlug).filter(p=>p&&(!restrictPlatforms||compatible.has(p))))].sort();
  platforms.forEach(p=>platform.append(opt(platformNames.get(p)||p,p)));
  if(enforcePlatform)filters.append(el('p',compatibleSet?'Plataformas da matéria: '+[...compatible].map(p=>platformNames.get(p)||p).join(', ')+'. Imagens de outras versões ficam ocultas; arte geral continua disponível.':'Marque a plataforma da matéria para liberar capturas específicas. Por enquanto, só imagens gerais são exibidas.',{class:'gs-media-compatibility-note'}));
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
   if(enforcePlatform&&p.platformSlug&&!allowedPlatforms.includes(p.platformSlug)){
    detail.append(el('p','Imagem incompatível: está vinculada a '+(platformNames.get(p.platformSlug)||p.platformSlug)+', fora das plataformas desta matéria.',{class:'gs-media-compatibility-error'}));return;
   }
   const image=el('img',null,{src:p.assetPath,alt:p.alt||p.title||''});
   const technical=el('p','Resolução · '+(p.imageWidth&&p.imageHeight?p.imageWidth+' × '+p.imageHeight+' px':'carregando…')+' · Tamanho · '+(p.sizeBytes?formatBytes(p.sizeBytes):'não registrado'),{class:'gs-media-technical'});
   detail.append(image,el('h3',p.title||p.alt||r.slug),
    el('p','Crédito · '+(p.credit||'Não informado')),el('p','Licença · '+(p.license||'')),
    el('p','Jogo · '+(games(r).map(g=>gameNames.get(g)||g).join(', ')||'Sem vínculo')),
    el('p','Plataforma · '+(platformNames.get(p.platformSlug)||p.platformSlug||'Geral')),
    technical,
    btn('Usar esta imagem',()=>{dialog.close();onSelect(r.slug);}));
   const updateTechnical=()=>{technical.textContent='Resolução · '+(p.imageWidth&&p.imageHeight?p.imageWidth+' × '+p.imageHeight+' px':image.naturalWidth+' × '+image.naturalHeight+' px')+' · Tamanho · '+(p.sizeBytes?formatBytes(p.sizeBytes):'não registrado');};
   if(!p.imageWidth||!p.imageHeight)image.addEventListener('load',updateTechnical,{once:true});
   if(!p.sizeBytes&&String(p.assetPath||'').startsWith('/'))fetch(p.assetPath,{method:'HEAD',credentials:'same-origin'}).then(response=>{const bytes=Number(response.headers.get('content-length'));if(response.ok&&bytes>0){p.sizeBytes=bytes;updateTechnical();}}).catch(()=>{});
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
   const rows=filter(records,{game,subjectIds,scope:scope.value,platform:platform.value,allowedPlatforms,enforcePlatform,query:search.value});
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
 function formatBytes(value){const n=Number(value);if(!Number.isFinite(n)||n<=0)return 'não registrado';if(n<1024)return n+' bytes';if(n<1024*1024)return (n/1024).toFixed(1)+' KB';return (n/1024/1024).toFixed(2)+' MB';}
 root.GSMediaBrowser={filter,usable,games,open};
})(window);
