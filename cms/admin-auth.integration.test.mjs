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
    await pool.execute('UPDATE gs_admin_session SET expires_at = UTC_TIMESTAMP(6) + INTERVAL 1 SECOND WHERE token_hash = ?',
      [createHash('sha256').update(session.token).digest()]);
    assert.equal((await auth.authenticate(session.token)).role, 'editor');
    const [[renewed]] = await pool.execute('SELECT expires_at > UTC_TIMESTAMP(6) + INTERVAL 100 SECOND AS renewed FROM gs_admin_session WHERE token_hash = ?',
      [createHash('sha256').update(session.token).digest()]);
    assert.equal(Number(renewed.renewed), 1);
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
