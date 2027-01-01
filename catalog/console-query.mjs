import timeline from './console-timeline.cjs';
export const labels=Object.freeze({
  manufacturer:Object.freeze({atari:'Atari',nintendo:'Nintendo',sega:'Sega',sony:'Sony',microsoft:'Microsoft',nec:'NEC',snk:'SNK',bandai:'Bandai',panasonic:'Panasonic',philips:'Philips','3do':'3DO'}),
  generation:Object.freeze({'2':'2ª geração','3':'3ª geração','4':'4ª geração','5':'5ª geração','6':'6ª geração','7':'7ª geração','8':'8ª geração','9':'9ª geração'}),
  period:Object.freeze({'1970':'1970–1979','1980':'1980–1989','1990':'1990–1999','2000':'2000–2009','2010':'2010–2019','2020':'2020–2029'}),
  kind:Object.freeze({home:'Doméstico',handheld:'Portátil',hybrid:'Híbrido',microconsole:'Microconsole',special:'Especial'}),
  order:Object.freeze({generation:'Geração (mais recente primeiro)',name:'Nome (A–Z)',oldest:'Mais antigos',newest:'Mais recentes'}),
});
export const pageSize=6;
const known=Object.freeze({fabricante:'manufacturer',geracao:'generation',periodo:'period',tipo:'kind',ordem:'order'});
export function parseConsoleQuery(search) {
  const read=key=>{const v=search.getAll(key);if(v.length>1)throw new RangeError('Filtro repetido');return v[0]??'';};
  const q=read('q').trim().normalize('NFC');
  if(q.length>100 || /[\u0000-\u001f\u007f]/.test(q))throw new RangeError('Busca inválida');
  const result={q};
  for(const [key,family] of Object.entries(known)){
    const value=read(key);
    if(value&&!Object.hasOwn(labels[family],value))throw new RangeError('Filtro inválido');
    result[family]=value;
  }
  const page=read('pagina');
  if(page&&!/^[1-9][0-9]{0,2}$/.test(page))throw new RangeError('Página inválida');
  return {...result,order:result.order||'generation',page:page?Number(page):1};
}
export function consoleFilterUrl(value,page){
  const search=new URLSearchParams();
  if(value.q)search.set('q',value.q);
  for(const [key,family] of Object.entries(known))
    if(value[family]&&!(family==='order'&&value.order==='generation'))search.set(key,value[family]);
  if(page>1)search.set('pagina',String(page));
  return '/plataformas/'+(search.size?'?'+search.toString():'');
}
export function sqlConsoleFilters(value){
  const year=value.period?Number(value.period):undefined;
  return {
    query:value.q||undefined,manufacturer:value.manufacturer||undefined,generation:value.generation||undefined,
    kind:value.kind||undefined,fromYear:year,toYear:year===undefined?undefined:year+9,
    order:value.order==='generation'?'newest':value.order,page:value.page,size:pageSize,
  };
}
const fold=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
const alphabetical=new Intl.Collator('pt-BR',{sensitivity:'base'});
export function filterPreviewConsoles(items,value) {
  const term=fold(value.q);
  const matches=items.filter(c=>
    (!term||fold(c.name+' '+c.maker).includes(term)) &&
    (!value.manufacturer||c.makerId===value.manufacturer) &&
    (!value.generation||c.generation===value.generation) &&
    (!value.period||String(Math.floor(c.year/10)*10)===value.period) &&
    (!value.kind||c.kind===value.kind||(value.kind==='home'&&c.kind==='hybrid')));
  const byName=(a,b)=>alphabetical.compare(a.name,b.name)||a.id.localeCompare(b.id);
  matches.sort(value.order==='name'?byName:value.order==='generation'?(a,b)=>
    Number(b.generation??0)-Number(a.generation??0)||timeline.compareRelease(b,a):(a,b)=>
    (value.order==='oldest'?timeline.compareRelease(a,b):timeline.compareRelease(b,a)));
  return {items:matches.slice((value.page-1)*pageSize,value.page*pageSize),total:matches.length,page:value.page,size:pageSize};
}
