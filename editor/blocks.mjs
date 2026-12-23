// Portable, validated blocks shared by the editor, DOT and SSR.
export const blockLabels={gallery:'Galeria',video:'Vídeo incorporado',prices:'Tabela de preços',editions:'Comparação de edições',purchase:'Bloco de compra',related:'Matérias relacionadas',callout:'Destaque de informação'};
export const validId=v=>typeof v==='string'&&v.length<=120&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const str=(v,n=240)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const ids=(v,min,max)=>Array.isArray(v)&&v.length>=min&&v.length<=max&&v.every(validId)&&new Set(v).size===v.length;
export function videoEmbed(url){
 try{
  const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  let id=null;
  if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch')id=u.searchParams.get('v');
  if(u.hostname==='youtu.be')id=u.pathname.slice(1);
  if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return 'https://www.youtube-nocookie.com/embed/'+id;
  if(['vimeo.com','www.vimeo.com'].includes(u.hostname)&&/^\/\d{1,12}$/.test(u.pathname))return 'https://player.vimeo.com/video'+u.pathname;
 }catch{}
 return null;
}
export function validateBlock(kind,data){
 if(!Object.hasOwn(blockLabels,kind)||!data||typeof data!=='object'||Array.isArray(data))throw Error('Bloco inválido.');
 const d=data;let out;
 if(kind==='gallery'&&ids(d.media,2,12))out={media:d.media,caption:str(d.caption,500)?d.caption:''};
 if(kind==='video'&&videoEmbed(d.url)&&validId(d.rights))out={url:d.url,rights:d.rights};
 if(kind==='prices'&&ids(d.offers,1,12))out={offers:d.offers};
 if(kind==='purchase'&&validId(d.offer))out={offer:d.offer};
 if(kind==='related'&&ids(d.articles,1,8))out={articles:d.articles};
 if(kind==='callout'&&str(d.title,160)&&str(d.text,2000))out={title:d.title,text:d.text};
 if(kind==='editions'&&Array.isArray(d.rows)&&d.rows.length>=2&&d.rows.length<=8&&
  d.rows.every(r=>r&&str(r.name,120)&&str(r.features,1000)))out={rows:d.rows.map(r=>({name:r.name,features:r.features}))};
 if(!out)throw Error('Preencha os campos do bloco '+blockLabels[kind]+'.');
 return out;
}
export function blockReferences(doc){
 const refs={media:[],offers:[],videos:[],articles:[]};
 for(const n of doc?.content??[]){
  if(n.type!=='editorialBlock')continue;
  const {kind,data}=n.attrs;
  if(kind==='gallery')refs.media.push(...data.media);
  if(kind==='prices')refs.offers.push(...data.offers);
  if(kind==='purchase')refs.offers.push(data.offer);
  if(kind==='video')refs.videos.push(data.rights);
  if(kind==='related')refs.articles.push(...data.articles);
 }
 return refs;
}
