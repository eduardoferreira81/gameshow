import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createAdminAuth } from './admin-auth.mjs';
import { createEditorialService } from './editorial.mjs';
import { migrateEditorial } from './migrate.mjs';
import { createSessionEditorialService } from './session-editorial.mjs';

test('real SQL: session identity prevents a submitter from approving their own revision', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool, createConnection } = await import('mysql2/promise');
  const database = 'gs_session_' + randomBytes(8).toString('hex');
  const port = Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535);
  const config = {
    host: '127.0.0.1', port,
    user: process.env.GS_TEST_SQL_USER || 'root',
    password: process.env.GS_TEST_SQL_PASSWORD || '',
  };
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)
    config.serverPublicKey = await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE, 'utf8');
  const admin = await createConnection(config);
  let pool;
  let owned = false;
  try {
    await admin.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4`);
    owned = true;
    pool = createPool({ ...config, database, timezone: 'Z', dateStrings: true });
    await migrateEditorial(pool, { apply: true });

    async function account(siteId, loginName, role) {
      const [inserted] = await pool.execute(
        'INSERT INTO gs_admin_account (site_id, login_name, password_hash, role) VALUES (?, ?, ?, ?)',
        [siteId, loginName, 'test-only-session-account', role],
      );
      const token = randomBytes(32).toString('hex');
      await pool.execute(
        'INSERT INTO gs_admin_session (token_hash, account_id, expires_at) VALUES (?, ?, TIMESTAMPADD(SECOND, 3600, UTC_TIMESTAMP(6)))',
        [createHash('sha256').update(token).digest(), inserted.insertId],
      );
      return { id: String(inserted.insertId), token };
    }

    const author = await account('alpha', 'author', 'contributor');
    const reviewer = await account('alpha', 'reviewer', 'editor');
    const publisher = await account('alpha', 'publisher', 'publisher');
    const alphaAuth = createAdminAuth(pool, { siteId: 'alpha' });
    const alphaEditorial = createEditorialService(pool, { siteId: 'alpha' });
    const alphaSessionEditorial = createSessionEditorialService(alphaEditorial, alphaAuth);
    const betaAuth = createAdminAuth(pool, { siteId: 'beta' });
    const betaSessionEditorial = createSessionEditorialService(
      createEditorialService(pool, { siteId: 'beta' }), betaAuth,
    );

    const article = { slug: 'session-authored-guide', title: 'Session authored', body: 'Private until published.' };
    await assert.rejects(betaSessionEditorial.createDraft(author.token, article), { code: 'FORBIDDEN' });
    assert.equal((await alphaSessionEditorial.createDraft(author.token, article)).revision, 1);
    assert.equal((await alphaSessionEditorial.editDraft(author.token, article.slug, {
      ...article, title: 'Session authored revision two',
    }, 1)).revision, 2);
    assert.equal((await alphaSessionEditorial.transition(author.token, article.slug, 'review', 2)).revision, 3);

    // Simulate a role reassignment after submission: identity stays the same.
    await pool.execute("UPDATE gs_admin_account SET role='editor' WHERE id=?", [author.id]);
    await assert.rejects(
      alphaSessionEditorial.transition(author.token, article.slug, 'approved', 3),
      error => error.code === 'FORBIDDEN' && /submitter cannot approve/.test(error.message),
    );
    await pool.execute("UPDATE gs_admin_account SET role='contributor' WHERE id=?", [author.id]);

    const approvals = await Promise.allSettled([
      alphaSessionEditorial.transition(reviewer.token, article.slug, 'approved', 3),
      alphaSessionEditorial.transition(reviewer.token, article.slug, 'approved', 3),
    ]);
    assert.equal(approvals.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(approvals.find(result => result.status === 'rejected').reason.code, 'CONFLICT');
    assert.equal((await alphaSessionEditorial.transition(publisher.token, article.slug, 'published', 4)).revision, 5);
    assert.equal((await alphaEditorial.getPublished(article.slug)).title, 'Session authored revision two');

    const [submissions] = await pool.execute(
      'SELECT site_id, revision, submitted_by_account_id FROM gs_article_submission WHERE site_id=? AND slug=?',
      ['alpha', article.slug],
    );
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].site_id, 'alpha');
    assert.equal(Number(submissions[0].revision), 3);
    assert.equal(String(submissions[0].submitted_by_account_id), author.id);
    const [events] = await pool.execute(
      'SELECT revision, from_state, to_state, actor_account_id FROM gs_article_transition_event WHERE site_id=? AND slug=? ORDER BY revision',
      ['alpha', article.slug],
    );
    assert.deepEqual(events.map(event => [Number(event.revision), event.from_state, event.to_state]), [
      [3, 'draft', 'review'], [4, 'review', 'approved'], [5, 'approved', 'published'],
    ]);
    assert.deepEqual(events.map(event => String(event.actor_account_id)), [author.id, String(reviewer.id), String(publisher.id)]);
  } finally {
    try {
      if (pool) await pool.end();
      if (owned) await admin.query(`DROP DATABASE \`${database}\``);
    } finally {
      await admin.end();
    }
  }
});
