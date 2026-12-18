// Shared release chronology. Partial dates sort after known dates within their precision.
const knownReleases={
 'sega-saturn':[{region:'Japão',date:'1994-11-22',sourceUrl:'https://www.sega.jp/fb/segahard/ss/'}],
 playstation:[{region:'Japão',date:'1994-12-03',sourceUrl:'https://www.playstation.com/pt-br/playstation-history/1994-ps-one/'}],
 'nintendo-64':[{region:'Japão',date:'1996-06-23',sourceUrl:'https://www.nintendo.com/en-gb/Hardware/Nintendo-History/Nintendo-History-625945.html'}]
};
const marks={
 'sega-saturn':{file:'sega-saturn.png',source:'https://commons.wikimedia.org/wiki/File:Sega_Saturn_USA_logo.svg',label:'Sega Saturn · marca dos EUA'},
 'nintendo-64':{file:'nintendo-64.svg',source:'https://www.ssbwiki.com/File:Nintendo_64_logo.svg',label:'Nintendo 64 · símbolo colorido'},
 playstation:{file:'playstation.svg',source:'https://commons.wikimedia.org/wiki/File:Playstation_logo_colour.svg',label:'PlayStation · símbolo colorido'}
};
const validDate=s=>{
 if(typeof s!=='string'||!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(s))return false;
 const full=s.length===4?s+'-01-01':s.length===7?s+'-01':s;
 return Number(s.slice(0,4))>=1950 && Number(s.slice(0,4))<=2200 &&
  Number.isFinite(Date.parse(full)) && new Date(full).toISOString().slice(0,10)===full;
};
const dateKey=s=>s.length===4?s+'-99-99':s.length===7?s+'-99':s;
function firstRelease(item){
 const dates=(Array.isArray(item.releaseDates)?item.releaseDates:[]).map(d=>d?.date).filter(validDate).sort((a,b)=>dateKey(a).localeCompare(dateKey(b)));
 const fallback=String(item.year??'');
 return dates[0]??(validDate(fallback)?fallback:'');
}
const compareRelease=(a,b)=>{
 const x=firstRelease(a),y=firstRelease(b);
 return (x&&y?dateKey(x).localeCompare(dateKey(y)):x?-1:y?1:0)||String(a.id??a.slug).localeCompare(String(b.id??b.slug));
};
const family=kind=>['handheld','hybrid','portatil'].includes(kind)?'portatil':'mesa';
function neighbors(items,current,view='generation'){
 const type=family(current.kind);
 const list=items.filter(c=>family(c.kind)===type).sort((a,b)=>
   (view==='brand'?String(a.maker??'').localeCompare(String(b.maker??''),'pt-BR'):Number(a.generation??99)-Number(b.generation??99))||compareRelease(a,b));
 const i=list.findIndex(c=>(c.id??c.slug)===(current.id??current.slug));
 return {previous:i>0?list[i-1]:null,next:i>=0?list[i+1]??null:null,index:i+1,total:list.length,type};
}
function validReleaseDates(dates){
 return Array.isArray(dates)&&dates.length<=30&&dates.every(d=>d&&typeof d.region==='string'&&d.region.trim().length>0&&d.region.length<=80&&validDate(d.date)&&
  typeof d.sourceUrl==='string'&&/^https:\/\/[^\s/@]+(?:\/[^\s]*)?$/.test(d.sourceUrl));
}
module.exports={knownReleases,marks,validDate,validReleaseDates,firstRelease,compareRelease,family,neighbors};
