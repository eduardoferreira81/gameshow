import { once } from 'node:events';
import { createGameshow } from '../server/app.mjs';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createEditorialService } from './editorial.mjs';

test('real SQL: authorization, edit, compare-and-swap publication, isolation and withdrawal', {
  skip: process.env.GS_TEST_SQL_DISPOSABLE !== 'yes',
}, async () => {
  const { createPool, createConnection } = await import('mysql2/promise');
  const database = 'gs_test_' + randomBytes(8).toString('hex');
  const port = Number(process.env.GS_TEST_SQL_PORT);
  assert.ok(Number.isInteger(port) && port >= 1024 && port <= 65535);
  const connection = { host: '127.0.0.1', port, user: process.env.GS_TEST_SQL_USER || 'root', password: process.env.GS_TEST_SQL_PASSWORD || '' };
  if (process.env.GS_TEST_SQL_PUBLIC_KEY_FILE)
    connection.serverPublicKey = await readFile(process.env.GS_TEST_SQL_PUBLIC_KEY_FILE, 'utf8');
  const admin = await createConnection(connection);
  let pool, server;
  let owned = false;
  try {
    await admin.query(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4`);
    owned = true;
    pool = createPool({ ...connection, database, timezone: 'Z', dateStrings: true });
    await pool.query(await readFile(new URL('./migrations/001-editorial.sql', import.meta.url), 'utf8'));
    const random = () => randomBytes(32).toString('hex');
    const tokens = { contributorToken: random(), editorToken: random(), publisherToken: random() };
    const { contributorToken, editorToken, publisherToken } = tokens;
    const a = createEditorialService(pool, { siteId: 'alpha', ...tokens });
    const b = createEditorialService(pool, { siteId: 'beta', ...tokens });
    const deployedRevision = randomBytes(20).toString('hex');
    server = createGameshow({editorial:a,qaWrites:true,revision:deployedRevision});
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const url = 'http://127.0.0.1:' + server.address().port;
    const page = () => fetch(url+'/noticias/roguelike-guide/');
    const assertSameDeployment = async () => {
      const response=await fetch(url+'/healthz');
      assert.equal(response.status,200);
      assert.equal((await response.json()).revision,deployedRevision);
    };
    await assertSameDeployment();

    const listing = async () => (await fetch(url+'/noticias/')).text();
    const article = { slug: 'roguelike-guide', title: 'Guia de roguelike', body: 'Conteúdo demonstrativo' };
    await assert.rejects(a.createDraft(null, article), { code: 'FORBIDDEN' });
    await assert.rejects(a.createDraft(editorToken, article), { code: 'FORBIDDEN' });
    assert.equal((await a.createDraft(contributorToken, article)).revision, 1);
    await assert.rejects(a.createDraft(contributorToken, article), { code: 'CONFLICT' });
    assert.equal(await a.getPublished(article.slug), null);
    assert.deepEqual(await a.listPublished(), []);
    assert.equal((await page()).status,404);
    assert.doesNotMatch(await listing(),/roguelike-guide/);
    assert.equal((await a.editDraft(contributorToken, article.slug, { ...article, title: 'Guia atualizado' }, 1)).revision, 2);
    await assert.rejects(a.transition(publisherToken, article.slug, 'published', 2), { code: 'CONFLICT' });
    await a.transition(contributorToken, article.slug, 'review', 2);
    await a.transition(editorToken, article.slug, 'approved', 3);
    assert.equal(await a.getPublished(article.slug), null);
    const races = await Promise.allSettled(Array.from({length: 2}, () => a.transition(publisherToken, article.slug, 'published', 4)));
    assert.equal(races.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(races.find(result => result.status === 'rejected').reason.code, 'CONFLICT');
    assert.equal((await a.getPublished(article.slug)).title, 'Guia atualizado');
    const published = await page();
    assert.equal(published.status,200);
    assert.match(published.headers.get('x-robots-tag'),/noindex/);
    await assertSameDeployment();
    assert.match(await published.text(),/<h1[^>]*>Guia atualizado<\/h1>/);
    assert.match(await listing(),/href="\/noticias\/roguelike-guide\/"/);
    const publicFeed = await (await fetch(url+'/api/public/articles')).json();
    assert.equal(publicFeed[0].slug,article.slug);
    assert.equal(publicFeed[0].state,undefined);
    assert.equal((await a.listPublished({ size: 1 })).length, 1);
    assert.deepEqual(await a.listPublished({ size: 1, page: 2 }), []);
    assert.equal(await b.getPublished(article.slug), null);
    await a.transition(publisherToken, article.slug, 'archived', 5);
    assert.equal(await a.getPublished(article.slug), null);
    assert.equal((await page()).status,404);
    assert.doesNotMatch(await listing(),/roguelike-guide/);
    await assertSameDeployment();
    // The authenticated QA transport changes the same running SSR process
    // and database; no restart, rebuild, file write or redeploy occurs.
    const write = (suffix,token,body,method='POST') => fetch(url+'/api/editorial/articles'+suffix,{
      method, headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body),
    });
    assert.equal((await write('',editorToken,{...article,slug:'http-guide'})).status,403);
    assert.equal((await write('',contributorToken,{...article,slug:'http-guide'})).status,201);
    assert.equal((await write('/http-guide',contributorToken,{...article,title:'Nova revisão HTTP',revision:1},'PATCH')).status,200);
    assert.doesNotMatch(await listing(),/http-guide/);
    for(const [role,state,revision] of [[contributorToken,'review',2],[editorToken,'approved',3],[publisherToken,'published',4]])
      assert.equal((await write('/http-guide/transition',role,{state,revision})).status,200);
    assert.match(await listing(),/Nova revisão HTTP/);
    assert.equal((await fetch(url+'/noticias/http-guide/')).status,200);
    assert.equal((await write('/http-guide/transition',publisherToken,{state:'archived',revision:5})).status,200);
    assert.equal((await fetch(url+'/noticias/http-guide/')).status,404);

    await new Promise(resolve=>server.close(resolve));
    server=null;
    await pool.end();
    pool = null;
  } finally {
    try {
      if (server) await new Promise(resolve=>server.close(resolve));
      if (pool) await pool.end();
      if (owned) await admin.query(`DROP DATABASE \`${database}\``);
    } finally {
      await admin.end();
    }
  }
});
