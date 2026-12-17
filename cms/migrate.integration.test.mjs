import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { migrateEditorial } from './migrate.mjs';

test('disposable SQL: plan is read-only, apply is idempotent, unknown schemas and checksum drift are refused', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async()=>{
  const { createConnection }=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const opts={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE) opts.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const connection=await createConnection(opts);
  const database='gs_migrate_'+randomBytes(8).toString('hex');
  let created=false;
  try {
    await connection.query(`CREATE DATABASE \`${database}\``);
    created=true;
    await connection.query(`USE \`${database}\``);
    const names=['001-editorial.sql','002-admin-auth.sql','003-console-articles.sql','004-console-library.sql','005-article-submissions.sql','005-console-editorial.sql','006-console-reference.sql','007-console-citations.sql','008-console-citation-audit.sql','009-article-revisions.sql','010-article-categories.sql','011-article-media.sql','012-article-schedule.sql','013-account-provisioning.sql','014-article-corrections.sql','015-article-tags.sql','016-navigation.sql'];
    assert.deepEqual(await migrateEditorial(connection),{applied:[],pending:names});
    assert.deepEqual((await connection.query('SHOW TABLES'))[0],[]);
    await connection.query('CREATE TABLE unrelated (id INT)');
    await assert.rejects(migrateEditorial(connection,{apply:true}),/não está vazio/);
    await connection.query('DROP TABLE unrelated');
    assert.deepEqual(await migrateEditorial(connection,{apply:true}),{applied:names,pending:[]});
    assert.deepEqual(await migrateEditorial(connection,{apply:true}),{applied:[],pending:[]});
    // Model a pre-merge draft database with its original ledger/checksums.
    await connection.query('DROP TABLE gs_article_transition_event, gs_article_submission');
    await connection.execute('DELETE FROM gs_schema_migration WHERE filename=?', ['005-article-submissions.sql']);
    assert.deepEqual(await migrateEditorial(connection),{applied:[],pending:['005-article-submissions.sql']});
    assert.deepEqual(await migrateEditorial(connection,{apply:true}),{applied:['005-article-submissions.sql'],pending:[]});
    assert.deepEqual(await migrateEditorial(connection),{applied:[],pending:[]});
    await connection.query("UPDATE gs_schema_migration SET sha256=REPEAT('0',64) WHERE filename='002-admin-auth.sql'");
    await assert.rejects(migrateEditorial(connection,{apply:true}),/Histórico/);
  } finally {
    try { if (created) await connection.query(`DROP DATABASE \`${database}\``); }
    finally { await connection.end(); }
  }
});
