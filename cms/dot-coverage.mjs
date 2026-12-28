import {randomUUID} from 'node:crypto';
import {NewsroomError,publicUrl} from './newsroom.mjs';
import {companyNewsChannels} from './company-news-channels.mjs';
import {sourceUrlKey} from './article-origin.mjs';

const fail=(code,message)=>{throw new NewsroomError(code,message);};
const validSlug=v=>typeof v==='string'&&v.length<=120&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const validId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const reason=v=>typeof v==='string'&&v.trim().length>0&&v.length<=1000;
export function summarizeCoverage(snapshot){
 const companies=snapshot.companies??[];
 const count=status=>companies.filter(c=>c.status===status).length;
 if(snapshot.version===2){
  const channels=companies.flatMap(c=>c.channels), candidates=snapshot.candidates??[];
  const unresolved=candidates.filter(c=>!['covered','outside_date','not_news','review'].includes(c.status)||c.mediaPending===true).length;
  const candidateCounts=Object.fromEntries([...new Set(candidates.map(c=>c.status))].map(status=>[status,candidates.filter(c=>c.status===status).length]));
  return {total:companies.length,verified:count('verified'),blocked:count('blocked'),pending:count('pending'),
   channelsTotal:channels.length,channelsVerified:channels.filter(c=>c.status==='verified').length,
   candidatesTotal:candidates.length,candidatesPending:unresolved,candidateCounts,
   complete:companies.length>0&&companies.every(c=>c.status==='verified')&&unresolved===0};
 }
 return {total:companies.length,verified:count('verified'),blocked:count('blocked'),pending:count('pending'),
  complete:companies.length>0&&companies.every(c=>c.status==='verified')};
}
export function applyCoverage(snapshot,items){
 if(snapshot.version===2)fail('INVALID','Registre cada canal da rodada, não apenas a empresa.');
 if(!Array.isArray(items)||!items.length||items.length>100)fail('INVALID','Lote de cobertura inválido.');
 const companies=snapshot.companies.map(c=>({...c}));const bySlug=new Map(companies.map(c=>[c.slug,c]));const seen=new Set();
 for(const item of items){
  if(!item||!validSlug(item.slug)||seen.has(item.slug)||!bySlug.has(item.slug)||!['verified','blocked'].includes(item.status))fail('INVALID','Empresa ou estado inválido.');
  if(!Array.isArray(item.sources)||item.sources.length>20||!item.sources.every(s=>publicUrl(s.url)&&reason(s.detail)))fail('INVALID','Fontes e evidências inválidas.');
  if(item.status==='verified'&&!item.sources.length)fail('INVALID','Informe a fonte efetivamente examinada.');
  if(item.status==='blocked'&&!reason(item.reason))fail('INVALID','Informe o motivo do bloqueio.');
  const entry=bySlug.get(item.slug);Object.assign(entry,{status:item.status,sources:item.sources.map(s=>({url:publicUrl(s.url),detail:s.detail})),
   reason:item.status==='blocked'?item.reason:'',checkedAt:new Date().toISOString()});seen.add(item.slug);
 }
 return {...snapshot,companies};
}
const candidateStates=['pending','covered','outside_date','not_news','date_pending','source_pending','media_pending','ready','review','failed'];
export function applyCoverageQueue(snapshot,items){
 if(snapshot.version!==2||!Array.isArray(items)||!items.length||items.length>100)fail('INVALID','Lote de fila inválido.');
 const next=structuredClone(snapshot),companies=new Map(next.companies.map(c=>[c.slug,c]));
 for(const item of items){
  const company=companies.get(item?.slug);
  // Independent discoveries remain auditable even when the publisher is not
  // present in the catalog snapshot. They must not become a fictitious company.
  const external=item?.kind==='candidate'&&item.slug==='external';
  if(!company&&!external)fail('INVALID','Empresa fora da rodada.');
  if(item.kind==='channel'){
   const url=publicUrl(item.url);if(!url||!['verified','blocked','pending'].includes(item.status))fail('INVALID','Canal ou estado inválido.');
   if(item.status!=='pending'&&!reason(item.detail))fail('INVALID','Informe a evidência ou o motivo do bloqueio.');
   if(item.status==='verified'&&!reason(item.dates))fail('INVALID','Informe as datas efetivamente verificadas.');
   let channel=company.channels.find(c=>c.url===url);
   if(!channel){if(company.channels.length>=50)fail('INVALID','Limite de canais por empresa.');channel={url};company.channels.push(channel);}
   Object.assign(channel,{status:item.status,detail:item.detail??'',dates:item.dates??'',checkedAt:item.status==='pending'?null:new Date().toISOString()});
   if(item.discovery!==undefined){
    const d=item.discovery;
    if(!d||typeof d!=='object'||!Array.isArray(d.visited)||d.visited.length>100||!d.visited.every(u=>publicUrl(u))||
       (d.nextUrl!==null&&!publicUrl(d.nextUrl))||typeof d.exhausted!=='boolean'||!Number.isSafeInteger(d.entries)||d.entries<0)
     fail('INVALID','Progresso de coleta inválido.');
    channel.discovery=structuredClone(d);
    channel.checkedAt=new Date().toISOString();
   }
   company.audit=null;
   company.status=company.channels.some(c=>c.status==='blocked')?'blocked':'pending';
  }else if(item.kind==='company'){
   if(!reason(item.detail)||!reason(item.pressEvidence)||!company.channels.length||company.channels.some(c=>c.status!=='verified'))fail('INVALID','Conclua os canais e informe a descoberta e a checagem da imprensa.');
   company.audit={detail:item.detail,pressEvidence:item.pressEvidence,checkedAt:new Date().toISOString()};company.status='verified';
  }else if(item.kind==='candidate'){
   const key=sourceUrlKey(item.url);
   if(!key||!candidateStates.includes(item.status)||!reason(item.title)||!reason(item.detail))fail('INVALID','Pauta, estado ou evidência inválida.');
   if(item.status==='review'&&!validSlug(item.articleSlug))fail('INVALID','Informe a matéria confirmada em revisão.');
   if(item.status==='covered'&&!validSlug(item.articleSlug))fail('INVALID','Informe a matéria existente.');
   const existing=next.candidates.find(c=>c.urlHash===key.urlHash);
   if(existing&&existing.company!==item.slug)fail('CONFLICT','Pauta já registrada por outra empresa.');
   if(item.publishedAt!==undefined&&(typeof item.publishedAt!=='string'||item.publishedAt.length>100))fail('INVALID','Data original inválida.');
   if(item.mediaPending!==undefined&&typeof item.mediaPending!=='boolean')fail('INVALID','Pendência de mídia inválida.');
   const value={company:item.slug,url:item.url,...key,title:item.title,status:item.status,detail:item.detail,publishedAt:item.publishedAt??'',articleSlug:item.articleSlug??'',mediaPending:item.mediaPending??existing?.mediaPending??false,updatedAt:new Date().toISOString()};
   if(existing)Object.assign(existing,value);else{if(next.candidates.length>=5000)fail('INVALID','Limite de pautas da rodada.');next.candidates.push(value);}
  }else fail('INVALID','Tipo de item inválido.');
 }
 return next;
}
export function createDotCoverage(pool,{siteId='gameshow'}={}){
 async function read(c,id,lock=false){
  if(!validId(id))fail('INVALID','Identificador de rodada inválido.');
  const [rows]=await c.execute('SELECT run_id,started_at,finished_at,state,snapshot,revision FROM gs_dot_coverage_run WHERE site_id=? AND run_id=?'+(lock?' FOR UPDATE':''),[siteId,id]);
  if(!rows[0])fail('NOT_FOUND','Rodada não encontrada.');const row=rows[0];row.snapshot=parse(row.snapshot);row.summary=summarizeCoverage(row.snapshot);return row;
 }
 async function transaction(fn){const c=await pool.getConnection();try{await c.beginTransaction();const result=await fn(c);await c.commit();return result;}catch(e){await c.rollback();throw e;}finally{c.release();}}
 return {
  async start(){
   const [rows]=await pool.execute("SELECT slug,payload FROM gs_newsroom_record WHERE site_id=? AND kind='source' ORDER BY slug",[siteId]);
   const companies=rows.map(row=>({slug:row.slug,payload:parse(row.payload)})).filter(row=>row.payload.category==='company')
    .map(companyNewsChannels).map(row=>({slug:row.slug,name:row.payload.name,url:row.payload.url,status:'pending',sources:[],reason:'',checkedAt:null,
     channels:[...new Set([...(row.payload.newsChannels??[]),row.payload.feedUrl,...(row.payload.archiveUrls??[]),...(row.payload.archiveIndexUrls??[])].filter(url=>publicUrl(url)))].map(url=>({url,status:'pending',detail:'',dates:'',checkedAt:null}))}));
   if(!companies.length)fail('BLOCKED','Nenhuma empresa cadastrada para a rodada.');
   const id=randomUUID(),snapshot={version:2,companies,candidates:[]};
   await pool.execute('INSERT INTO gs_dot_coverage_run(site_id,run_id,snapshot) VALUES(?,?,?)',[siteId,id,JSON.stringify(snapshot)]);
   return read(pool,id);
  },
  async get(id){return read(pool,id);},
  async latest(){const [rows]=await pool.execute('SELECT run_id FROM gs_dot_coverage_run WHERE site_id=? ORDER BY started_at DESC,run_id DESC LIMIT 1',[siteId]);return rows[0]?read(pool,rows[0].run_id):null;},
  async record(id,revision,items){
   if(!Number.isSafeInteger(revision)||revision<1)fail('INVALID','Revisão inválida.');
   return transaction(async c=>{const run=await read(c,id,true);if(run.state!=='running'||Number(run.revision)!==revision)fail('CONFLICT','Rodada encerrada ou alterada.');
    const snapshot=applyCoverage(run.snapshot,items);await c.execute('UPDATE gs_dot_coverage_run SET snapshot=?,revision=revision+1 WHERE site_id=? AND run_id=?',[JSON.stringify(snapshot),siteId,id]);return read(c,id);});
  },
  async queue(id,revision,items){
   if(!Number.isSafeInteger(revision)||revision<1)fail('INVALID','Revisão inválida.');
   return transaction(async c=>{const run=await read(c,id,true);if(run.state!=='running'||Number(run.revision)!==revision)fail('CONFLICT','Rodada encerrada ou alterada.');
    const snapshot=applyCoverageQueue(run.snapshot,items);
    for(const item of items.filter(i=>i.kind==='candidate'&&['review','covered'].includes(i.status))){
     const [articles]=await c.execute('SELECT state FROM gs_article WHERE site_id=? AND slug=? FOR UPDATE',[siteId,item.articleSlug]);
     if(!articles.length||(item.status==='review'&&articles[0].state!=='review'))fail('CONFLICT','Matéria não encontrada ou não está em revisão.');
    }
    await c.execute('UPDATE gs_dot_coverage_run SET snapshot=?,revision=revision+1 WHERE site_id=? AND run_id=?',[JSON.stringify(snapshot),siteId,id]);return read(c,id);});
  },
  async resume(id,revision){
   if(!Number.isSafeInteger(revision)||revision<1)fail('INVALID','Revisão inválida.');
   return transaction(async c=>{const run=await read(c,id,true);if(run.state!=='incomplete'||Number(run.revision)!==revision)fail('CONFLICT','Rodada não está incompleta ou foi alterada.');
    await c.execute("UPDATE gs_dot_coverage_run SET state='running',finished_at=NULL,revision=revision+1 WHERE site_id=? AND run_id=?",[siteId,id]);return read(c,id);});
  },
  async finish(id,revision){
   if(!Number.isSafeInteger(revision)||revision<1)fail('INVALID','Revisão inválida.');
   return transaction(async c=>{const run=await read(c,id,true);if(run.state!=='running'||Number(run.revision)!==revision)fail('CONFLICT','Rodada encerrada ou alterada.');
    const state=run.summary.complete?'complete':'incomplete';await c.execute('UPDATE gs_dot_coverage_run SET state=?,finished_at=UTC_TIMESTAMP(6),revision=revision+1 WHERE site_id=? AND run_id=?',[state,siteId,id]);return read(c,id);});
  }
 };
}
