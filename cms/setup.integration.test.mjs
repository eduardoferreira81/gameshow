import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { setupNewsroom } from './setup.mjs';
import { createAdminAuth } from './admin-auth.mjs';

test('one-time setup and password change on disposable MySQL', {
  skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes',
},async()=>{
  const {createConnection,createPool}=await import('mysql2/promise');
  const port=Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(port>=1024&&port<=65535);
  const config={host:'127.0.0.1',port,user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const db='gs_setup_test_'+randomBytes(8).toString('hex'),root=await createConnection(config);
  let pool,created=false;
  try {
    await root.query('CREATE DATABASE `'+db+'` CHARACTER SET utf8mb4');created=true;
    pool=createPool({...config,database:db});
    assert.deepEqual(await setupNewsroom(pool,{}),{enabled:false});
    const env={GAMESHOW_SETUP:'yes',GAMESHOW_SETUP_ADMIN_PASSWORD:'test-password-initial'};
    assert.equal((await setupNewsroom(pool,env)).account,'created');
    assert.equal((await setupNewsroom(pool,{...env,GAMESHOW_SETUP_ADMIN_PASSWORD:'another-test-password'})).account,'existing');
    const auth=createAdminAuth(pool,{siteId:'gameshow'});
    const session=await auth.login('admin',env.GAMESHOW_SETUP_ADMIN_PASSWORD);assert.ok(session);
    assert.equal(await auth.changePassword(session.token,'wrong-password','test-password-replaced'),false);
    assert.equal(await auth.changePassword(session.token,env.GAMESHOW_SETUP_ADMIN_PASSWORD,'test-password-replaced'),true);
    assert.equal(await auth.authenticate(session.token),null);
    assert.equal(await auth.login('admin',env.GAMESHOW_SETUP_ADMIN_PASSWORD),null);
    assert.ok(await auth.login('admin','test-password-replaced'));
  } finally {
    if(pool)await pool.end();
    try {if(created)await root.query('DROP DATABASE `'+db+'`');}finally{await root.end();}
  }
});
