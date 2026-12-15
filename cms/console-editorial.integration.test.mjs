import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createAdminAuth, hashAdminPassword } from './admin-auth.mjs';
import { createConsoleEditorial } from './console-editorial.mjs';
import { createConsoleLibrary } from './console-library.mjs';
import { migrateEditorial } from './migrate.mjs';

test('Saturn editorial workflow: real sessions, tenant checks and public visibility without restart', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool,createConnection }=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port) && port>=1024 && port<=65535);
  const opts={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE) opts.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const conn=await createConnection(opts);
  const db='gs_console_edit_'+randomBytes(8).toString('hex');
  let owns=false, pool;
  try {
    await conn.query(`CREATE DATABASE \`${db}\``); owns=true;
    await conn.query(`USE \`${db}\``);
    await migrateEditorial(conn,{apply:true});
    pool=createPool({...opts,database:db});
    await pool.query("INSERT INTO gs_console_manufacturer VALUES ('alpha','sega','Sega'),('beta','other','Other')");
    const password=randomBytes(24).toString('hex');
    const hash=await hashAdminPassword(password);
    const login=async (siteId,name,role) => {
      await pool.execute('INSERT INTO gs_admin_account (site_id,login_name,password_hash,role) VALUES (?,?,?,?)',[siteId,name,hash,role]);
      const logged=await createAdminAuth(pool,{siteId}).login(name,password);
      assert.ok(logged?.token);
      return logged.token;
    };
    const writer=await login('alpha','writer','editor');
    const publisher=await login('alpha','publisher','publisher');
    const admin=await login('alpha','administrator','admin');
    const beta=await login('beta','beta-writer','editor');
    const edit=createConsoleEditorial(pool,{siteId:'alpha'});
    const lib=createConsoleLibrary(pool,{siteId:'alpha'});
    const fields={manufacturerSlug:'sega',name:'Sega Saturn',kind:'home',summary:'Rascunho de teste',firstReleaseYear:1994};
    await assert.rejects(edit.createDraft(beta,'saturn',fields),{code:'FORBIDDEN'});
    await assert.rejects(edit.createDraft(publisher,'saturn',fields),{code:'FORBIDDEN'});
    await assert.rejects(edit.createDraft(writer,'saturn',{...fields,manufacturerSlug:'other'}),{code:'CONFLICT'});
    await assert.rejects(edit.createDraft(writer,'saturn',{...fields,state:'published'}),{code:'INVALID_INPUT'});
    assert.deepEqual((await edit.options(writer)).manufacturers,[{slug:'sega',label:'Sega'}]);

    assert.equal((await edit.createDraft(writer,'saturn',fields)).revision,1);
    await assert.rejects(edit.createDraft(writer,'saturn',fields),{code:'CONFLICT'});
    const concurrent=await Promise.allSettled([
      edit.updateDraft(writer,'saturn',1,{summary:'Resumo atualizado'}),
      edit.updateDraft(writer,'saturn',1,{summary:'Resumo alternativo'}),
    ]);
    assert.equal(concurrent.filter(a=>a.status==='fulfilled').length,1);
    assert.equal(concurrent.find(a=>a.status==='rejected').reason.code,'CONFLICT');
    assert.equal((await edit.submit(admin,'saturn',2)).state,'in_review');
    assert.equal((await edit.get(writer,'saturn')).state,'in_review');
    await assert.rejects(edit.publish(admin,'saturn',3),{code:'FORBIDDEN'});
    await assert.rejects(edit.publish(writer,'saturn',3),{code:'FORBIDDEN'});
    assert.equal((await edit.returnToDraft(publisher,'saturn',3)).state,'draft');
    await edit.submit(writer,'saturn',4);
    assert.equal(await lib.get('saturn'),null);
    assert.equal((await lib.list()).total,0);
    const published=await edit.publish(publisher,'saturn',5);
    assert.equal((await lib.get('saturn')).summary,published.summary);
    assert.equal((await lib.list()).total,1);
    await assert.rejects(edit.updateDraft(writer,'saturn',6,{name:'Não deve mudar'}),{code:'CONFLICT'});
    await createAdminAuth(pool,{siteId:'alpha'}).logout(writer);
    await assert.rejects(edit.get(writer,'saturn'),{code:'FORBIDDEN'});
    assert.equal((await edit.archive(publisher,'saturn',6)).state,'archived');
    assert.equal((await edit.get(publisher,'saturn')).revision,7);
    assert.equal(await lib.get('saturn'),null);
    assert.equal((await lib.list()).total,0);
    const [events]=await pool.query('SELECT event FROM gs_console_editorial_event ORDER BY revision');
    assert.deepEqual(events.map(e=>e.event),['created','edited','submitted','returned','submitted','published','archived']);
  } finally {
    try { if(pool) await pool.end(); if(owns) await conn.query(`DROP DATABASE \`${db}\``); }
    finally { await conn.end(); }
  }
});
