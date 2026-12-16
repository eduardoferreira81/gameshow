import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { createArticleMedia } from './article-media.mjs';
import { createGameshow } from '../server/app.mjs';
import { createAdminAuth, hashAdminPassword } from './admin-auth.mjs';
import { createArticleDesk } from './article-desk.mjs';
import { createEditorialService } from './editorial.mjs';
import { createArticleSchedule, scheduleUtc } from './article-schedule.mjs';

const runNode=promisify(execFile);

test('schedule accepts explicit offset dates only and normalizes UTC with calendar validation',()=>{
  assert.equal(scheduleUtc('2028-02-29T23:45-03:00'),'2028-03-01T02:45:00.000Z');
  assert.equal(scheduleUtc('2038-01-01T01:15:48+05:30'),'2037-12-31T19:45:48.000Z');
  for(const value of ['2027-02-29T12:00Z','2030-06-31T12:00Z','2030-06-01T24:00Z','2030-06-01T12:00',
    '2030-06-01T12:00+04:60','2030-06-01T12:00+14:01','2030-06-01T12:00-00:00','1000-01-01T00:00+01:00'])
    assert.throws(()=>scheduleUtc(value),{code:'INVALID_INPUT'});
});

test('real scheduler: approval, audited rescheduling, concurrent due runs and no redeploy',{skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes'},async()=>{
  const { createPool,createConnection }=await import('mysql2/promise');
  const database='gs_schedule_'+randomBytes(8).toString('hex'),siteId='gameshow';
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const base={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)base.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const admin=await createConnection(base);
  let owned=false,pool,server;
  try{
    await admin.query('CREATE DATABASE `'+database+'` CHARACTER SET utf8mb4');owned=true;
    await admin.query('USE `'+database+'`');
    for(const file of ['001-editorial.sql','002-admin-auth.sql','009-article-revisions.sql','010-article-categories.sql','011-article-media.sql','012-article-schedule.sql','014-article-corrections.sql','015-article-tags.sql']){
      const sql=await readFile(new URL('./migrations/'+file,import.meta.url),'utf8');
      for(const ddl of sql.split(';').map(x=>x.trim()).filter(Boolean))await admin.query(ddl);
    }
    pool=createPool({...base,database,timezone:'Z',supportBigNumbers:true,bigNumberStrings:true});
    const password=randomBytes(32).toString('hex'),hash=await hashAdminPassword(password);
    await pool.execute(`INSERT INTO gs_admin_account (site_id,login_name,password_hash,role) VALUES
      ('gameshow','writer',?,'admin'),('gameshow','publisher',?,'publisher'),('other','publisher',?,'publisher')`,[hash,hash,hash]);
    const auth=createAdminAuth(pool,{siteId}),foreign=createAdminAuth(pool,{siteId:'other'});
    const {token:writer}=await auth.login('writer',password);
    const {token:publisher}=await auth.login('publisher',password);
    const {token:outsider}=await foreign.login('publisher',password);
    const desk=createArticleDesk(pool,{siteId}),worker=createArticleSchedule(pool,{siteId});
    await desk.createCategory(writer,'retro','Retro homologação');
    await desk.createTag(writer,'arcade','Etiqueta arcade QA');
    await desk.createTag(writer,'corrigida','Etiqueta revisada QA');
    await assert.rejects(desk.createTag(publisher,'privada','Etiqueta privada'),{code:'FORBIDDEN'});
    await pool.execute("INSERT INTO gs_editorial_tag (site_id,slug,label,created_by) VALUES ('other','privada','Outro site',1)");
    for(const tags of [['privada'],['arcade','arcade'],Array.from({length:9},(_,i)=>'tag-'+i)])
      await assert.rejects(desk.create(writer,'tag-invalida',{title:'Inválida',summary:'',body:'Inválido',tags}),{code:'INVALID_INPUT'});
    assert.equal(await desk.get(writer,'tag-invalida'),null);
    const media=createArticleMedia(pool,{siteId});
    const payload={bytes:await sharp({create:{width:640,height:360,channels:3,background:'#9353b1'}}).png().toBuffer(),
      alt:'Imagem de teste de agendamento',caption:'Legenda',credit:'QA',license:'cc0-1.0',source:'https://example.org/acervo/arte',focalX:61,focalY:42};
    async function approved(slug,image){
      await desk.create(writer,slug,{title:'Matéria '+slug,summary:'Demonstração',body:'Conteúdo aprovado',category:'retro',tags:['arcade'],...(image?{image}:{})});
      await desk.transition(writer,slug,1,'submit');
      await desk.transition(publisher,slug,2,'approve');
    }
    const revision=randomBytes(20).toString('hex');
    server=createGameshow({editorial:createEditorialService(pool,{siteId,includeCategories:true}),media,revision});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    const article=s=>fetch(origin+'/noticias/'+s+'/');
    const clock={at:'2038-11-25T09:30-03:00'};
    assert.equal(await worker.get(writer,'mat-a'),null);
    await assert.rejects(worker.schedule(outsider,'mat-a',3,clock),{code:'FORBIDDEN'});
    const cover=await media.upload(writer,payload);
    await media.moderate(publisher,cover.id,'approve');
    await approved('mat-a',cover.id);
    await assert.rejects(worker.schedule(writer,'mat-a',3,clock),{code:'FORBIDDEN'});
    await assert.rejects(worker.schedule(publisher,'mat-a',2,clock),{code:'CONFLICT'});
    await assert.rejects(worker.schedule(publisher,'mat-a',3,{at:'2001-01-01T00:00Z'}),{code:'INVALID_INPUT'});
    const first=await worker.schedule(publisher,'mat-a',3,clock);
    assert.deepEqual(first,{slug:'mat-a',articleRevision:3,version:1,at:'2038-11-25T12:30:00.000Z',status:'pending'});
    await assert.rejects(worker.schedule(publisher,'mat-a',3,clock),{code:'CONFLICT'});
    const update=await worker.schedule(publisher,'mat-a',3,{at:'2038-11-26T09:30-03:00',expectedVersion:1});
    assert.equal(update.version,2);
    assert.equal((await article('mat-a')).status,404);
    assert.equal(await media.getPublished(cover.id),null);
    assert.deepEqual(await worker.planDue(),{due:0});
    await assert.rejects(worker.cancel(publisher,'mat-a',1),{code:'CONFLICT'});
    assert.equal((await worker.cancel(publisher,'mat-a',2)).status,'cancelled');
    await worker.schedule(publisher,'mat-a',3,{...clock,expectedVersion:3});
    // Simulate elapsed time, only on this disposable schema.
    const makeDue=slug=>pool.execute("UPDATE gs_article_schedule SET publish_at='2001-01-01 00:00:00' WHERE site_id=? AND slug=?",[siteId,slug]);
    await makeDue('mat-a');
    const runs=await Promise.all([worker.runDue(),worker.runDue()]);
    assert.equal(runs.reduce((n,x)=>n+x.published,0),1);
    assert.equal(runs.reduce((n,x)=>n+x.failed,0),0);
    assert.equal((await worker.get(writer,'mat-a')).status,'published');
    assert.equal((await (await fetch(origin+'/healthz')).json()).revision,revision);
    const page=await article('mat-a');
    assert.equal(page.status,200);
    const html=await page.text();
    assert.match(html,/Retro homologação/u);
    assert.match(html,/Etiqueta arcade QA/u);
    assert.deepEqual((await desk.get(writer,'mat-a')).tags,['arcade']);
    assert.deepEqual((await desk.list(writer,{tag:'arcade'})).rows.map(row=>row.slug),['mat-a']);
    assert.match(html,/Imagem de teste de agendamento/u);
    assert.equal((await media.getPublishedCover('mat-a')).id,cover.id);
    const [[savedCategory]]=await pool.execute(`SELECT category_slug FROM gs_article_revision_category
      WHERE site_id=? AND slug=? AND revision=4`,[siteId,'mat-a']);
    assert.equal(savedCategory.category_slug,'retro');
    const [events]=await pool.execute('SELECT event FROM gs_article_schedule_event WHERE site_id=? AND slug=? ORDER BY version',[siteId,'mat-a']);
    assert.deepEqual(events.map(({event})=>event),['scheduled','rescheduled','cancelled','scheduled','published']);
    assert.deepEqual((await worker.history(writer,'mat-a')).map(({event})=>event),['published','scheduled','cancelled','rescheduled','scheduled']);
    await assert.rejects(worker.history(outsider,'mat-a'),{code:'FORBIDDEN'});

    await desk.createCategory(writer,'correcao','Correção publicada');
    const revisedCover=await media.upload(writer,{...payload,alt:'Capa da edição corrigida'});
    await media.moderate(publisher,revisedCover.id,'approve');
    assert.equal((await desk.transition(writer,'mat-a',4,'correct')).publicRevision,4);
    assert.equal((await desk.get(writer,'mat-a')).publicRevision,4);
    await desk.edit(writer,'mat-a',5,{title:'Título corrigido',summary:'Resumo revisto',body:'Texto corrigido',category:'correcao',tags:['corrigida'],image:revisedCover.id});
    await assert.rejects(desk.transition(outsider,'mat-a',6,'discard-correction'),{code:'FORBIDDEN'});
    assert.equal(await media.getPublished(revisedCover.id),null);
    assert.equal((await media.getPublishedCover('mat-a')).id,cover.id);
    const during=await (await article('mat-a')).text();
    assert.match(during,/Retro homologação/u);
    assert.match(during,/Etiqueta arcade QA/u);
    assert.doesNotMatch(during,/Texto corrigido|Correção publicada|Capa da edição corrigida|Etiqueta revisada QA/u);
    assert.deepEqual((await desk.list(writer,{tag:'corrigida'})).rows.map(row=>row.slug),['mat-a']);
    assert.deepEqual((await desk.list(writer,{tag:'arcade'})).rows,[]);
    await desk.transition(writer,'mat-a',6,'submit');
    await desk.transition(publisher,'mat-a',7,'approve');
    await worker.schedule(publisher,'mat-a',8,{...clock,expectedVersion:5});
    await makeDue('mat-a');
    assert.equal((await worker.runDue()).published,1);
    const corrected=await (await article('mat-a')).text();
    assert.match(corrected,/Texto corrigido/u);
    assert.match(corrected,/Correção publicada/u);
    assert.match(corrected,/Capa da edição corrigida/u);
    assert.match(corrected,/Etiqueta revisada QA/u);
    assert.doesNotMatch(corrected,/Etiqueta arcade QA/u);
    assert.equal(await media.getPublishedCover('mat-a',4),null);
    assert.equal(await media.getPublished(cover.id),null);
    assert.equal((await desk.get(writer,'mat-a')).publicRevision,null);
    await desk.transition(writer,'mat-a',9,'correct');
    await desk.edit(writer,'mat-a',10,{title:'Descarte',summary:'Refazer',body:'Texto a descartar',category:'',image:'',tags:[]});
    await desk.transition(publisher,'mat-a',11,'discard-correction');
    assert.match(await (await article('mat-a')).text(),/Texto corrigido/u);
    assert.equal((await media.getPublishedCover('mat-a')).id,revisedCover.id);
    assert.deepEqual((await desk.get(writer,'mat-a')).tags,['corrigida']);
    await desk.transition(writer,'mat-a',12,'correct');
    assert.deepEqual((await desk.restore(writer,'mat-a',13,4)).tags,['arcade']);
    assert.match(await (await article('mat-a')).text(),/Etiqueta revisada QA/u);

    await approved('mat-b');
    await worker.schedule(publisher,'mat-b',3,clock);
    await desk.transition(publisher,'mat-b',3,'publish');
    await makeDue('mat-b');
    assert.equal((await worker.runDue()).blocked,1);
    assert.equal((await worker.get(writer,'mat-b')).status,'blocked');
    assert.equal((await article('mat-b')).status,200);

    await approved('mat-c');
    await worker.schedule(publisher,'mat-c',3,clock);
    await pool.execute("UPDATE gs_admin_account SET role='editor' WHERE site_id=? AND login_name='publisher'",[siteId]);
    await makeDue('mat-c');
    assert.equal((await worker.runDue()).blocked,1);
    assert.equal((await article('mat-c')).status,404);
    const [[{event}]]=await pool.execute('SELECT event FROM gs_article_schedule_event WHERE site_id=? AND slug=? AND version=2',[siteId,'mat-c']);
    assert.equal(event,'publisher_ineligible');

    const env={PATH:process.env.PATH,GAMESHOW_SITE_ID:siteId,GAMESHOW_DB_HOST:base.host,GAMESHOW_DB_PORT:String(base.port),
      GAMESHOW_DB_NAME:database,GAMESHOW_DB_USER:base.user,GAMESHOW_DB_PASSWORD:base.password||'not-used-before-confirmation'};
    const cli=new URL('../scripts/publish-due-articles.mjs',import.meta.url).pathname;
    await assert.rejects(runNode(process.execPath,[cli,'--apply'],{env}),error=>{
      assert.match(error.stderr,/Confira o modo/u);assert.doesNotMatch(error.stderr,new RegExp(database));return true;
    });
    assert.equal((await worker.runDue()).considered,0);

    await pool.execute("UPDATE gs_admin_account SET role='publisher' WHERE site_id=? AND login_name='publisher'",[siteId]);
    const withdrawnCover=await media.upload(writer,payload);
    await media.moderate(publisher,withdrawnCover.id,'approve');
    await approved('mat-retired',withdrawnCover.id);
    await worker.schedule(publisher,'mat-retired',3,clock);
    await media.moderate(publisher,withdrawnCover.id,'retire');
    await makeDue('mat-retired');
    assert.equal((await worker.runDue()).blocked,1);
    assert.equal((await worker.history(writer,'mat-retired'))[0].event,'media_unavailable');
    assert.equal((await desk.get(writer,'mat-retired')).revision,3);
    assert.equal((await article('mat-retired')).status,404);

    if(base.password){
      await approved('mat-d');
      await worker.schedule(publisher,'mat-d',3,clock);
      await makeDue('mat-d');
      const plan=await runNode(process.execPath,[cli],{env});
      assert.deepEqual(JSON.parse(plan.stdout),{due:1});
      assert.equal((await article('mat-d')).status,404);
      const write=await runNode(process.execPath,[cli,'--apply'],{env:{...env,GAMESHOW_SCHEDULE_CONFIRM:database+':'+siteId}});
      assert.equal(JSON.parse(write.stdout).published,1);
      assert.equal((await article('mat-d')).status,200);
    }
  }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    if(pool)await pool.end();
    if(owned)await admin.query('DROP DATABASE `'+database+'`');
    await admin.end();
  }
});
