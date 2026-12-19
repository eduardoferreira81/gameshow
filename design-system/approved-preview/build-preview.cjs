const fs=require('fs'),path=require('path'),assert=require('assert');
const {surfaceClasses,featureCard,releaseCard}=require('./cards.cjs');
const {applyConsolePreview}=require('./console-preview.cjs');
const lockups=require('./platform-lockups.json');
const base=require('node:zlib').gunzipSync(fs.readFileSync(path.join(__dirname,'preview-base.html.gz'))).toString('utf8');
const css=fs.readFileSync(path.join(__dirname,'cards.css'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'console-timeline.css'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'light-mode.css'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'platform-layout.css'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'light-review.css'),'utf8');
const key='const {pages,styles,scripts,assets,searchIndex}=',a=base.indexOf(key)+key.length,b=base.indexOf(';(function boot',a),data=JSON.parse(base.slice(a,b));
const lockupIds=Object.fromEntries(Object.entries(lockups).map(([name,src])=>[name,data.assets.push(src)-1]));
const home=data.pages['/'];
let calendar=0,retro=0;
function releaseFromMarkup(href,inner){
 const date=inner.match(/<time[^>]*dateTime="([^"]+)"/i)?.[1],month=inner.match(/<time[\s\S]*?<small>([^<]+)<\/small>/)?.[1];
 const title=inner.match(/<b>([\s\S]*?)<\/b>/g)?.[1]?.replace(/<\/?b>/g,'');
 const game=data.pages[href]?.body??'';
 const marks=game.match(/<div class="platform-marks">([\s\S]*?)<\/div>/)?.[1];
 const platforms=marks??inner.match(/<span class="platform-marks">([\s\S]*?)<\/span><\/span>/)?.[1];
 const image=game.match(/<img[^>]*class="[^"]*(?:game-cover|game-hero)[^"]*"[^>]*src="([^"]+)"/)?.[1];
 assert(date&&month&&title&&platforms,'Incomplete release card: '+href);
 const card=releaseCard({titleHtml:title,platformsHtml:platforms,day:date,month,href,image});
 return card.replace(/<span class="platform-mark" title="([^"]+)"><img[^>]*><\/span>/g,(whole,name)=>lockupIds[name]!==undefined?'<span class="platform-mark" title="'+name+'" style="display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;max-width:none!important;min-width:0!important;height:70px!important;padding:0!important;background:transparent!important"><img style="display:block!important;width:100%!important;max-width:none!important;height:70px!important;max-height:none!important;object-fit:contain!important" src="__GS_ASSET_'+lockupIds[name]+'__" alt="'+name+'"></span>':whole)
  .replace(/<span class="platform-mark" title="PC"><b>PC<\/b><\/span>/g,'<span class="platform-mark" title="PC" style="display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;height:70px!important;background:transparent!important"><b style="font-size:32px!important;line-height:1!important">PC</b></span>')
  .replace('<span class="ds-calendar-release__platforms">','<span class="ds-calendar-release__platforms" style="display:grid!important;grid-auto-flow:row!important;grid-template-columns:repeat(auto-fit,minmax(min(90px,100%),1fr))!important;align-items:center!important;align-self:stretch!important;gap:8px!important;width:100%!important;max-width:none!important">');
}
home.body=home.body.replace(/<a class="ds-unified-card home-release-row[^"]*" href="([^"]+)">([\s\S]*?)<\/a>/g,(whole,href,inner)=>{
 const date=inner.match(/<time[^>]*dateTime="([^"]+)"/)?.[1],month=inner.match(/<time[\s\S]*?<small>([^<]+)<\/small>/)?.[1];
 const title=inner.match(/<span class="home-release-copy">\s*<b>([\s\S]*?)<\/b>/)?.[1];
 const platforms=inner.match(/<small>([\s\S]*?)<\/small>/g)?.at(-1)?.replace(/<\/?small>/g,'');
 assert(date&&month&&title&&platforms);calendar++;
 return whole.replace(/(<small>)([^<]+)(<\/small>)/,(_,a,m,b)=>a+m+' '+date.slice(0,4)+b)
   .replace('class="ds-unified-card home-release-row','class="ds-unified-card home-release-row ds-home-release-compact');
});
home.body=home.body.replace(/<article[^>]*data-card-destination="([^"]+)"[^>]*class="[^"]*ds-feature-card[^"]*"[^>]*>[\s\S]*?<\/article>/g,(whole,href)=>{
 const title=whole.match(/<h3>([\s\S]*?)<\/h3>/)?.[1],desc=whole.match(/<p>([\s\S]*?)<\/p>/)?.[1];
 assert(title&&desc);retro++;
 return featureCard({titleHtml:title,descriptionHtml:desc,href,action:'Explorar'});
});
assert(calendar&&retro,'Calendar and Retro Lab must use the same component');
let directoryCards=0;
for(const p of Object.values(data.pages)){
 p.body=p.body.replace(/<a class="ds-unified-card release-row\b[^"]*" href="([^"]+)">([\s\S]*?)<\/a>/g,(_,href,inner)=>{
  directoryCards++;return releaseFromMarkup(href,inner);
 });
}
assert(directoryCards>0,'Release directory must use the shared card');
// The panel handles background clicks. A stretched header link would cover its game links.
home.body=home.body.replace(/class="ds-text-link ds-card-destination" href="\/lancamentos\/"/g,'class="ds-text-link" href="/lancamentos/"');
for(const p of Object.values(data.pages)){
 p.body=p.body.replace(/class="([^"]*\bds-card-surface\b[^"]*)"/g,(_,classes)=>{
  const kind=classes.includes('ds-card-surface--panel')?'panel':'item';
  const rest=classes.split(/\s+/).filter(c=>!/^ds-card-surface(?:--(?:panel|item))?$/.test(c));
  return 'class="'+[...rest,surfaceClasses(kind,{interactive:classes.includes('ds-calendar-panel')})].join(' ')+'"';
 });
 p.sheets=p.sheets.map(s=>s==='/preview-v19.css'?'/design-system/cards.css':s);
}
for(const [route,p] of Object.entries(data.pages)){
 const current=route.split('/')[1];
 p.body=p.body.replace(/<header id="topo"[\s\S]*?<\/header>/,header=>
  header.replace(/<a href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>/g,(whole,href,attrs,content)=>{
   if(!attrs.includes('ds-nav-link'))return whole;
   if(href==='/')return '';
   const clean=attrs.replace(/\saria-current="[^"]*"/g,'');
   return '<a href="'+href+'"'+clean+(href.split('/')[1]===current?' aria-current="page"':'')+'>'+content+'</a>';
  }));
}
delete data.styles['/preview-v19.css'];data.styles['/design-system/cards.css']=css;
const platforms=applyConsolePreview(data);
for(const page of Object.values(data.pages)){
 page.body=page.body.replace(/<span class="platform-mark" title="([^"]+)"/g,(_,title)=>{
  const brand=/^(PS\d|PlayStation)/i.test(title)?'playstation':/^Nintendo/i.test(title)?'nintendo':/^Xbox/i.test(title)?'xbox':'pc';
  return '<span class="platform-mark" data-platform-brand="'+brand+'" title="'+title+'"';
 });
}
const out=base.slice(0,a)+JSON.stringify(data).replace(/</g,'\\u003c')+base.slice(b);
const output=process.argv[2];if(!output)throw Error('Output path required');
fs.writeFileSync(output,out);console.log({calendar,directoryCards,retro,platforms,pages:Object.keys(data.pages).length});
