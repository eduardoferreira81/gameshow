import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {migrateEditorial} from './migrate.mjs';
import {createDotCoverage} from './dot-coverage.mjs';
import {advanceCoveragePage} from './dot-discovery.mjs';

test('SQL: snapshots include disabled companies, progress survives and concurrent revisions conflict', {skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes'},async()=>{
 const {createConnection,createPool}=await import('mysql2/promise');const port=Number(process.env.GS_TEST_SQL_PORT);assert.ok(port>=1024&&port<=65535);
 const cfg={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||'',timezone:'Z',dateStrings:true};
 if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)cfg.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
 const db='gs_coverage_'+randomBytes(8).toString('hex'),root=await createConnection(cfg);let pool,created=false;
 try{
  await root.query('CREATE DATABASE `'+db+'` CHARACTER SET utf8mb4');created=true;await root.query('USE `'+db+'`');await migrateEditorial(root,{apply:true});
  pool=createPool({...cfg,database:db});
  for(const [slug,enabled] of [['alpha',true],['beta',false]])await pool.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES('gameshow','source',?,?,'published')",[slug,JSON.stringify({name:slug,url:'https://example.com/',category:'company',enabled})]);
  await pool.execute("INSERT INTO gs_newsroom_record(site_id,kind,slug,payload,state) VALUES('gameshow','source','gamma',?,'archived')",[JSON.stringify({name:'gamma',url:'https://example.com/',category:'company',enabled:false})]);
  const service=createDotCoverage(pool),run=await service.start();assert.equal(run.summary.total,3);assert.equal(run.summary.pending,3);
  const changed=await service.queue(run.run_id,1,[{kind:'channel',slug:'alpha',url:'https://example.com/news',status:'verified',detail:'Fonte conferida',dates:'2026-12-28'},{kind:'company',slug:'alpha',detail:'Canais verificados',pressEvidence:'Imprensa verificada'}]);
  assert.equal(changed.summary.verified,1);await assert.rejects(service.queue(run.run_id,1,[{kind:'channel',slug:'beta',url:'https://example.com/news',status:'blocked',detail:'Falhou'}]),{code:'CONFLICT'});
  const ended=await service.finish(run.run_id,2);assert.equal(ended.state,'incomplete');assert.equal((await service.latest()).summary.pending,2);
  await assert.rejects(service.queue(run.run_id,3,[{kind:'channel',slug:'beta',url:'https://example.com/news',status:'blocked',detail:'Falhou'}]),{code:'CONFLICT'});
  const resumed=await service.resume(run.run_id,3);assert.equal(resumed.state,'running');assert.equal(resumed.summary.verified,1);
  const candidate={kind:'candidate',slug:'alpha',url:'https://example.com/announcement',title:'Pauta',status:'review',detail:'Envio confirmado',articleSlug:'test-article'};
  await assert.rejects(service.queue(run.run_id,4,[candidate]),{code:'CONFLICT'});
  await pool.execute("INSERT INTO gs_article(site_id,slug,title,summary,body,state) VALUES('gameshow','test-article','Pauta','Resumo','Texto','draft')");
  await assert.rejects(service.queue(run.run_id,4,[candidate]),{code:'CONFLICT'});
  await pool.execute("UPDATE gs_article SET state='review' WHERE site_id='gameshow' AND slug='test-article'");
  const withCandidate=await service.queue(run.run_id,4,[candidate]);assert.equal(withCandidate.snapshot.candidates[0].status,'review');
  const queued=await service.queue(run.run_id,5,[{kind:'channel',slug:'beta',url:'https://example.com/news',status:'pending',detail:'Aguardando coleta'}]);
  assert.equal(queued.revision,6);
  const collected=await advanceCoveragePage({coverage:service,runId:run.run_id,revision:6,fetchPage:async()=>'<article><h2><a href="/news/new">Novo anúncio oficial</a></h2><time datetime="2026-12-28T19:00:00+09:00"></time></article>'});
  assert.equal(collected.revision,7);assert.equal(collected.snapshot.candidates.length,2);
  assert.equal(collected.snapshot.candidates[1].status,'pending');
  const persisted=await service.get(run.run_id);assert.equal(persisted.snapshot.companies.find(c=>c.slug==='beta').channels[0].discovery.exhausted,true);
 }finally{if(pool)await pool.end();if(created)await root.query('DROP DATABASE `'+db+'`');await root.end();}
});
