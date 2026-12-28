import {htmlToDOM} from 'html-react-parser';
import {fetchFeed,parseFeed} from './newsroom-worker.mjs';
import {sourceUrlKey} from './article-origin.mjs';
import {publicUrl,NewsroomError} from './newsroom.mjs';

// A collector discovers candidates; it never certifies editorial coverage.
// Dates without an explicit offset remain unverified and require human/DOT review.
export function parseDiscoveryPage(body,pageUrl){
 if(typeof body!=='string'||body.length>1048576)throw Error('conteúdo inválido ou grande demais');
 const page=new URL(pageUrl),sameOrigin=u=>{try{return !!publicUrl(u)&&new URL(u).origin===page.origin;}catch{return false;}};
 const isArticle=u=>{const x=new URL(u);return !/\/(?:tags?|categories|category|t)\//i.test(x.pathname)&&!(x.pathname.replace(/\/$/,'')===page.pathname.replace(/\/$/,'')&&x.searchParams.has('page'));};
 if(/<(?:rss|feed)\b/i.test(body)){
  if(/<!DOCTYPE|<!ENTITY/i.test(body))throw Error('feed XML inválido');
  const entries=[...body.matchAll(/<(item|entry)\b[^>]*>[\s\S]*?<\/\1>/gi)];
  const items=entries.flatMap(entry=>parseFeed('<rss><channel>'+entry[0]+'</channel></rss>')).map(x=>({title:x.title,url:x.url,date:x.date}));
  const links=htmlToDOM(body);let following=null;
  function findNext(n){
   const a=n.attribs??{};if(String(n.name??'').toLowerCase()==='link'&&String(a.rel??'').toLowerCase().split(/\s+/).includes('next')&&a.href){
    try{const u=new URL(a.href,page);if(sameOrigin(u.href))following??=u.href;}catch{}
   }
   for(const c of n.children??[])findNext(c);
  }
  links.forEach(findNext);
  return {items,nextUrl:following,kind:'feed'};
 }
 const nodes=htmlToDOM(body),items=[],fallback=[],next=[],feeds=[];
 const children=n=>n.children??[],tag=n=>String(n.name??'').toLowerCase();
 const content=n=>n.type==='text'?(n.data??''):children(n).map(content).join(' ');
 const find=(n,p)=>{if(p(n))return n;for(const c of children(n)){const x=find(c,p);if(x)return x;}return null;};
 function absolute(raw){if(typeof raw!=='string'||!raw.trim())return '';try{const u=new URL(raw,page);u.hash='';return u.href;}catch{return '';}}
 function walk(n){
  const name=tag(n),a=n.attribs??{},rel=String(a.rel??'').toLowerCase().split(/\s+/);
  if(name==='link'&&rel.includes('alternate')&&/rss|atom/i.test(a.type??'')){const u=absolute(a.href);if(sameOrigin(u))feeds.push(u);}
  if((name==='a'||name==='link')&&rel.includes('next')){const u=absolute(a.href);if(sameOrigin(u))next.push(u);}
  if(name==='article'){
   const heading=find(n,x=>/^h[1-6]$/.test(tag(x)));
   const anchor=heading&&find(heading,x=>tag(x)==='a'&&x.attribs?.href) || find(n,x=>tag(x)==='a'&&x.attribs?.href);
   const time=find(n,x=>tag(x)==='time'),url=absolute(anchor?.attribs?.href),title=content(heading??anchor??{}).replace(/\s+/g,' ').trim();
   if(sameOrigin(url)&&isArticle(url)&&sourceUrlKey(url)?.canonicalUrl!==sourceUrlKey(pageUrl)?.canonicalUrl&&title)items.push({url,title:title.slice(0,1000),date:String(time?.attribs?.datetime??(time?content(time):'')).trim().slice(0,100)});
  }
  // Many official indexes use headings in lists instead of <article>.
  // Restrict fallback to news-like paths and leave all items pending.
  if(name==='a'&&a.href){
   const u=absolute(a.href),title=content(n).replace(/\s+/g,' ').trim();
   if(sameOrigin(u)&&isArticle(u)&&title.length>=8&&/\/(?:news|topics|articles?|press|blog|info|detail)(?:\/|\?|$)/i.test(new URL(u).pathname+new URL(u).search)&&sourceUrlKey(u)?.canonicalUrl!==sourceUrlKey(pageUrl)?.canonicalUrl){
    const parent=n.parent,visible=parent?content(parent).replace(/\s+/g,' '):'';
    const date=visible.match(/\b20\d{2}[.\/-]\d{1,2}[.\/-]\d{1,2}\b/)?.[0]??'';
    fallback.push({url:u,title:title.slice(0,1000),date});
   }
  }
  if(!['script','style','nav','footer','header'].includes(name))children(n).forEach(walk);
 }
 nodes.forEach(walk);
 const unique=new Map();for(const item of [...items,...fallback]){const key=sourceUrlKey(item.url)?.urlHash;if(key&&!unique.has(key))unique.set(key,item);}
 return {items:[...unique.values()],nextUrl:next[0]??null,feedUrl:feeds[0]??null,kind:'html'};
}

// Exactly one page per call. Candidates are committed in revision-checked
// batches; the page cursor is saved last so interrupted requests can be retried.
export async function collectCoveragePage({coverage,runId,revision,slug,url,fetchPage=fetchFeed}){
 const run=await coverage.get(runId);
 if(run.state!=='running'||Number(run.revision)!==revision)throw new NewsroomError('CONFLICT','Rodada alterada; consulte novamente.');
 const company=run.snapshot.companies.find(c=>c.slug===slug),channel=company?.channels.find(c=>c.url===url);
 if(!channel)throw new NewsroomError('INVALID','Canal fora da rodada.');
 const previous=channel.discovery??{visited:[],nextUrl:url,exhausted:false,entries:0};
 if(previous.exhausted)throw new NewsroomError('INVALID','Coleta deste canal já chegou ao fim; falta validação editorial.');
 const page=previous.nextUrl??url;
 if(!publicUrl(page)||new URL(page).origin!==new URL(url).origin||previous.visited.includes(page)||previous.visited.length>=100)
  return coverage.queue(runId,revision,[{kind:'channel',slug,url,status:'blocked',detail:'Paginação inválida ou limite atingido; verificação manual necessária.',discovery:previous}]);
 let parsed;
 try{parsed=parseDiscoveryPage(await fetchPage(page,{document:true}),page);}
 catch(error){
  const detail=('Falha ao ler '+page+': '+String(error?.message??'erro').slice(0,300)+'; tentar canal alternativo.').slice(0,1000);
  return coverage.queue(runId,revision,[{kind:'channel',slug,url,status:'blocked',detail,discovery:previous}]);
 }
 if(!parsed.items.length&&!parsed.nextUrl&&!parsed.feedUrl){
  return coverage.queue(runId,revision,[{kind:'channel',slug,url,status:'blocked',detail:'Página sem itens extraíveis; pode depender de JavaScript ou exigir outro canal. '+page,discovery:previous}]);
 }
 const known=new Set(run.snapshot.candidates.map(c=>c.urlHash)),items=[];
 for(const found of parsed.items){
  const key=sourceUrlKey(found.url);if(!key||known.has(key.urlHash))continue;known.add(key.urlHash);
  items.push({kind:'candidate',slug,url:found.url,title:found.title,status:'pending',publishedAt:found.date,detail:'Descoberta em '+page+'; data, fato, duplicidade e mídia aguardam validação.'});
 }
 const visited=[...previous.visited,page];let next=parsed.nextUrl??(page===url&&parsed.feedUrl?parsed.feedUrl:null);
 // Stop at a conservative 72-hour boundary only when every entry has an
 // unambiguous timestamp and the page is ordered newest first. This is a
 // discovery boundary, never evidence that a channel was fully verified.
 const times=parsed.items.map(x=>{const s=x.date??'';return /(?:Z|[+-]\d{2}:?\d{2}|GMT|UTC)$/i.test(s)?Date.parse(s):NaN;});
 const rawStart=String(run.started_at??'').replace(' ','T');
 const started=Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(rawStart)?rawStart:rawStart+'Z');
 const boundary=times.length>0&&Number.isFinite(started)&&times.every(Number.isFinite)&&times.every((v,i)=>i===0||times[i-1]>=v)&&times.every(v=>v<started-72*3600000);
 // Without any timestamps after two pages, pagination cannot establish the
 // window. Record a blocker and let the editor use another source.
 const unknownWindow=Boolean(next&&parsed.items.length&&times.every(v=>!Number.isFinite(v))&&previous.visited.length>=1);
 if(boundary)next=null;
 if(unknownWindow)next=null;
 const loop=Boolean(next&&visited.includes(next));
 const discovery={visited,nextUrl:loop?null:next,exhausted:!next,entries:previous.entries+parsed.items.length,kind:parsed.kind};
 // Persist candidates in bounded transactions, then checkpoint the page last.
 // If a request is interrupted, the unchanged page cursor allows a retry;
 // already committed candidate hashes are skipped on the next call.
 let currentRevision=revision;
 while(items.length>99){
  const updated=await coverage.queue(runId,currentRevision,items.splice(0,100));
  currentRevision=Number(updated.revision);
 }
 items.push({kind:'channel',slug,url,status:loop||unknownWindow?'blocked':'pending',detail:'Página coletada: '+page+'. '+parsed.items.length+' itens encontrados; '+(loop?'paginação repetida; verificação manual necessária.':unknownWindow?'não foi possível determinar a janela com fuso; consultar fonte alternativa.':boundary?'limite de 72 horas alcançado; confirmar ordenação, canais alternativos e imprensa.':next?'há paginação ou feed pendente.':'confirmar janela, canais alternativos e pistas da imprensa.'),discovery});
 return coverage.queue(runId,currentRevision,items);
}

// The scheduled agent can repeatedly request the next page without maintaining
// a separate cursor. Blocked and exhausted channels remain visible for review.
export async function advanceCoveragePage({coverage,runId,revision,fetchPage=fetchFeed}){
 const run=await coverage.get(runId);
 if(run.state!=='running'||Number(run.revision)!==revision)throw new NewsroomError('CONFLICT','Rodada alterada; consulte novamente.');
 const queue=run.snapshot.companies.flatMap(company=>company.channels.filter(c=>c.status==='pending'&&!c.discovery?.exhausted).map(channel=>({company,channel})));
 queue.sort((a,b)=>(a.channel.discovery?.visited?.length??0)-(b.channel.discovery?.visited?.length??0));
 if(queue.length)return collectCoveragePage({coverage,runId,revision,slug:queue[0].company.slug,url:queue[0].channel.url,fetchPage});
 return {...run,collectionIdle:true};
}
