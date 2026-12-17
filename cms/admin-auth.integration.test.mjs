import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createAdminAuth, hashAdminPassword } from './admin-auth.mjs';

test('SQL admin credentials and opaque sessions', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool, createConnection } = await import('mysql2/promise');
  const port = Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535);
  const database = 'gs_auth_' + randomBytes(8).toString('hex');
  const config = { host: '127.0.0.1', port, user: process.env.GS_TEST_SQL_USER || 'root', password: process.env.GS_TEST_SQL_PASSWORD || '' };
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)
    config.serverPublicKey = await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE, 'utf8');
  const connection = await createConnection(config);
  let pool;
  let owned = false;
  try {
    await connection.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4`);
    owned = true;
    pool = createPool({ ...config, database, multipleStatements: true });
    await pool.query(await readFile(new URL('./migrations/002-admin-auth.sql', import.meta.url), 'utf8'));
    const password = randomBytes(20).toString('hex');
    const hashed = await hashAdminPassword(password);
    assert.notEqual(await hashAdminPassword(password), hashed);
    await pool.execute('INSERT INTO gs_admin_account (site_id, login_name, password_hash, role) VALUES (?, ?, ?, ?)',
      ['prisma', 'sample.editor', hashed, 'editor']);
    const auth = createAdminAuth(pool, { siteId: 'prisma', ttlSeconds: 120 });
    const anotherSite = createAdminAuth(pool, { siteId: 'games' });
    assert.equal(await auth.login('missing', password), null);
    assert.equal(await auth.login('sample.editor', password + '-wrong'), null);
    const session = await auth.login('sample.editor', password);
    assert.equal(session.ttlSeconds, 120);
    const [stored] = await pool.query('SELECT token_hash FROM gs_admin_session');
    assert.equal(stored[0].token_hash.toString('hex'), createHash('sha256').update(session.token).digest('hex'));
    assert.equal((await auth.authenticate(session.token)).role, 'editor');
    assert.equal(await anotherSite.authenticate(session.token), null);
    await anotherSite.logout(session.token);
    assert.ok(await auth.authenticate(session.token));
    await auth.logout(session.token);
    assert.equal(await auth.authenticate(session.token), null);

    const expired = await auth.login('sample.editor', password);
    await pool.execute('UPDATE gs_admin_session SET expires_at = UTC_TIMESTAMP(6) - INTERVAL 1 SECOND');
    assert.equal(await auth.authenticate(expired.token), null);

    const recovered = await auth.login('sample.editor', password);
    const replacement = randomBytes(20).toString('hex');
    assert.equal(await anotherSite.recover('sample.editor', replacement), false);
    assert.equal(await auth.recover('sample.editor', replacement), true);
    assert.equal(await auth.authenticate(recovered.token), null);
    assert.equal(await auth.login('sample.editor', password), null);
    const [[recovery]] = await pool.execute("SELECT event FROM gs_admin_auth_event WHERE site_id=? AND event='recovery'", ['prisma']);
    assert.equal(recovery.event, 'recovery');
    const disabled = await auth.login('sample.editor', replacement);
    await pool.execute('UPDATE gs_admin_account SET disabled_at = UTC_TIMESTAMP(6)');
    assert.equal(await auth.authenticate(disabled.token), null);
    assert.equal(await auth.login('sample.editor', replacement), null);
  } finally {
    try {
      if (pool) await pool.end();
      if (owned) await connection.query(`DROP DATABASE \`${database}\``);
    } finally {
      await connection.end();
    }
  }
});

test('operator provisions and disables isolated newsroom accounts with an audit trail',{
  skip:process.env.GS_TEST_SQL_DISPOSABLE!=='yes',
},async()=>{
  const {createPool,createConnection}=await import('mysql2/promise');
  const {createAdminOperator}=await import('./admin-operator.mjs');
  const database='gs_operator_'+randomBytes(8).toString('hex');
  const config={host:'127.0.0.1',port:Number(process.env.GS_TEST_SQL_PORT),
    user:process.env.GS_TEST_SQL_USER||'root',password:process.env.GS_TEST_SQL_PASSWORD||''};
  assert.ok(config.port>=1024&&config.port<=65535);
  if(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)config.serverPublicKey=await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE,'utf8');
  const connection=await createConnection(config);
  let pool,owned=false;
  try{
    await connection.query('CREATE DATABASE `'+database+'`');
    owned=true;
    pool=createPool({...config,database,multipleStatements:true});
    for(const file of ['002-admin-auth.sql','013-account-provisioning.sql'])
      await pool.query(await readFile(new URL('./migrations/'+file,import.meta.url),'utf8'));
    const a=createAdminOperator(pool,{siteId:'gameshow'}),b=createAdminOperator(pool,{siteId:'other'});
    const editor=createAdminAuth(pool,{siteId:'gameshow'}),password=randomBytes(18).toString('hex');
    await assert.rejects(a.provision('new.editor','root',password),TypeError);
    assert.equal(await a.provision('new.editor','editor',password),true);
    await assert.rejects(a.provision('new.editor','admin',password),{code:'ER_DUP_ENTRY'});
    const session=await editor.login('new.editor',password);
    assert.equal((await editor.authenticate(session.token)).role,'editor');
    assert.equal(await b.disable('new.editor'),false);
    assert.equal(await a.disable('new.editor'),true);
    assert.equal(await a.disable('new.editor'),false);
    assert.equal(await editor.authenticate(session.token),null);
    assert.equal(await editor.login('new.editor',password),null);
    const [rows]=await pool.query('SELECT site_id,event,role FROM gs_admin_account_event ORDER BY id');
    assert.deepEqual(rows,[{site_id:'gameshow',event:'provisioned',role:'editor'},{site_id:'gameshow',event:'disabled',role:'editor'}]);
  }finally{
    await pool?.end();
    try{if(owned)await connection.query('DROP DATABASE `'+database+'`');}
    finally{await connection.end();}
  }
});
