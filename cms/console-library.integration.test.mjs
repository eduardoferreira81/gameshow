import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameshow } from '../server/app.mjs';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createConsoleLibrary } from './console-library.mjs';
import { migrateEditorial } from './migrate.mjs';

test('SQL console reference: typed provenance, verified images, combined filters and tenant boundaries', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool, createConnection }=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const opts={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE) opts.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const conn=await createConnection(opts);
  const db='gs_lib_'+randomBytes(8).toString('hex');
  let owns=false,pool,server;
  try {
    await conn.query(`CREATE DATABASE \`${db}\``); owns=true;
    await conn.query(`USE \`${db}\``);
    await migrateEditorial(conn,{apply:true});
    pool=createPool({...opts,database:db,dateStrings:true});
    // This test does not seed production or certify any fixture image.
    await pool.query("INSERT INTO gs_console_manufacturer VALUES ('alpha','sega','Sega')");
    await pool.query("INSERT INTO gs_console_generation VALUES ('alpha','era-five',5,'Quinta geração')");
    await pool.query("INSERT INTO gs_console_region VALUES ('alpha','jp','Japão')");
    await pool.query("INSERT INTO gs_console_source VALUES ('alpha','sega-saturn','Sega Saturn','Sega','https://www.sega.jp/history/hard/segasaturn/index.html','2026-12-15',NULL,'manufacturer')");
    const insert="INSERT INTO gs_console VALUES (?,'saturn','sega','era-five','Sega Saturn','home',1994,'Resumo demonstrativo',NULL,?)";
    await assert.rejects(pool.execute(insert,['beta','published']),{code:'ER_NO_REFERENCED_ROW_2'});
    await pool.execute(insert,['alpha','draft']);
    const lib=createConsoleLibrary(pool,{siteId:'alpha'});
    assert.equal(await lib.get('saturn'),null);
    assert.equal((await lib.list()).total,0);
    await pool.query("INSERT INTO gs_console_model VALUES ('alpha','saturn','hst-3210','jp','sega-saturn','Saturn Japão','HST-3210','1994-11-22','day')");
    await pool.query("INSERT INTO gs_console_specification VALUES ('alpha','saturn','hst-3210','clock','sega-saturn','Frequência',NULL,28.6,'MHz','2026-12-15','official','Ficha técnica')");
    await assert.rejects(pool.query("INSERT INTO gs_console_specification VALUES ('alpha','saturn','hst-3210','invalid','sega-saturn','Inválido',NULL,1,NULL,NULL,'unconfirmed',NULL)"));
    const img="INSERT INTO gs_console_image (site_id,console_slug,slot,source_slug,asset_path,credit,license,alt_text,intrinsic_width,intrinsic_height) VALUES ('alpha','saturn','main','sega-saturn','/qa/placeholder.webp','Synthetic QA','Not for publication','Console de teste',640,480)";
    await pool.query(img);
    await pool.query("UPDATE gs_console SET state='published'");
    const matching=await lib.list({query:'saturn',manufacturer:'sega',generation:'era-five',kind:'home',fromYear:1994,toYear:1994});
    assert.equal(matching.total,1);
    assert.equal(matching.items[0].slug,'saturn');
    assert.equal((await lib.list({generation:'5'})).total,1);
    server=createGameshow({consoleLibrary:lib}).listen(0,'127.0.0.1');
    await once(server,'listening');
    const address='http://127.0.0.1:'+server.address().port;
    const catalog=await fetch(address+'/consoles/?fabricante=sega&geracao=5&periodo=1990&tipo=home');
    assert.equal(catalog.status,200);
    const html=await catalog.text();
    assert.match(html,/1 console encontrado/);
    assert.match(html,/href="\/consoles\/saturn\//);
    assert.doesNotMatch(html,/Nintendo 64/);
    const reference=await (await fetch(address+'/consoles/saturn/ficha/')).text();
    assert.match(reference,/28,6 MHz/);
    assert.match(reference,/sega\.jp/);
    assert.doesNotMatch(reference,/qa\/placeholder.webp/);
    assert.equal((await fetch(address+'/consoles/nintendo-64/ficha/')).status,404);

    assert.equal((await lib.list({fromYear:1995})).total,0);
    assert.equal((await lib.list({page:2,size:1})).items.length,0);
    assert.equal((await createConsoleLibrary(pool,{siteId:'beta'}).list()).total,0);
    await pool.query("INSERT INTO gs_console_sales VALUES ('alpha','saturn','example','sega-saturn','jp','Apenas teste',123,'shipments','hardware','approximate','cumulative','2000-01-01','day',NULL,NULL)");
    await assert.rejects(pool.query("INSERT INTO gs_console_sales VALUES ('alpha','saturn','invalid','sega-saturn','jp','Apenas teste',0,'shipments','hardware','exact','cumulative','2000-01-01','day',NULL,NULL)"));
    await pool.query("INSERT INTO gs_console_accessory VALUES ('alpha','saturn','pad','sega-saturn','Controle QA','controller',NULL,TRUE,'HST-3210','Apenas teste')");
    await pool.query("INSERT INTO gs_console_revision VALUES ('alpha','saturn','hst-3210','rev-a','sega-saturn','Revisão QA','board','Apenas teste')");
    await assert.rejects(pool.query("INSERT INTO gs_game (site_id,slug,title,summary,cover_path,cover_verified_at) VALUES ('alpha','unlicensed','Não permitido','Apenas teste','/qa/placeholder.webp',UTC_TIMESTAMP(6))"));
    await pool.query("INSERT INTO gs_game (site_id,slug,title,summary,cover_path,state) VALUES ('alpha','sample-game','Jogo QA','Apenas teste','/qa/placeholder.webp','published'), ('alpha','draft-game','Rascunho QA','Apenas teste',NULL,'draft')");
    await pool.query("INSERT INTO gs_game_platform VALUES ('alpha','sample-game','saturn','jp-first','jp','sega-saturn',1995,'Seleção QA',1),('alpha','draft-game','saturn','jp-first','jp','sega-saturn',1996,'Seleção QA',2)");
    await pool.query("INSERT INTO gs_console_sales VALUES ('alpha','saturn','unknown-cutoff','sega-saturn','jp','Apenas teste',456,'shipments','hardware','at-least','cumulative',NULL,'unknown',NULL,NULL)");
    await assert.rejects(pool.query("INSERT INTO gs_console_sales VALUES ('alpha','saturn','invalid-cutoff','sega-saturn','jp','Apenas teste',456,'shipments','hardware','at-least','cumulative',NULL,'year',NULL,NULL)"));
    await assert.rejects(pool.query("INSERT INTO gs_console_sales VALUES ('alpha','saturn','invalid-year','sega-saturn','jp','Apenas teste',456,'shipments','hardware','at-least','cumulative','1999-03-02','year',NULL,NULL)"));
    const profile=await lib.get('saturn');
    assert.equal(profile.sales[0].units,'123');
    assert.equal(profile.sales[0].metric,'shipments');
    assert.equal(profile.sales[1].market_reference_on,null);
    assert.equal(profile.sales[1].cutoff_precision,'unknown');
    assert.equal(profile.accessories[0].model_scope,'HST-3210');
    assert.equal(profile.revisions[0].revision_type,'board');
    assert.deepEqual(profile.games.map(g=>[g.slug,g.verified_cover]),[['sample-game',null]]);
    assert.equal(profile.models[0].region,'Japão');
    assert.equal(profile.specifications[0].value_number,'28.600000');
    assert.equal(profile.specifications[0].unit,'MHz');
    assert.match(profile.specifications[0].source_url,/sega\.jp/);
    assert.deepEqual(profile.images,[]);
    await pool.query('UPDATE gs_console_image SET alpha_verified_at=UTC_TIMESTAMP(6)');
    assert.equal((await lib.get('saturn')).images[0].slot,'main');
    await pool.query("UPDATE gs_console SET state='archived'");
    assert.equal(await lib.get('saturn'),null);
  } finally {
    try { if (server) await new Promise(resolve=>server.close(resolve)); if (pool) await pool.end(); if (owns) await conn.query(`DROP DATABASE \`${db}\``); }
    finally { await conn.end(); }
  }
});
