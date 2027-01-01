(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GSPlatformTags=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 const fallback={base:'#46536d',accent:'#bdccec'};
 const companyPrefix='company-tag-';
 const normalize=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
 const compact=v=>normalize(v).replace(/[^a-z0-9]+/g,'');
 function companyKey(payload={}){
  return compact(payload.makerId||payload.maker||'').replace(/[^a-z0-9]+/g,'-');
 }
 function companyTagRecord(r){return r?.state==='published'&&r.slug?.startsWith(companyPrefix);}
 function colors(slug='',payload={},settings=[]){
  const company=companyKey(payload);
  const record=company&&settings.find(r=>companyTagRecord(r)&&r.slug===companyPrefix+company);
  const custom=record?.payload?.tagStyle??payload.tagStyle??{};
  return {base:hex(custom.base)?custom.base:fallback.base,accent:hex(custom.accent)?custom.accent:fallback.accent};
 }
 function validStyle(v){return !!v&&typeof v==='object'&&hex(v.base)&&hex(v.accent);}
 function ink(base){
  const rgb=base.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#101522':'#ffffff';
 }
 function style(slug,payload,settings=[]){const c=colors(slug,payload,settings);return {'--gs-tag-base':c.base,'--gs-tag-accent':c.accent,'--gs-tag-ink':ink(c.base)};}
 const prefix='editorial-tag-';
 function tagRecord(r){return r?.state==='published'&&r.slug?.startsWith(prefix);}
 const aliases={'ps5':'playstation-5','ps4':'playstation-4','ps3':'playstation-3','switch 2':'nintendo-switch-2','switch':'nintendo-switch','sega master system':'master-system'};
 const normalize=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
 const compact=v=>normalize(v).replace(/[^a-z0-9]+/g,'');
 function expandPlatforms(names=[]){
  return names.flatMap(name=>['xboxseriesxs','xboxseriesxseriess','xboxseriesxands','xboxseriesxandseriess'].includes(compact(name))?['Xbox Series X','Xbox Series S']:[name]);
 }
 function matchesPlatform(record,name){
  return expandPlatforms([name]).some(v=>[compact(record.slug),compact(record.payload?.title)].includes(compact(aliases[normalize(v)]??v)));
 }
 function resolve(metadata={},consoles=[],settings=[]){
  const names=[...new Set(expandPlatforms(metadata.platforms??[]).map(v=>String(v).trim()).filter(Boolean))];
  const ids=new Set([...(metadata.platformSlugs??[]),metadata.console].filter(Boolean));
  const platforms=consoles.filter(r=>ids.has(r.slug)||names.some(name=>matchesPlatform(r,name)));
  const known=platforms.map(r=>({slug:r.slug,title:r.payload.title,style:style(r.slug,r.payload,settings)}));
  // Some explicitly recorded platforms (e.g. PC and Xbox Series S) do not
  // have console ficha records. Their public label and colors still come
  // from the shared CMS tag catalog.
  const genericRecords=settings.filter(tagRecord);
  const genericByName=new Map(genericRecords.flatMap(r=>[
   [compact(r.payload?.title),r],
   [compact(r.slug.slice(prefix.length)),r]
  ]).filter(([name])=>name));
  const seen=new Set();
  const custom=names.filter(name=>!platforms.some(r=>matchesPlatform(r,name))).filter(name=>{
    const k=normalize(name);if(seen.has(k))return false;seen.add(k);return true;
  }).map(name=>genericByName.get(compact(name))).filter(Boolean)
   .map(r=>({slug:r.slug.slice(prefix.length),title:r.payload.title,style:style('',r.payload)}));
  const generic=new Map(genericRecords.map(r=>[r.slug.slice(prefix.length),r]));
  return {platformTags:[...known,...custom],
   editorialTags:[...new Set(metadata.tagSlugs??[])].map(id=>generic.get(id)).filter(Boolean).map(r=>({slug:r.slug.slice(prefix.length),title:r.payload.title,style:style('',r.payload)}))};
 }
 return {colors,validStyle,style,tagRecord,companyTagRecord,companyKey,companyPrefix,prefix,resolve,aliases,matchesPlatform,expandPlatforms};
});
