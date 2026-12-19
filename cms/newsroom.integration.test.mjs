import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { migrateEditorial } from './migrate.mjs';
import { createNewsroom } from './newsroom.mjs';
import { createNewsroomWorker } from './newsroom-worker.mjs';

test('isolated MySQL newsroom: human approval, corrections, scheduling, roles and worker', {
  skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes',
},async()=>{
  const {createConnection,createPool}=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);assert.ok(port>=1024&&port<=65535);
  const config={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||'',timezone:'Z',dateStrings:true};
  if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const db='gs_newsroom_test_'+randomBytes(8).toString('hex'),root=await createConnection(config);
  let pool,created=false;
  try {
    await root.query('CREATE DATABASE `'+db+'` CHARACTER SET utf8mb4');created=true;
    await root.query('USE `'+db+'`');await migrateEditorial(root,{apply:true});
    pool=createPool({...config,database:db});
    const n=createNewsroom(pool),other=createNewsroom(pool,{siteId:'other'});
    const admin={role:'admin',id:'1'},writer={role:'agent',id:'writer'},reviewer={role:'agent',id:'reviewer'};
    const a={slug:'gta-news',title:'Anúncio GTA',summary:'Resumo',body:'Texto original.',type:'news',factState:'official',
      metadata:{sources:[{name:'Rockstar',url:'https://www.rockstargames.com/news',kind:'primary',evidence:'Anúncio oficial verificado.'}]}};
    let r=await n.create(writer,a);
    assert.equal(await n.publicGet(a.slug),null);
    await assert.rejects(n.action(writer,a.slug,'publish',r.revision),{code:'FORBIDDEN'});
    r=await n.action(writer,a.slug,'submit',r.revision);
    await assert.rejects(n.action(writer,a.slug,'review',r.revision,{passed:true,notes:'x'}),{code:'FORBIDDEN'});
    await n.action(reviewer,a.slug,'review',r.revision,{passed:true,notes:'Conferido.'});
    r=await n.get(admin,a.slug);
    await assert.rejects(n.action(admin,a.slug,'approve',1),{code:'CONFLICT'});
    r=await n.action(admin,a.slug,'approve',r.revision);
    r=await n.action(admin,a.slug,'publish',r.revision);
    assert.equal((await n.publicGet(a.slug)).title,a.title);
    await n.saveRecord(admin,'translation','en-gta-news',{locale:'en',articleSlug:a.slug,title:'GTA announcement',summary:'Summary',body:'English text.'},0,'published');
    assert.equal((await n.publicRecord('translation','en-gta-news')).payload.title,'GTA announcement');
    await assert.rejects(n.saveRecord(admin,'translation','es-missing',{locale:'es',articleSlug:'missing',title:'Título',summary:'Resumen',body:'Texto'},0,'published'),{code:'INVALID'});
    await n.saveRecord(admin,'settings','site-design',{theme:'signal'},0,'published');
    assert.equal((await n.publicRecord('settings','site-design')).payload.theme,'signal');
    await assert.rejects(n.saveRecord(admin,'settings','site-design',{theme:'unknown'},1,'published'),{code:'INVALID'});
    await assert.rejects(n.importCompanyDirectory({role:'publisher',id:'4'}),{code:'FORBIDDEN'});
    const companies=await n.importCompanyDirectory(admin);
    assert.ok(companies.created>=100);
    assert.equal((await n.importCompanyDirectory(admin)).created,0);
    assert.equal(await n.publicRecord('source','company-ubisoft'),null);

    assert.equal(await other.publicGet(a.slug),null);
    await n.propose(admin,a.slug,{...a,title:'Título corrigido'},r.revision,'Atualização confirmada.');
    assert.equal((await n.publicGet(a.slug)).title,a.title);
    const [proposal]=await n.proposals(admin);
    await assert.rejects(n.decideProposal(writer,Number(proposal.id),true,'ok'),{code:'FORBIDDEN'});
    await assert.rejects(n.decideProposal(admin,Number(proposal.id),true,'Fonte revisada.'),{code:'SEPARATION'});
    await n.decideProposal(admin,Number(proposal.id),true,'Fonte revisada.','Operação temporária com responsável único.');
    assert.equal((await n.publicGet(a.slug)).title,'Título corrigido');
    let draft=await n.create(admin,{...a,slug:'scheduled'});
    draft=await n.action(admin,'scheduled','submit',draft.revision);
    await assert.rejects(n.action(admin,'scheduled','review',draft.revision,{passed:true,notes:'Auto revisão.'}),{code:'SEPARATION'});
    const editor={role:'editor',id:'2'};
    draft=await n.action(editor,'scheduled','review',draft.revision,{passed:true,notes:'Revisão independente.'});
    await assert.rejects(n.action(admin,'scheduled','approve',draft.revision),{code:'SEPARATION'});
    draft=await n.action(admin,'scheduled','approve',draft.revision,{overrideReason:'Responsável único na operação inicial.'});
    draft=await n.action(admin,'scheduled','schedule',draft.revision,{at:new Date(Date.now()+60000).toISOString()});
    assert.equal(await n.publishDue(),null);
    const contributor={role:'contributor',id:'3'},publisher={role:'publisher',id:'4'};
    let separated=await n.create(publisher,{...a,slug:'separated'});
    separated=await n.action(publisher,separated.slug,'submit',separated.revision);
    await assert.rejects(n.action(publisher,separated.slug,'review',separated.revision,{passed:true,notes:'Parecer próprio.'}),{code:'FORBIDDEN'});
    separated=await n.action(editor,separated.slug,'review',separated.revision,{passed:true,notes:'Parecer independente.'});
    await assert.rejects(n.action(publisher,separated.slug,'approve',separated.revision),{code:'FORBIDDEN'});
    separated=await n.action(admin,separated.slug,'approve',separated.revision);
    separated=await n.action(admin,separated.slug,'publish',separated.revision);
    let edited=await n.create(contributor,{...a,slug:'edited'});
    edited=await n.edit(editor,edited.slug,{...a,slug:edited.slug,title:'Edição'},edited.revision);
    edited=await n.action(contributor,edited.slug,'submit',edited.revision);
    await assert.rejects(n.action(editor,edited.slug,'review',edited.revision,{passed:true,notes:'Parecer próprio.'}),{code:'FORBIDDEN'});
    edited=await n.action(admin,edited.slug,'review',edited.revision,{passed:true,notes:'Parecer independente.'});
    await assert.rejects(n.action(admin,edited.slug,'approve',edited.revision),{code:'SEPARATION'});
    let solo=await n.create(admin,{...a,slug:'solo'});
    solo=await n.action(admin,solo.slug,'submit',solo.revision);
    solo=await n.action(admin,solo.slug,'review',solo.revision,{passed:true,notes:'Conferido.',overrideReason:'Responsável único na operação inicial.'});
    await assert.rejects(n.action(admin,solo.slug,'approve',solo.revision),{code:'SEPARATION'});
    solo=await n.action(admin,solo.slug,'approve',solo.revision,{overrideReason:'Responsável único na operação inicial.'});
    solo=await n.action(admin,solo.slug,'publish',solo.revision);
    assert.ok(await n.publicGet(solo.slug));
    await pool.execute("UPDATE gs_newsroom_article SET scheduled_at=UTC_TIMESTAMP(6)-INTERVAL 1 SECOND WHERE site_id='gameshow' AND slug='scheduled'");
    assert.equal(await n.publishDue(),'scheduled');
    assert.ok(await n.publicGet('scheduled'));
    await n.saveRecord(admin,'source','rockstar',{name:'Rockstar',url:'https://www.rockstargames.com/',feedUrl:'https://www.rockstargames.com/feed',kind:'primary',enabled:true},0,'published');
    const worker=createNewsroomWorker(pool,n,{fetchSource:async()=>'<rss><item><title>Rockstar anuncia GTA VI</title><link>https://www.rockstargames.com/news/gta</link><description>Informação oficial verificada.</description></item></rss>'});
    await worker.scheduleScans();assert.equal(await worker.tick(),true);
    assert.equal((await n.discoveries(admin)).length,1);
    const [discovery]=await n.discoveries(admin);
    await n.enqueue(admin,'draft','draft:'+discovery.fingerprint,{fingerprint:discovery.fingerprint});
    let calls=0;
    const ai=createNewsroomWorker(pool,n,{fetchDocument:async()=>'',maxCallMicrousd:10,dailyMicrousd:20,monthlyMicrousd:20,
      provider:async()=>++calls===1?{title:'Rockstar anuncia GTA VI',summary:'Resumo verificado',body:'Texto novo e independente.',type:'news',factState:'official'}:
        {passed:true,notes:'Evidência conferida.'}});
    assert.equal(await ai.tick(),true);
    const generated=await n.get(admin,'pauta-'+discovery.fingerprint.slice(0,32));
    assert.equal(generated.state,'review');
    assert.equal(await n.publicGet(generated.slug),null);
    assert.equal(calls,2);
    await assert.rejects(n.action(writer,generated.slug,'approve',generated.revision),{code:'FORBIDDEN'});
    assert.ok((await n.auditLog(admin)).length>5);
    await assert.rejects(n.importEditorialCollection(editor),{code:'FORBIDDEN'});
    const counts=await n.importEditorialCollection(admin);
    assert.equal(counts.consoles,33);
    assert.equal(counts.profiles,6);
    assert.equal(counts.companies,10);
    assert.equal(counts.articles,16);
    assert.ok(await n.publicGet('factorio-automacao'));
    assert.ok((await n.publicProfileArticles('dante-moraes')).length>0);
    assert.ok(await n.publicRecord('media','collection-factorio-14'));
    const again=await n.importEditorialCollection(admin);
    assert.ok(Object.values(again).every(v=>v===0));
  } finally {
    if(pool)await pool.end();
    try {if(created)await root.query('DROP DATABASE `'+db+'`');}finally{await root.end();}
  }
});
