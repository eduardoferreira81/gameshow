(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GSPlatformTags=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 const families={
  playstation:{base:'#2454a2',accent:'#a6c5ff'},
  xbox:{base:'#237c32',accent:'#91df91'},
  nintendo:{base:'#b82030',accent:'#ff9aa4'},
  sega:{base:'#0077b6',accent:'#81d4fa'},
  pc:{base:'#4c477b',accent:'#c6b8ff'},
  default:{base:'#46536d',accent:'#bdccec'}
 };
 function colors(slug='',payload={}){
  const name=(slug+' '+(payload.makerId??'')+' '+(payload.maker??'')).toLowerCase();
  const family=/playstation|sony|\bps[1-9]/.test(name)?'playstation':/xbox|microsoft/.test(name)?'xbox':/nintendo|switch/.test(name)?'nintendo':/sega/.test(name)?'sega':/\bpc\b|windows/.test(name)?'pc':'default';
  const custom=payload.tagStyle??{};
  // Older SEGA console records copied the PlayStation default into tagStyle.
  const legacySegaBlue=family==='sega'&&custom.base===families.playstation.base&&custom.accent===families.playstation.accent;
  if(legacySegaBlue)return {...families.sega};
  return {base:hex(custom.base)?custom.base:families[family].base,accent:hex(custom.accent)?custom.accent:families[family].accent};
 }
 function validStyle(v){return !!v&&typeof v==='object'&&hex(v.base)&&hex(v.accent);}
 // Bound contrast across the complete gradient, not only its first color.
 const rgb=color=>color.slice(1).match(/../g).map(v=>parseInt(v,16));
 const mix=(a,b,weight)=>rgb(a).map((v,i)=>v*weight+rgb(b)[i]*(1-weight));
 const asHex=values=>'#'+values.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
 const luminance=values=>values.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 function minimumInkContrast(ink,start,end){
  const a=rgb(start),b=rgb(end),fg=luminance(rgb(ink));
  const lo=luminance(a.map((v,i)=>Math.min(v,b[i]))),hi=luminance(a.map((v,i)=>Math.max(v,b[i])));
  return fg<=lo?(lo+.05)/(fg+.05):fg>=hi?(fg+.05)/(hi+.05):1;
 }
 function style(slug,payload){
  const c=colors(slug,payload);
  let end=asHex(mix(c.base,'#101522',.78));
  let ink=['#101522','#ffffff','#000000'].find(v=>minimumInkContrast(v,c.base,end)>=4.5);
  if(!ink){
   ink=minimumInkContrast('#000000',c.base,c.base)>=4.5?'#000000':'#ffffff';
   end=asHex(mix(c.base,ink==='#000000'?'#ffffff':'#000000',.78));
  }
  const darkStart=asHex(mix(c.base,'#151c30',.34)),darkEnd='#182137';
  const darkInk=minimumInkContrast(c.accent,darkStart,darkEnd)>=4.5?c.accent:'#ffffff';
  return {'--gs-tag-base':c.base,'--gs-tag-accent':c.accent,'--gs-tag-ink':ink,'--gs-tag-end':end,'--gs-tag-dark-start':darkStart,'--gs-tag-dark-ink':darkInk};
 }
 const normalize=value=>String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
 function expandPlatforms(names=[]){
  return names.flatMap(name=>['xboxseriesxs','xboxseriesxseriess','xboxseriesxands','xboxseriesxandseriess'].includes(normalize(name))?['Xbox Series X','Xbox Series S']:[name]);
 }
 function platformKey(name){
  const key=normalize(name);
  if(/^switch[2]?$/.test(key))return 'nintendo'+key;
  if(/^ps[1-9]$/.test(key))return 'playstation'+key.at(-1);
  return key;
 }
 function matchesPlatform(record,name){
  const keys=new Set([record.slug,record.payload?.title].map(platformKey));
  return expandPlatforms([name]).some(v=>platformKey(v)&&keys.has(platformKey(v)));
 }
 const prefix='editorial-tag-';
 function tagRecord(r){return r?.state==='published'&&r.slug?.startsWith(prefix);}
 function resolve(metadata={},consoles=[],settings=[]){
  const names=expandPlatforms(metadata.platforms??[]);
  const ids=new Set(metadata.platformSlugs??[]);
  const platforms=consoles.filter(r=>ids.has(r.slug)||names.some(name=>matchesPlatform(r,name)));
  const generic=new Map(settings.filter(tagRecord).map(r=>[r.slug.slice(prefix.length),r]));
  return {platformTags:platforms.map(r=>({slug:r.slug,title:r.payload.title,style:style(r.slug,r.payload)})),
   editorialTags:[...new Set(metadata.tagSlugs??[])].map(id=>generic.get(id)).filter(Boolean).map(r=>({slug:r.slug.slice(prefix.length),title:r.payload.title,style:style('',r.payload)}))};
 }
 return {colors,validStyle,style,tagRecord,prefix,resolve,matchesPlatform,expandPlatforms};
});

