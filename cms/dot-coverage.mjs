import {randomUUID} from 'node:crypto';
import {NewsroomError,publicUrl} from './newsroom.mjs';

const fail=(code,message)=>{throw new NewsroomError(code,message);};
const validSlug=v=>typeof v==='string'&&v.length<=120&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
const validId=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const parse=v=>typeof v==='string'?JSON.parse(v):v;
const reason=v=>typeof v==='string'&&v.trim().length>0&&v.length<=1000;
export function summarizeCoverage(snapshot){
 const companies=snapshot.companies??[];
 const count=status=>companies.filter(c=>c.status===status).length;
 return {total:companies.length,verified:count('verified'),blocked:count('blocked'),pending:count('pending'),
  complete:companies.length>0&&companies.every(c=>c.status==='verified')};
}
export function applyCoverage(snapshot,items){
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
export function createDotCoverage(pool,{siteId='gameshow'}={}){
 async function read(c,id,lock=false){
  if(!validId(id))fail('INVALID','Identificador de rodada inválido.');
  const [rows]=await c.execute('SELECT run_id,started_at,finished_at,state,snapshot,revision FROM gs_dot_coverage_run WHERE site_id=? AND run_id=?'+(lock?' FOR UPDATE':''),[siteId,id]);
  if(!rows[0])fail('NOT_FOUND','Rodada não encontrada.');const row=rows[0];row.snapshot=parse(row.snapshot);row.summary=summarizeCoverage(row.snapshot);return row;
 }
 async function transaction(fn){const c=await pool.getConnection();try{await c.beginTransaction();const result=await fn(c);await c.commit();return result;}catch(e){await c.rollback();throw e;}finally{c.release();}}
 return {
  async start(){
   const [rows]=await pool.execute("SELECT slug,payload FROM gs_newsroom_record WHERE site_id=? AND kind='source' AND state IN ('draft','published') ORDER BY slug",[siteId]);
   const companies=rows.map(row=>({slug:row.slug,payload:parse(row.payload)})).filter(row=>row.payload.category==='company')
    .map(row=>({slug:row.slug,name:row.payload.name,url:row.payload.url,status:'pending',sources:[],reason:'',checkedAt:null}));
   if(!companies.length)fail('BLOCKED','Nenhuma empresa cadastrada para a rodada.');
   const id=randomUUID(),snapshot={companies};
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
  async finish(id,revision){
   if(!Number.isSafeInteger(revision)||revision<1)fail('INVALID','Revisão inválida.');
   return transaction(async c=>{const run=await read(c,id,true);if(run.state!=='running'||Number(run.revision)!==revision)fail('CONFLICT','Rodada encerrada ou alterada.');
    const state=run.summary.complete?'complete':'incomplete';await c.execute('UPDATE gs_dot_coverage_run SET state=?,finished_at=UTC_TIMESTAMP(6),revision=revision+1 WHERE site_id=? AND run_id=?',[state,siteId,id]);return read(c,id);});
  }
 };
}
