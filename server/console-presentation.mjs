import React from 'react';
import { Action } from '../design-system/action.mjs';
import { consoles, consoleById, relatedByConsole, consoleEditorial } from '../catalog/consoles.mjs';
import { labels, consoleFilterUrl, filterPreviewConsoles, parseConsoleQuery } from '../catalog/console-query.mjs';
const h=React.createElement;
const hub=console=>'/consoles/'+console.id+'/';
const fact=console=>hub(console)+'ficha/';
const photo=(item,assetPath,eager=false)=>{
  const src=item.assetPath ?? (item.image ? assetPath+'media/'+item.image : null);
  if(!src)return h('div',{className:'gs-console-photo gs-console-photo--missing'},'Imagem em verificação');
  const small=item.image ? assetPath+'media/'+item.image.replace(/\.webp$/,'-450.webp') : null;
  return h('div',{className:'gs-console-photo'},
    h('img',{src,alt:item.alt ?? item.name,width:item.width??900,height:item.photoHeight??500,
      ...(small?{srcSet:small+' 450w, '+src+' 900w',sizes:eager?'(max-width: 767px) 100vw, 720px':'(max-width: 767px) 48vw, (max-width: 1439px) 32vw, 450px'}:{}),
      loading:eager?'eager':'lazy',decoding:'async'}));
};
const textLink=(href,label,cls='gs-editorial-link')=>h('a',{href,className:cls},label);
const credits=item=>h('p',{className:'gs-console-credit'},'Foto: ',
  textLink(item.source,'Evan-Amos / Vanamo Online Game Museum'),'. ',
  item.license==='CC BY-SA 3.0'
    ? textLink('https://creativecommons.org/licenses/by-sa/3.0/','CC BY-SA 3.0')
    : item.license,
  '. Redimensionada e convertida para WebP.');
function tiles(items,assets){
  return h('ul',{className:'gs-console-grid'},items.map(item=>
    h('li',{key:item.id,className:'gs-console-tile','data-ve-card':'console'},
      h('a',{href:hub(item),className:'gs-console-card'},
        photo({...item,alt:''},assets),h('span',{className:'gs-console-name'},item.name),
        h('span',{className:'gs-console-maker'},[item.maker,item.year,item.generation?labels.generation[item.generation]:item.generationLabel].filter(Boolean).join(' · '))),
      h('div',{className:'gs-console-actions'},item.profile && textLink(fact(item),'Ficha técnica e história','gs-more')))));
}

export function consoleTileFromSql(row){
  const path=row.asset_path;
  const assetPath=typeof path==='string' && /^\/assets\/next-level\/media\/[a-z0-9-]+\.webp$/.test(path) ? path : null;
  return {id:row.slug,name:row.name,maker:row.manufacturer,generationLabel:row.generation,
    year:row.first_release_year,kind:row.kind,summary:row.summary,profile:true,assetPath,
    alt:row.alt_text,width:row.intrinsic_width,photoHeight:row.intrinsic_height};
}
const confidenceText={official:'Oficial',estimate:'Estimativa','reverse-engineered':'Engenharia reversa',unconfirmed:'Não confirmado'};
function externalSource(url,title){
  return typeof url==='string' && /^https:\/\//.test(url) ? textLink(url,title) : title;
}
export function consoleSqlDetail(row,assets,path,linked=[]){
  const img=row.images.find(entry=>entry.slot==='main');
  const item=consoleTileFromSql({...row,...img});
  const full=path.endsWith('/ficha/');
  const image=photo(item,assets,true);
  const caption=img && h('figcaption',{className:'gs-console-credit'},externalSource(img.source_url,img.credit),' · '+img.license);
  const figure=h('figure',{className:'gs-console-figure'},image,caption);
  if(!full)return {title:item.name,description:item.summary,children:[
    h('div',{className:'gs-console-hub-hero'},
      h('div',null,heading(item.name,item.summary,'/consoles/'),
        h('ul',{className:'gs-tags'},...[item.maker,item.year,item.generationLabel,labels.kind[item.kind]].filter(Boolean).map(tag=>h('li',{key:tag},tag))),
        h('div',{className:'gs-actions gs-console-hub-actions'},h(Action,{href:fact(item)},'Ficha técnica e história'))),
      figure),
    section('console-linked','Matérias relacionadas',linked.length
      ? h('ul',null,linked.map(a=>h('li',{key:a.slug},textLink('/noticias/'+encodeURIComponent(a.slug)+'/',a.title))))
      : h('p',null,'Ainda não há matérias cadastradas para este console.')),
  ]};
  return {title:item.name+' · Ficha técnica e história',description:item.summary,children:[
    heading(item.name,item.summary,hub(item)),figure,
    row.history && section('console-story','História',...row.history.split('\n').filter(Boolean).map((x,i)=>h('p',{key:i},x))),
    row.citations?.length>0 && section('console-sources','Fontes da ficha',
      h('ul',null,row.citations.map(c=>h('li',{key:c.slug},
        externalSource(c.url,c.title),' · '+c.publisher,c.locator && ' · '+c.locator,
        ' · Consulta: '+c.consultedOn.split('-').reverse().join('/'))))),
    row.models.length>0 && section('console-models','Modelos e lançamentos',
      h('ul',null,row.models.map(m=>h('li',{key:m.slug},
        h('strong',null,m.name),m.model_code && ' · '+m.model_code,m.region&&' · '+m.region,
        m.release_on && ' · '+String(m.release_on).slice(0,m.release_precision==='year'?4:m.release_precision==='month'?7:10),
        ' · ',externalSource(m.source_url,m.source_title))))),
    row.specifications.length>0 && section('console-specs','Ficha técnica',
      h('dl',{className:'gs-console-specs'},row.specifications.map(m=>{
        const model=row.models.find(entry=>entry.slug===m.model_slug);
        return h('div',{key:[m.model_slug,m.spec_key,m.source_url].join(':')},
          h('dt',null,m.label),
          h('dd',null,m.value_text??[Number(m.value_number).toLocaleString('pt-BR'),m.unit].join(' ')),
          h('dd',{className:'gs-console-credit'},
            [model?.name,confidenceText[m.confidence]].filter(Boolean).join(' · '),' · ',externalSource(m.source_url,m.source_title),
            m.source_locator && ' · '+m.source_locator,m.reference_on && ' · '+m.reference_on.split('-').reverse().join('/')));
      }))),
  ]};
}
export function consoleHome(assets){
  return h('section',{className:'gs-console-home','aria-labelledby':'consoles-home-title'},
    h('div',{className:'gs-section-header'},h('h2',{id:'consoles-home-title',className:'nl-section-title'},'Explore por console'),
      textLink('/consoles/','Ver todos','gs-more')),
    tiles(consoles.slice(0,3),assets));
}

const heading=(title,summary,back)=>{
  return h('div',{className:'gs-page-intro'},
    back && textLink(back,'← '+(back==='/consoles/'?'Todos os consoles':'Matérias deste console')),
    h('h1',{className:'nl-heading'},title),h('p',{className:'gs-lede'},summary));
};
const section=(key,label,...body)=>h('section',{'aria-labelledby':key,className:'gs-panel'},
  h('h2',{id:key,className:'nl-section-title'},label),...body);

export function consoleArticle(path){
  const match=/^\/materias\/([a-z0-9-]+)\/$/.exec(path);
  const article=match && consoleEditorial.find(entry=>entry.id===match[1]);
  if(!article)return null;
  const item=consoleById.get(article.platformId);
  return {title:article.title,children:[
    h('article',{className:'entry gs-article'},
      heading(article.title,article.summary,hub(item)),
      h('div',{className:'entry-content'},...article.paragraphs.map(line=>h('p',{key:line},line))),
      section('materia-fonte','Fonte',h('ul',null,item.profile.sources.map(([label,url])=>
        h('li',{key:url},textLink(url,label))))),
      textLink(fact(item),'Ficha técnica e história: '+item.name),
    ),
  ]};
}
export function consoleCatalog(assets,filters=parseConsoleQuery(new URLSearchParams()),results=filterPreviewConsoles(consoles,filters)){
  const select=(label,name,family,all)=>h('label',{className:'gs-console-filter'},
    h('span',null,label),h('select',{name,defaultValue:filters[family],'data-gs-select':''},all&&h('option',{value:''},all),
      Object.entries(labels[family]).map(([value,copy])=>h('option',{key:value,value},copy))));
  const last=Math.ceil(results.total/results.size);
  return {title:'Consoles',description:'Biblioteca histórica de hardware: encontre consoles por fabricante, geração, período ou tipo de plataforma.',children:[
    heading('Biblioteca de consoles','Explore por fabricante, geração ou época. Abra um console para encontrar matérias e consultar sua ficha histórica e técnica.'),
    h('form',{className:'gs-console-filters',action:'/consoles/',method:'get','aria-label':'Filtrar a biblioteca de consoles'},
      h('label',{className:'gs-console-filter gs-console-filter--search'},h('span',null,'Buscar console'),
        h('input',{type:'search',name:'q',maxLength:100,defaultValue:filters.q,placeholder:'Nome ou fabricante'})),
      select('Fabricante','fabricante','manufacturer','Todos'),
      select('Geração','geracao','generation','Todas'),
      select('Período','periodo','period','Todos'),
      select('Tipo','tipo','kind','Todos'),
      select('Ordenar por','ordem','order',null),
      h('div',{className:'gs-actions'},h(Action,{type:'submit'},'Aplicar filtros'),textLink('/consoles/','Limpar'))),
    h('p',{className:'gs-console-result'},h('strong',null,results.total+' '+(results.total===1?'console encontrado':'consoles encontrados')),
      results.total>0 && ' · Página '+results.page+' de '+last),
    results.items.length?tiles(results.items,assets):section('console-empty','Nenhum console encontrado',
      h('p',null,'Tente outro nome ou remova um filtro.'),textLink('/consoles/','Ver todo o catálogo')),
    (results.page>1||results.page<last) && h('nav',{className:'gs-actions','aria-label':'Paginação do catálogo'},
      results.page>1&&textLink(consoleFilterUrl(filters,results.page-1),'Página anterior','gs-more'),
      results.page<last&&textLink(consoleFilterUrl(filters,results.page+1),'Próxima página','gs-more')),
    h('p',{className:'gs-console-credit'},textLink('/consoles/creditos/','Créditos e licenças das fotos desta coleção')),
  ]};
}
export function consolePage(path,assets,items,liveRows=null,pagination=null){
  if(path==='/consoles/')return consoleCatalog(assets);
  if(path==='/consoles/creditos/'){
    return {title:'Créditos das fotos de consoles',children:[
      heading('Créditos das fotos de consoles','Todas as fotografias deste catálogo preservam o enquadramento do original.','/consoles/'),
      h('ul',{className:'gs-panel'},consoles.map(item=>h('li',{key:item.id},
        h('strong',null,item.name),credits(item)))),
    ]};
  }
  const slug=/^\/consoles\/([a-z0-9-]+)\/(ficha\/)?$/.exec(path);
  const item=slug&&consoleById.get(slug[1]);
  if(!item)return null;
  const title=item.name;
  if(slug[2]){
    const profile=item.profile;
    if(!profile)return null;
    return {title:title+' · Ficha técnica e história',children:[
      heading(title,'Ficha técnica, trajetória, jogos marcantes e números documentados.',hub(item)),
      h('figure',{className:'gs-console-figure'},photo(item,assets,true),h('figcaption',null,credits(item))),
      section('console-story','História',...profile.history.map(line=>h('p',{key:line},line))),
      section('console-specs','Ficha técnica',
        h('dl',{className:'gs-console-specs'},profile.specs.map(([key,value])=>
          h('div',{key},h('dt',null,key),h('dd',null,value))))),
      section('console-games','Jogos marcantes',
        profile.gameEntries ? h('ul',{className:'gs-console-games'},profile.gameEntries.map(game=>h('li',{key:game.name},
          h('h3',null,game.name),h('p',{className:'gs-console-credit'},[game.year,game.genre,game.publisher,game.region].join(' · ')),
          h('p',null,game.reason)))) : h('ul',null,profile.games.map(game=>h('li',{key:game},game))),
        h('p',{className:'gs-console-credit'},'Seleção editorial, não ranking de vendas. Capas e fichas individuais só entram após verificação de direitos e fontes.')),
      ...[[profile.accessories,'console-accessories','Acessórios'],[profile.revisions,'console-models','Modelos e revisões']].flatMap(([rows,id,label])=>
        rows ? [section(id,label,h('dl',{className:'gs-console-specs'},rows.map(([name,detail])=>
          h('div',{key:name},h('dt',null,name),h('dd',null,detail)))))] : []),
      section('console-sales','Números de vendas e remessas',h('p',null,profile.sales)),
      section('console-sources','Fontes consultadas',h('ul',null,profile.sources.map(([label,url])=>h('li',{key:url},textLink(url,label))))),
    ]};
  }
  const related=new Set(relatedByConsole[item.id]??[]);
  const relevant=liveRows===null
    ? [...items,...consoleEditorial].filter(article=>!article.profile && related.has(article.id))
    : liveRows.map(row=>({id:row.slug, title:row.title,kind:'Notícias',href:'/noticias/'+encodeURIComponent(row.slug)+'/'}));
  const groups=Map.groupBy(relevant,article=>article.kind);
  return {title:title+' · Matérias',children:[
    h('div',{className:'gs-console-hub-hero'},
      h('div',null,heading(title,item.profile?.history[0] ?? 'Conheça as matérias relacionadas à plataforma.','/consoles/'),
        h('ul',{className:'gs-tags','aria-label':'Identificação da plataforma'},...[item.maker,String(item.year),labels.generation[item.generation],labels.kind[item.kind]].map(label=>h('li',{key:label},label))),
        item.profile && h('div',{className:'gs-actions gs-console-hub-actions'},h(Action,{href:fact(item)},'Ficha técnica e história'))),
      h('figure',{className:'gs-console-figure'},photo(item,assets,true),h('figcaption',null,credits(item)))),
    ...[...groups].map(([kind,entries],i)=>section('console-rel-'+i,kind,h('ul',null,entries.map(article=>
      h('li',{key:article.id},textLink(article.href ?? '/materias/'+article.id+'/',article.title)))))),
    relevant.length===0 && section('console-related','Matérias relacionadas',h('p',null,'Ainda não há matérias cadastradas para este console.')),
    pagination && (pagination.page>1 || pagination.hasMore) &&
      h('nav',{className:'gs-actions','aria-label':'Paginação de matérias'},
        pagination.page>1 && textLink(pagination.page===2?path:path+'?pagina='+(pagination.page-1),'Anterior'),
        pagination.hasMore && pagination.page<10000 && textLink(path+'?pagina='+(pagination.page+1),'Próxima')),

  ]};
}
